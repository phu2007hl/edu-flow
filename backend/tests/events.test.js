import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { prisma } from '../src/config/prisma.js';
import { getCurrentQrSlot, signEventQrToken } from '../src/modules/events/events.service.js';

describe('EduFlow 3c: Events, Anti-Cheat QR, Capacity & Proposal Rejection', () => {
  let schoolToken = '';
  let schoolId = '';
  let companyToken = '';
  let studentToken = '';
  let studentId = '';
  let student2Token = '';
  let student2Id = '';
  const createdEventIds = [];

  before(async () => {
    const [schoolRes, companyRes, studentRes] = await Promise.all([
      request(app).post('/api/auth/demo-login').send({ role: 'SCHOOL' }),
      request(app).post('/api/auth/demo-login').send({ role: 'COMPANY' }),
      request(app).post('/api/auth/demo-login').send({ role: 'STUDENT' }),
    ]);
    schoolToken = schoolRes.body.data.accessToken;
    schoolId = schoolRes.body.data.user.organizationId;
    companyToken = companyRes.body.data.accessToken;
    studentToken = studentRes.body.data.accessToken;
    studentId = studentRes.body.data.user.id;

    const hash = await bcrypt.hash('Password@123', 10);
    const s2 = await prisma.user.create({
      data: {
        email: `student2.ev.${Date.now()}@eduflow.vn`,
        passwordHash: hash,
        fullName: 'Sinh viên 2 Test Sự kiện',
        role: 'STUDENT',
        status: 'ACTIVE',
        organizationId: schoolId,
      },
    });
    student2Id = s2.id;
    student2Token = jwt.sign(
      { sub: s2.id, role: 'STUDENT', isDemo: false },
      env.jwtAccessSecret,
      { expiresIn: '15m' }
    );
  });

  after(async () => {
    if (createdEventIds.length > 0) {
      await prisma.event.deleteMany({
        where: { id: { in: createdEventIds } },
      });
    }
    if (student2Id) {
      await prisma.user.deleteMany({ where: { id: student2Id } });
    }
    await prisma.$disconnect();
  });

  it('rejects Company proposal with required reason', async () => {
    const startAt = new Date(Date.now() + 2 * 86400000).toISOString();
    const endAt = new Date(Date.now() + 2 * 86400000 + 3600000).toISOString();

    const proposeRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${companyToken}`)
      .send({
        title: 'Workshop Đề xuất Cần Duyệt',
        schoolId,
        startAt,
        endAt,
      });
    assert.equal(proposeRes.status, 201);
    const evId = proposeRes.body.data.item.id;
    createdEventIds.push(evId);

    const badReject = await request(app)
      .patch(`/api/events/${evId}`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({ status: 'REJECTED', rejectionReason: '' });
    assert.equal(badReject.status, 400);

    const rejectRes = await request(app)
      .patch(`/api/events/${evId}`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({
        status: 'REJECTED',
        rejectionReason: 'Trùng lịch thi học kỳ của Khoa.',
      });
    assert.equal(rejectRes.status, 200);
    assert.equal(rejectRes.body.data.item.status, 'REJECTED');
  });

  it('enforces capacity limit, 60s expired QR rejection, valid QR check-in -> Passport item, and once-only rule', async () => {
    const startAt = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const endAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const title = `Sự kiện QR 60s ${Date.now()}`;

    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({
        title,
        location: 'Hội trường A1',
        capacity: 1,
        startAt,
        endAt,
      });
    assert.equal(createRes.status, 201);
    const evId = createRes.body.data.item.id;
    createdEventIds.push(evId);

    // Register student 1 -> 201; student 2 exceeds capacity -> 400
    const reg1 = await request(app)
      .post(`/api/events/${evId}/register`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(reg1.status, 201);

    const reg2 = await request(app)
      .post(`/api/events/${evId}/register`)
      .set('Authorization', `Bearer ${student2Token}`);
    assert.equal(reg2.status, 400);

    // Expired QR token (slot - 2) -> 400
    const evRecord = await prisma.event.findUnique({ where: { id: evId } });
    const expiredToken = signEventQrToken(evRecord, getCurrentQrSlot() - 2);
    const expiredCheckin = await request(app)
      .post('/api/events/checkin')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ token: expiredToken });
    assert.equal(expiredCheckin.status, 400);
    assert.match(expiredCheckin.body.message, /hết hạn/i);

    // Valid rotating QR token -> 200 & creates verified PassportItem
    const qrRes = await request(app)
      .get(`/api/events/${evId}/qr-token`)
      .set('Authorization', `Bearer ${schoolToken}`);
    assert.equal(qrRes.status, 200);

    const okCheckin = await request(app)
      .post('/api/events/checkin')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ token: qrRes.body.data.token });
    assert.equal(okCheckin.status, 200);
    assert.ok(okCheckin.body.data.registration.checkedInAt);

    // Duplicate check-in -> 409
    const dupCheckin = await request(app)
      .post('/api/events/checkin')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ token: qrRes.body.data.token });
    assert.equal(dupCheckin.status, 409);

    // Verify PassportItem auto-created as VERIFIED
    const passportItem = await prisma.passportItem.findFirst({
      where: {
        title,
        passport: { studentId },
      },
    });
    assert.ok(passportItem);
    assert.equal(passportItem.verificationStatus, 'VERIFIED');
    await prisma.passportItem.delete({ where: { id: passportItem.id } });
  });

  it('blocks QR check-in outside 15m window and allows School manual check-in', async () => {
    const startAt = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
    const endAt = new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString();
    const title = `Sự kiện ngoài giờ ${Date.now()}`;

    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({ title, startAt, endAt });
    const evId = createRes.body.data.item.id;
    createdEventIds.push(evId);

    await request(app)
      .post(`/api/events/${evId}/register`)
      .set('Authorization', `Bearer ${studentToken}`);

    const qrRes = await request(app)
      .get(`/api/events/${evId}/qr-token`)
      .set('Authorization', `Bearer ${schoolToken}`);

    const earlyCheckin = await request(app)
      .post('/api/events/checkin')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ token: qrRes.body.data.token });
    assert.equal(earlyCheckin.status, 400);
    assert.match(earlyCheckin.body.message, /khung giờ/i);

    const manualRes = await request(app)
      .post(`/api/events/${evId}/registrations/${studentId}/checkin`)
      .set('Authorization', `Bearer ${schoolToken}`);
    assert.equal(manualRes.status, 200);
    assert.ok(manualRes.body.data.registration.checkedInAt);

    await prisma.passportItem.deleteMany({
      where: { title, passport: { studentId } },
    });
  });

  it('prevents race conditions on concurrent capacity=1 registration and concurrent QR check-in', async () => {
    const title = `Race Condition Event ${Date.now()}`;
    const startAt = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const endAt = new Date(Date.now() + 55 * 60 * 1000).toISOString();

    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({ title, startAt, endAt, capacity: 1 });
    assert.equal(createRes.status, 201);
    const evId = createRes.body.data.item.id;
    createdEventIds.push(evId);

    const [r1, r2] = await Promise.all([
      request(app)
        .post(`/api/events/${evId}/register`)
        .set('Authorization', `Bearer ${studentToken}`),
      request(app)
        .post(`/api/events/${evId}/register`)
        .set('Authorization', `Bearer ${student2Token}`),
    ]);
    const regStatuses = [r1.status, r2.status].sort((a, b) => a - b);
    assert.deepEqual(regStatuses, [201, 400]);

    const winnerToken = r1.status === 201 ? studentToken : student2Token;
    const winnerId = r1.status === 201 ? studentId : student2Id;

    const qrRes = await request(app)
      .get(`/api/events/${evId}/qr-token`)
      .set('Authorization', `Bearer ${schoolToken}`);

    const [c1, c2] = await Promise.all([
      request(app)
        .post('/api/events/checkin')
        .set('Authorization', `Bearer ${winnerToken}`)
        .send({ token: qrRes.body.data.token }),
      request(app)
        .post('/api/events/checkin')
        .set('Authorization', `Bearer ${winnerToken}`)
        .send({ token: qrRes.body.data.token }),
    ]);
    const checkinStatuses = [c1.status, c2.status].sort((a, b) => a - b);
    assert.deepEqual(checkinStatuses, [200, 409]);

    const passportCount = await prisma.passportItem.count({
      where: { title, passport: { studentId: winnerId } },
    });
    assert.equal(passportCount, 1);

    await prisma.passportItem.deleteMany({
      where: { title, passport: { studentId: winnerId } },
    });
  });
});
