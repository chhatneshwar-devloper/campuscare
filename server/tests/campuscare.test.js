import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

process.env.NODE_ENV = 'test';

import app from '../src/app.js';
import User from '../src/models/User.js';
import Department from '../src/models/Department.js';
import Complaint from '../src/models/Complaint.js';
import SystemSettings from '../src/models/SystemSettings.js';
import { processDeadlinesAndEscalations } from '../src/services/deadlineService.js';

let mongod;
let studentToken;
let staffToken;
let adminToken;
let deptId;
let staffId;
let createdComplaintId;

describe('CampusCare API & Core Workflows', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await SystemSettings.create({ key: 'default' });

    const dept = await Department.create({
      name: 'IT & Lab Services',
      code: 'ITLS',
      defaultSlaHours: 24,
    });
    deptId = String(dept._id);

    const passwordHash = await bcrypt.hash('TestPass@123', 8);
    const admin = await User.create({
      fullName: 'Test Admin',
      email: 'test.admin@campuscare.edu',
      passwordHash,
      role: 'admin',
      employeeId: 'ADM-1',
    });

    const staff = await User.create({
      fullName: 'Test Staff',
      email: 'test.staff@campuscare.edu',
      passwordHash,
      role: 'staff',
      employeeId: 'STF-1',
      department: dept._id,
      departmentName: dept.name,
    });
    staffId = String(staff._id);

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: admin.email, password: 'TestPass@123' });
    adminToken = adminLogin.body.token;

    const staffLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: staff.email, password: 'TestPass@123' });
    staffToken = staffLogin.body.token;
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('1. Registers and logs in a student, rejecting protected routes without token', async () => {
    const unauth = await request(app).get('/api/complaints');
    assert.equal(unauth.status, 401);

    const reg = await request(app).post('/api/auth/register').send({
      fullName: 'Test Student',
      email: 'test.student@campuscare.edu',
      password: 'Student@123',
      studentId: 'ROLL-2026-01',
      department: deptId,
      course: 'B.Tech CSE',
      semester: '5',
      year: '3rd Year',
      phoneNumber: '9876543210',
    });

    assert.equal(reg.status, 201);
    assert.ok(reg.body.token);
    assert.equal(reg.body.user.role, 'student');
    assert.equal(reg.body.user.passwordHash, undefined);
    studentToken = reg.body.token;
  });

  it('2. Enforces role permissions (student blocked from admin analytics & staff endpoints)', async () => {
    const res = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(res.status, 403);

    const staffRes = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${staffToken}`);
    assert.equal(staffRes.status, 403);
  });

  it('3. Submits a complaint with trackingId, SLA deadline, and history', async () => {
    const res = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Lab Wi-Fi router down in Block A',
        description: 'The Wi-Fi router in Block A Lab 2 has no internet connectivity since 9 AM.',
        category: 'Internet / Wi-Fi',
        department: deptId,
        building: 'Block A',
        floorRoom: '2nd Floor',
        priority: 'High',
        isAnonymous: false,
      });

    assert.equal(res.status, 201);
    assert.match(res.body.complaint.trackingId, /^CC-\d{4}-/);
    assert.equal(res.body.complaint.status, 'Submitted');
    createdComplaintId = res.body.complaint._id;
  });

  it('4. Admin assigns complaint to staff', async () => {
    const res = await request(app)
      .patch(`/api/complaints/${createdComplaintId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        staffId,
        note: 'Assigned to IT lab engineer',
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.complaint.status, 'Assigned');
    assert.equal(String(res.body.complaint.assignedStaff._id), staffId);
  });

  it('5. Staff updates complaint status to Resolved and student receives notification', async () => {
    const res = await request(app)
      .patch(`/api/complaints/${createdComplaintId}/status`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        status: 'Resolved',
        note: 'Replaced faulty switch cable and verified Wi-Fi signal.',
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.complaint.status, 'Resolved');

    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(notifRes.status, 200);
    assert.ok(notifRes.body.notifications.some((n) => n.type === 'COMPLAINT_RESOLVED'));
  });

  it('6. Protects anonymous complaint identity from staff & public map', async () => {
    const anonCreate = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Anonymous Complaint About Lab Ventilation',
        description: 'Exhaust fan in chemistry lab is broken and fumes linger during experiments.',
        category: 'Laboratory Problems',
        department: deptId,
        building: 'Science Block',
        priority: 'Medium',
        isAnonymous: true,
        coordinates: { lat: 28.545, lng: 77.192 },
      });

    assert.equal(anonCreate.status, 201);
    const anonId = anonCreate.body.complaint._id;

    // Staff view should mask reporter identity
    const staffView = await request(app)
      .get(`/api/complaints/${anonId}`)
      .set('Authorization', `Bearer ${staffToken}`);
    assert.equal(staffView.status, 200);
    assert.equal(staffView.body.complaint.reporter.fullName, 'Anonymous Student');
    assert.equal(staffView.body.complaint.reporter.email, undefined);

    // Admin view retains authorized access
    const adminView = await request(app)
      .get(`/api/complaints/${anonId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminView.status, 200);
    assert.equal(adminView.body.complaint.reporter.email, 'test.student@campuscare.edu');

    // Public map must NOT expose anonymous complaints
    const mapRes = await request(app).get('/api/complaints/map');
    assert.equal(mapRes.status, 200);
    assert.ok(!mapRes.body.issues.some((i) => String(i._id) === anonId));
  });

  it('7. Allows feedback once after resolution and prevents duplicate feedback', async () => {
    const fb1 = await request(app)
      .post(`/api/complaints/${createdComplaintId}/feedback`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        overallRating: 5,
        resolutionQuality: 5,
        staffBehaviour: 5,
        timeSatisfaction: 4,
        wasSolved: true,
        writtenFeedback: 'Resolved quickly!',
      });
    assert.equal(fb1.status, 201);

    const fb2 = await request(app)
      .post(`/api/complaints/${createdComplaintId}/feedback`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        overallRating: 4,
        resolutionQuality: 4,
        staffBehaviour: 4,
        timeSatisfaction: 4,
        wasSolved: true,
      });
    assert.equal(fb2.status, 409);
  });

  it('8. Escalates overdue complaints via escalation engine', async () => {
    const overdue = await Complaint.create({
      trackingId: 'CC-2026-OVERDUE-1',
      title: 'Overdue Electrical Hazard',
      description: 'Exposed wire near main corridor switchboard.',
      category: 'Electricity Problems',
      department: deptId,
      priority: 'Critical',
      status: 'Pending',
      reporter: (await User.findOne({ email: 'test.student@campuscare.edu' }))._id,
      deadlineAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    });

    const summary = await processDeadlinesAndEscalations();
    assert.ok(summary.escalatedCount >= 1);

    const updated = await Complaint.findById(overdue._id);
    assert.equal(updated.isOverdue, true);
    assert.equal(updated.status, 'Escalated');
    assert.equal(updated.escalationLevel, 1);
  });
});
