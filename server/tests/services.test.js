import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.USE_MEMORY_DB = 'true';

import app from '../src/app.js';
import { seedDatabase } from '../src/scripts/seed.js';

let mongod;
let studentToken;
let adminToken;

describe('CampusCare AI, Duplicates, Admin Analytics & Campus Services', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await seedDatabase({ closeAfter: false });

    const sLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'student@campuscare.edu', password: 'Demo@1234' });
    studentToken = sLogin.body.token;

    const aLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@campuscare.edu', password: 'Demo@1234' });
    adminToken = aLogin.body.token;
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('1. AI Assistant requires consent and supports English & Hindi fallback', async () => {
    const noConsent = await request(app)
      .post('/api/ai/complaint-assistant')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ prompt: 'Block A wifi kharab hai', language: 'hi', consent: false });
    assert.equal(noConsent.status, 400);

    const hiRes = await request(app)
      .post('/api/ai/complaint-assistant')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ prompt: 'Block A me wifi nahi chal raha hai', language: 'hi', consent: true });
    assert.equal(hiRes.status, 200);
    assert.equal(hiRes.body.suggestedCategory, 'Internet / Wi-Fi');
    assert.ok(hiRes.body.improvedDescription.length > 10);
  });

  it('2. Duplicate detection finds seeded Block A Wi-Fi complaint', async () => {
    const res = await request(app)
      .post('/api/ai/duplicate-check')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Wi-Fi not working in Block A 2nd Floor',
        description: 'Lab Wi-Fi connection keeps dropping in Block A',
        category: 'Internet / Wi-Fi',
        building: 'Block A',
      });
    assert.equal(res.status, 200);
    assert.ok(res.body.matches.length >= 1);
    assert.equal(res.body.matches[0].trackingId, 'CC-2026-0001');
  });

  it('3. Admin analytics and CSV report export return valid data', async () => {
    const analytics = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(analytics.status, 200);
    assert.ok(analytics.body.summary.totalComplaints >= 4);

    const csv = await request(app)
      .get('/api/admin/reports/csv')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(csv.status, 200);
    assert.match(csv.text, /Tracking ID,Title,Category/);
  });

  it('4. Campus utility modules (Lost&Found, Announcements, Timetable, Library, Hostel, Mess, Transport, Maintenance, Emergency) work end-to-end', async () => {
    const [lf, ann, tt, lib, host, mess, bus, maint, emg] = await Promise.all([
      request(app).get('/api/services/lost-found').set('Authorization', `Bearer ${studentToken}`),
      request(app).get('/api/services/announcements').set('Authorization', `Bearer ${studentToken}`),
      request(app).get('/api/services/timetables').set('Authorization', `Bearer ${studentToken}`),
      request(app).get('/api/services/library/books').set('Authorization', `Bearer ${studentToken}`),
      request(app).get('/api/services/hostels').set('Authorization', `Bearer ${studentToken}`),
      request(app).get('/api/services/mess').set('Authorization', `Bearer ${studentToken}`),
      request(app).get('/api/services/transport/routes').set('Authorization', `Bearer ${studentToken}`),
      request(app).get('/api/services/maintenance').set('Authorization', `Bearer ${studentToken}`),
      request(app).get('/api/services/emergency'),
    ]);

    assert.equal(lf.status, 200);
    assert.ok(lf.body.items.length >= 2);
    assert.equal(ann.status, 200);
    assert.ok(ann.body.announcements.length >= 1);
    assert.equal(tt.status, 200);
    assert.ok(tt.body.entries.length >= 5);
    assert.equal(lib.status, 200);
    assert.ok(lib.body.books.length >= 3);
    assert.equal(host.status, 200);
    assert.ok(host.body.hostel);
    assert.equal(mess.status, 200);
    assert.ok(mess.body.menus.length >= 4);
    assert.equal(bus.status, 200);
    assert.ok(bus.body.routes.length >= 2);
    assert.equal(maint.status, 200);
    assert.ok(maint.body.requests.length >= 1);
    assert.equal(emg.status, 200);
    assert.ok(emg.body.contacts.length >= 6);

    // Create a synced maintenance request
    const newMaint = await request(app)
      .post('/api/services/maintenance')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        equipmentType: 'Projector Repair',
        title: 'Projector cable loose in A-201',
        description: 'HDMI port flickers continuously during lectures.',
        building: 'Block A',
        floorRoom: 'A-201',
        priority: 'High',
        syncWithComplaintSystem: true,
      });
    assert.equal(newMaint.status, 201);
    assert.ok(newMaint.body.linkedTrackingId);
  });
});
