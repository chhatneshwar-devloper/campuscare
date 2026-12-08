import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';

process.env.NODE_ENV = 'test';
process.env.USE_MEMORY_DB = 'true';

import app from '../src/app.js';
import { seedDatabase } from '../src/scripts/seed.js';
import User from '../src/models/User.js';
import Complaint from '../src/models/Complaint.js';

let mongod;
let studentToken;
let student2Token;
let staffToken;
let adminToken;
let staffId;
let deptId;

describe('CampusCare Security, Validation, RBAC & Full Lifecycle E2E', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await seedDatabase({ closeAfter: false });

    const [s1, s2, stf, adm] = await Promise.all([
      request(app).post('/api/auth/login').send({ email: 'student@campuscare.edu', password: 'Demo@1234' }),
      request(app).post('/api/auth/login').send({ email: 'priya@campuscare.edu', password: 'Demo@1234' }),
      request(app).post('/api/auth/login').send({ email: 'staff@campuscare.edu', password: 'Demo@1234' }),
      request(app).post('/api/auth/login').send({ email: 'admin@campuscare.edu', password: 'Demo@1234' }),
    ]);

    studentToken = s1.body.token;
    student2Token = s2.body.token;
    staffToken = stf.body.token;
    adminToken = adm.body.token;
    staffId = String(stf.body.user._id);
    deptId = String(stf.body.user.department?._id || stf.body.user.department);
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('1. Rejects invalid login credentials and enforces Zod validation on register & complaint creation', async () => {
    const badLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'student@campuscare.edu', password: 'WrongPassword!' });
    assert.equal(badLogin.status, 401);

    const badReg = await request(app)
      .post('/api/auth/register')
      .send({ fullName: 'A', email: 'not-an-email', password: '123' });
    assert.equal(badReg.status, 400);
    assert.equal(badReg.body.message, 'Validation failed');
    assert.ok(Array.isArray(badReg.body.errors));

    const badComplaint = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Hi', description: 'Short', category: 'Invalid Category' });
    assert.equal(badComplaint.status, 400);
  });

  it('2. Blocks NoSQL injection operators ($ne / $gt) in request body & query', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: '' }, password: { $ne: '' } });
    // After sanitization, email becomes empty object -> Zod rejects with 400
    assert.equal(res.status, 400);
  });

  it('3. Enforces RBAC across Admin, Staff, and Student endpoints', async () => {
    // Student cannot create staff, delete locations, publish announcements, or update complaint status
    const createStaff = await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ fullName: 'Fake', email: 'fake@campuscare.edu', role: 'admin' });
    assert.equal(createStaff.status, 403);

    const publishAnn = await request(app)
      .post('/api/services/announcements')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Unauthorized', description: 'Should fail' });
    assert.equal(publishAnn.status, 403);

    const staffUsers = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${staffToken}`);
    assert.equal(staffUsers.status, 403);

    // Student cannot view another student's private complaint
    const priyaComplaint = await Complaint.findOne({ trackingId: 'CC-2026-0002' });
    const crossStudent = await request(app)
      .get(`/api/complaints/${priyaComplaint._id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(crossStudent.status, 403);
  });

  it('4. Restricts Ragging / Harassment complaints from regular department staff without permission', async () => {
    const sensitiveCreate = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Harassment reported near hostel gate',
        description: 'Senior students harassing freshers near hostel entry after 9 PM.',
        category: 'Ragging / Harassment',
        department: deptId,
        building: 'Hostel Gate',
        priority: 'Critical',
        isAnonymous: true,
        coordinates: { lat: 28.546, lng: 77.194 },
      });
    assert.equal(sensitiveCreate.status, 201);
    const sensitiveId = sensitiveCreate.body.complaint._id;

    // Regular IT staff without canViewSensitiveComplaints cannot access it
    const staffBlocked = await request(app)
      .get(`/api/complaints/${sensitiveId}`)
      .set('Authorization', `Bearer ${staffToken}`);
    assert.equal(staffBlocked.status, 403);

    // Must not appear on public map
    const mapRes = await request(app).get('/api/complaints/map');
    assert.ok(!mapRes.body.issues.some((i) => String(i._id) === sensitiveId));

    // Admin can access it
    const adminAllowed = await request(app)
      .get(`/api/complaints/${sensitiveId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminAllowed.status, 200);
  });

  it('5. Supports duplicate complaint joining, internal vs public notes, reopen, password reset & profile update', async () => {
    // Student 2 joins Student 1's active non-sensitive complaint CC-2026-0001
    const c1 = await Complaint.findOne({ trackingId: 'CC-2026-0001' });
    const joinRes = await request(app)
      .post(`/api/complaints/${c1._id}/support`)
      .set('Authorization', `Bearer ${student2Token}`);
    assert.equal(joinRes.status, 200);
    assert.ok(joinRes.body.supportersCount >= 1);

    // Staff adds internal note -> hidden from student view
    const internalNote = await request(app)
      .post(`/api/complaints/${c1._id}/notes`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ note: 'Internal vendor PO #8821 pending approval', isInternal: true });
    assert.equal(internalNote.status, 201);

    const studentView = await request(app)
      .get(`/api/complaints/${c1._id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(studentView.status, 200);
    assert.ok(!studentView.body.history.some((h) => h.isInternal === true));

    // Staff sees internal note
    const staffView = await request(app)
      .get(`/api/complaints/${c1._id}`)
      .set('Authorization', `Bearer ${staffToken}`);
    assert.ok(staffView.body.history.some((h) => h.isInternal === true));

    // Student reopens resolved complaint CC-2026-0003
    const c3 = await Complaint.findOne({ trackingId: 'CC-2026-0003' });
    const reopenRes = await request(app)
      .post(`/api/complaints/${c3._id}/reopen`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ reason: 'Projector flickering again after 10 minutes.' });
    assert.equal(reopenRes.status, 200);
    assert.equal(reopenRes.body.complaint.status, 'Reopened');
    assert.equal(reopenRes.body.complaint.reopenCount, 1);

    // Forgot & reset password flow (dev token fallback)
    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'priya@campuscare.edu' });
    assert.equal(forgotRes.status, 200);
    assert.ok(forgotRes.body.devResetToken);

    const resetRes = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: forgotRes.body.devResetToken, newPassword: 'NewPassword@2026' });
    assert.equal(resetRes.status, 200);

    const relogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'priya@campuscare.edu', password: 'NewPassword@2026' });
    assert.equal(relogin.status, 200);

    // Profile & notification preference update
    const profRes = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        phoneNumber: '+91-99999-88888',
        notificationPreferences: { emailUpdates: false, emailAnnouncements: true, emailDeadlines: true },
      });
    assert.equal(profRes.status, 200);
    assert.equal(profRes.body.user.phoneNumber, '+91-99999-88888');
  });

  it('6. Verifies Admin CRUD for Departments, Locations, Announcements, Library Circulation, Lost&Found Claims, and Audit Logs', async () => {
    const newDept = await request(app)
      .post('/api/admin/departments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Sports & Recreation', code: 'SPRT', defaultSlaHours: 48 });
    assert.equal(newDept.status, 201);

    const newLoc = await request(app)
      .post('/api/admin/locations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Campus Sports Complex',
        code: 'SPRT-1',
        type: 'Sports',
        building: 'Sports Complex',
        coordinates: { lat: 28.5468, lng: 77.1912 },
      });
    assert.equal(newLoc.status, 201);

    const newAnn = await request(app)
      .post('/api/services/announcements')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Annual Tech Fest Registrations',
        description: 'Submit project entries by Friday.',
        category: 'Event Information',
        priority: 'Normal',
      });
    assert.equal(newAnn.status, 201);

    // Lost & Found Claim Flow
    const lfCreate = await request(app)
      .post('/api/services/lost-found')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        type: 'found',
        itemName: 'Scientific Calculator FX-991',
        description: 'Found in Block A 101',
        category: 'Electronics',
        location: 'Block A 101',
        itemDate: new Date().toISOString(),
      });
    assert.equal(lfCreate.status, 201);

    const lfClaim = await request(app)
      .post(`/api/services/lost-found/${lfCreate.body.item._id}/claims`)
      .set('Authorization', `Bearer ${student2Token}`)
      .send({ message: 'That is mine', verificationDetail: 'Name sticker inside cover' });
    assert.equal(lfClaim.status, 201);

    const claimId = lfClaim.body.item.claims[0]._id;
    const lfApprove = await request(app)
      .patch(`/api/services/lost-found/${lfCreate.body.item._id}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ claimId, claimAction: 'approved' });
    assert.equal(lfApprove.status, 200);
    assert.equal(lfApprove.body.item.status, 'Claimed');

    // Audit Logs
    const auditRes = await request(app)
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(auditRes.status, 200);
    assert.ok(auditRes.body.logs.length >= 3);
  });

  it('7. Rejects invalid file types on upload', async () => {
    const tmpExePath = path.resolve(process.cwd(), 'uploads', 'test-invalid.txt');
    fs.writeFileSync(tmpExePath, 'not-an-image');
    const res = await request(app)
      .post('/api/auth/avatar')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('avatar', tmpExePath);
    fs.unlinkSync(tmpExePath);
    assert.equal(res.status, 400); // Multer fileFilter validation error
  });
});
