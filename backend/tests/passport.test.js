import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('EduFlow 3d: Skill Passport, Verification, Evaluations & Public /passport/:code', () => {
  let schoolToken = '';
  let companyToken = '';
  let studentToken = '';
  let studentId = '';
  let publicCode = '';
  const createdItemIds = [];
  const createdEvalIds = [];

  before(async () => {
    const [schoolRes, companyRes, studentRes] = await Promise.all([
      request(app).post('/api/auth/demo-login').send({ role: 'SCHOOL' }),
      request(app).post('/api/auth/demo-login').send({ role: 'COMPANY' }),
      request(app).post('/api/auth/demo-login').send({ role: 'STUDENT' }),
    ]);
    schoolToken = schoolRes.body.data.accessToken;
    companyToken = companyRes.body.data.accessToken;
    studentToken = studentRes.body.data.accessToken;
    studentId = studentRes.body.data.user.id;
  });

  after(async () => {
    if (createdItemIds.length > 0) {
      await prisma.passportItem.deleteMany({
        where: { id: { in: createdItemIds } },
      });
    }
    if (createdEvalIds.length > 0) {
      await prisma.evaluation.deleteMany({
        where: { id: { in: createdEvalIds } },
      });
    }
    await prisma.skillPassport.updateMany({
      where: { studentId },
      data: { isPublic: true },
    });
    await prisma.$disconnect();
  });

  it('adds student item as PENDING, blocks self-verify, and allows School verification', async () => {
    const addRes = await request(app)
      .post('/api/passport/me/items')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        type: 'PROJECT',
        title: `Đồ án Web EduFlow ${Date.now()}`,
        issuer: 'Khoa CNTT',
        description: 'Xây dựng hệ thống quản lý đồ án.',
        isVisibleOnPublic: true,
      });
    assert.equal(addRes.status, 201);
    const itemId = addRes.body.data.item.id;
    createdItemIds.push(itemId);
    assert.equal(addRes.body.data.item.verificationStatus, 'PENDING');

    const selfVerify = await request(app)
      .patch(`/api/passport/school/items/${itemId}/verify`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ decision: 'VERIFIED' });
    assert.equal(selfVerify.status, 403);

    const schoolVerify = await request(app)
      .patch(`/api/passport/school/items/${itemId}/verify`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({ decision: 'VERIFIED' });
    assert.equal(schoolVerify.status, 200);
    assert.equal(schoolVerify.body.data.item.verificationStatus, 'VERIFIED');
  });

  it('creates Company evaluation as auto-VERIFIED PassportItem and blocks student deletion', async () => {
    const evalRes = await request(app)
      .post('/api/evaluations')
      .set('Authorization', `Bearer ${companyToken}`)
      .send({
        studentId,
        rating: 5,
        comment: 'Sinh viên hoàn thành tốt nhiệm vụ thực tập ReactJS.',
        period: 'Hè 2026',
      });
    assert.equal(evalRes.status, 201);
    createdEvalIds.push(evalRes.body.data.evaluation.id);
    const itemId = evalRes.body.data.passportItem.id;
    createdItemIds.push(itemId);
    assert.equal(evalRes.body.data.passportItem.verificationStatus, 'VERIFIED');
    assert.equal(evalRes.body.data.passportItem.type, 'INTERNSHIP_EVALUATION');

    const studentDelete = await request(app)
      .delete(`/api/passport/me/items/${itemId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(studentDelete.status, 403);
  });

  it('serves public /api/passport/public/:code without auth and hides private passports', async () => {
    const myRes = await request(app)
      .get('/api/passport/me')
      .set('Authorization', `Bearer ${studentToken}`);
    publicCode = myRes.body.data.passport.publicCode;

    const pubRes = await request(app).get(`/api/passport/public/${publicCode}`);
    assert.equal(pubRes.status, 200);
    assert.equal(pubRes.body.data.passport.student.email, undefined);

    await request(app)
      .patch('/api/passport/me')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ isPublic: false });

    const privateRes = await request(app).get(
      `/api/passport/public/${publicCode}`
    );
    assert.equal(privateRes.status, 404);
  });
});
