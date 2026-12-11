import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('EduFlow 3c: Events, Company Proposals & QR Check-in', () => {
  let schoolToken = '';
  let schoolId = '';
  let companyToken = '';
  let studentToken = '';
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
  });

  after(async () => {
    if (createdEventIds.length > 0) {
      await prisma.event.deleteMany({
        where: { id: { in: createdEventIds } },
      });
    }
    await prisma.$disconnect();
  });

  it('blocks STUDENT from creating events and blocks demo SCHOOL from deleting seeded event', async () => {
    const studentCreate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Sự kiện trái phép',
        startAt: new Date(Date.now() + 86400000).toISOString(),
        endAt: new Date(Date.now() + 90000000).toISOString(),
      });
    assert.equal(studentCreate.status, 403);

    const schoolEvents = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${schoolToken}`);
    const seeded = schoolEvents.body.data.items.find((e) => e.isDemo);
    assert.ok(seeded);

    const deleteSeeded = await request(app)
      .delete(`/api/events/${seeded.id}`)
      .set('Authorization', `Bearer ${schoolToken}`);
    assert.equal(deleteSeeded.status, 403);
  });

  it('supports Company proposal -> School publish -> Student register & QR check-in', async () => {
    const startAt = new Date(Date.now() + 3 * 86400000).toISOString();
    const endAt = new Date(Date.now() + 3 * 86400000 + 7200000).toISOString();

    // 1. Company proposes workshop (DRAFT)
    const proposeRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${companyToken}`)
      .send({
        title: 'Workshop Kỹ năng Phỏng vấn Thực tập',
        schoolId,
        location: 'Hội trường B2',
        capacity: 50,
        startAt,
        endAt,
      });
    assert.equal(proposeRes.status, 201);
    const eventId = proposeRes.body.data.item.id;
    createdEventIds.push(eventId);
    assert.equal(proposeRes.body.data.item.status, 'DRAFT');

    // 2. School publishes the proposed event -> PUBLISHED
    const publishRes = await request(app)
      .patch(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({ status: 'PUBLISHED' });
    assert.equal(publishRes.status, 200);
    assert.equal(publishRes.body.data.item.status, 'PUBLISHED');
    const qrToken = publishRes.body.data.item.qrCheckinToken;
    assert.ok(qrToken);

    // 3. Student registers -> 201
    const regRes = await request(app)
      .post(`/api/events/${eventId}/register`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(regRes.status, 201);

    // 4. Student checks in via QR token -> 200
    const checkinRes = await request(app)
      .post('/api/events/checkin')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ token: qrToken });
    assert.equal(checkinRes.status, 200);
    assert.ok(checkinRes.body.data.registration.checkedInAt);

    // 5. School views registrations list with check-in timestamp
    const regsList = await request(app)
      .get(`/api/events/${eventId}/registrations`)
      .set('Authorization', `Bearer ${schoolToken}`);
    assert.equal(regsList.status, 200);
    assert.equal(regsList.body.data.items.length, 1);
    assert.ok(regsList.body.data.items[0].checkedInAt);
  });
});
