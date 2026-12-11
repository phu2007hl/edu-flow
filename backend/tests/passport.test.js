import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('EduFlow 3d: Skill Passport, Verification, Evaluations & Public /passport/:code', () => {
  let schoolToken = '';
  let schoolId = '';
  let companyToken = '';
  let studentToken = '';
  let studentId = '';
  let publicCode = '';
  const createdItemIds = [];
  const createdEvalIds = [];
  const createdJobIds = [];
  const createdStudentEmails = [];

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
    if (createdJobIds.length > 0) {
      await prisma.jobPost.deleteMany({
        where: { id: { in: createdJobIds } },
      });
    }
    if (createdStudentEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdStudentEmails } },
      });
    }
    await prisma.skillPassport.updateMany({
      where: { studentId },
      data: { isPublic: true },
    });
    await prisma.$disconnect();
  });

  it('creates new student passport with isPublic=false and unpredictable 16-hex publicCode', async () => {
    const email = `passport.rand.${Date.now()}@eduflow.vn`;
    const studentCode = 'SV987654';
    createdStudentEmails.push(email);

    const regRes = await request(app).post('/api/auth/register').send({
      email,
      password: 'Password@123',
      fullName: 'Sinh viên Test Mã Ngẫu Nhiên',
      role: 'STUDENT',
      studentCode,
    });
    assert.equal(regRes.status, 201);
    const token = regRes.body.data.accessToken;

    const myPassport = await request(app)
      .get('/api/passport/me')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(myPassport.status, 200);
    const p = myPassport.body.data.passport;
    assert.equal(p.isPublic, false);
    assert.match(p.publicCode, /^EF-[A-F0-9]{16}$/);
    assert.ok(!p.publicCode.includes(studentCode));

    // Private by default -> public endpoint returns 404
    const pubPrivate = await request(app).get(
      `/api/passport/public/${p.publicCode}`
    );
    assert.equal(pubPrivate.status, 404);
  });

  it('adds student item as PENDING, School verifies, and editing VERIFIED item resets to PENDING', async () => {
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

    // Editing a VERIFIED item resets verificationStatus back to PENDING
    const editRes = await request(app)
      .patch(`/api/passport/me/items/${itemId}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: `Đồ án Web EduFlow Đã Sửa ${Date.now()}` });
    assert.equal(editRes.status, 200);
    assert.equal(editRes.body.data.item.verificationStatus, 'PENDING');
  });

  it('restricts Company evaluation to ACCEPTED applications of own jobs, once per application', async () => {
    // Create & approve a job
    const jobRes = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${companyToken}`)
      .send({
        title: `Thực tập sinh Đánh giá ${Date.now()}`,
        schoolId,
        description: 'Kiểm thử đánh giá thực tập.',
      });
    const jobId = jobRes.body.data.item.id;
    createdJobIds.push(jobId);

    await request(app)
      .patch(`/api/jobs/${jobId}/review`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({ decision: 'APPROVED' });

    const applyRes = await request(app)
      .post(`/api/jobs/${jobId}/apply`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({});
    const applicationId = applyRes.body.data.application.id;

    // Cannot evaluate while SUBMITTED -> 400
    const earlyEval = await request(app)
      .post('/api/evaluations')
      .set('Authorization', `Bearer ${companyToken}`)
      .send({
        applicationId,
        rating: 5,
        comment: 'Chưa trúng tuyển không thể đánh giá.',
      });
    assert.equal(earlyEval.status, 400);

    // Move to ACCEPTED
    await request(app)
      .patch(`/api/applications/${applicationId}/status`)
      .set('Authorization', `Bearer ${companyToken}`)
      .send({ status: 'ACCEPTED' });

    // Evaluate ACCEPTED application -> 201 + auto-VERIFIED PassportItem
    const evalRes = await request(app)
      .post('/api/evaluations')
      .set('Authorization', `Bearer ${companyToken}`)
      .send({
        applicationId,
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

    // Duplicate evaluation for same application -> 409
    const dupEval = await request(app)
      .post('/api/evaluations')
      .set('Authorization', `Bearer ${companyToken}`)
      .send({
        applicationId,
        rating: 4,
        comment: 'Đánh giá lần 2 không hợp lệ.',
      });
    assert.equal(dupEval.status, 409);

    const studentDelete = await request(app)
      .delete(`/api/passport/me/items/${itemId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(studentDelete.status, 403);
  });

  it('serves public /api/passport/public/:code with verifier info and hides private passports', async () => {
    const myRes = await request(app)
      .get('/api/passport/me')
      .set('Authorization', `Bearer ${studentToken}`);
    publicCode = myRes.body.data.passport.publicCode;

    await request(app)
      .patch('/api/passport/me')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ isPublic: true });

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
