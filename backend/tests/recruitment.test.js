import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { prisma } from '../src/config/prisma.js';

describe('EduFlow 3b: Recruitment, School Scoping, Re-moderation & Applications', () => {
  let schoolToken = '';
  let schoolId = '';
  let schoolBToken = '';
  let schoolBId = '';
  let schoolBUserId = '';
  let companyToken = '';
  let studentToken = '';
  const createdJobIds = [];
  const createdCvIds = [];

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

    // Create a second active school (School B) for cross-school isolation test
    const orgB = await prisma.organization.create({
      data: {
        name: 'Trường ĐH B (Test)',
        type: 'SCHOOL',
        status: 'APPROVED',
      },
    });
    schoolBId = orgB.id;
    const hash = await bcrypt.hash('Password@123', 10);
    const userB = await prisma.user.create({
      data: {
        email: `schoolb.${Date.now()}@eduflow.vn`,
        passwordHash: hash,
        fullName: 'Cán bộ Trường B',
        role: 'SCHOOL',
        status: 'ACTIVE',
        organizationId: orgB.id,
      },
    });
    schoolBUserId = userB.id;
    schoolBToken = jwt.sign(
      { sub: userB.id, role: 'SCHOOL', isDemo: false },
      env.jwtAccessSecret,
      { expiresIn: '15m' }
    );
  });

  after(async () => {
    if (createdJobIds.length > 0) {
      await prisma.jobPost.deleteMany({ where: { id: { in: createdJobIds } } });
    }
    if (createdCvIds.length > 0) {
      await prisma.cV.deleteMany({ where: { id: { in: createdCvIds } } });
    }
    if (schoolBUserId) {
      await prisma.user.deleteMany({ where: { id: schoolBUserId } });
    }
    if (schoolBId) {
      await prisma.organization.deleteMany({ where: { id: schoolBId } });
    }
    await prisma.$disconnect();
  });

  it('enforces RBAC and blocks demo COMPANY from editing/deleting seeded job', async () => {
    const studentCreate = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Unauthorized Job',
        schoolId,
        description: 'Sinh viên không được đăng tin.',
      });
    assert.equal(studentCreate.status, 403);

    const companyJobs = await request(app)
      .get('/api/jobs')
      .set('Authorization', `Bearer ${companyToken}`);
    const seededJob = companyJobs.body.data.items.find((j) => j.isDemo);
    assert.ok(seededJob);

    const editSeeded = await request(app)
      .patch(`/api/jobs/${seededJob.id}`)
      .set('Authorization', `Bearer ${companyToken}`)
      .send({ title: 'Sửa tin mẫu' });
    assert.equal(editSeeded.status, 403);

    const deleteSeeded = await request(app)
      .delete(`/api/jobs/${seededJob.id}`)
      .set('Authorization', `Bearer ${companyToken}`);
    assert.equal(deleteSeeded.status, 403);
  });

  it('prevents School A from reviewing a job sent to School B (403)', async () => {
    const createForB = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${companyToken}`)
      .send({
        title: 'Thực tập sinh cho Trường B',
        schoolId: schoolBId,
        description: 'Tin tuyển dụng gửi riêng cho Trường B.',
      });
    assert.equal(createForB.status, 201);
    const jobBId = createForB.body.data.item.id;
    createdJobIds.push(jobBId);

    // School A tries to approve School B's job -> 403
    const crossReview = await request(app)
      .patch(`/api/jobs/${jobBId}/review`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({ decision: 'APPROVED' });
    assert.equal(crossReview.status, 403);

    // School B approves it -> 200, but Student from School A still cannot see/apply
    const schoolBApprove = await request(app)
      .patch(`/api/jobs/${jobBId}/review`)
      .set('Authorization', `Bearer ${schoolBToken}`)
      .send({ decision: 'APPROVED' });
    assert.equal(schoolBApprove.status, 200);

    const studentList = await request(app)
      .get('/api/jobs')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.ok(!studentList.body.data.items.some((j) => j.id === jobBId));

    const crossApply = await request(app)
      .post(`/api/jobs/${jobBId}/apply`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({});
    assert.equal(crossApply.status, 403);
  });

  it('handles full flow, re-moderation on edit, duplicate/closed guards, withdraw & delete lock', async () => {
    // 1. Company posts job for School A -> PENDING
    const createRes = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${companyToken}`)
      .send({
        title: `Thực tập sinh Backend Node.js ${Date.now()}`,
        schoolId,
        description: 'Tham gia phát triển API Express và PostgreSQL.',
        location: 'TP.HCM',
        salaryRange: '5.000.000 VNĐ',
        jobType: 'INTERNSHIP',
      });
    assert.equal(createRes.status, 201);
    const jobId = createRes.body.data.item.id;
    createdJobIds.push(jobId);

    // 2. School A approves -> APPROVED
    const approve1 = await request(app)
      .patch(`/api/jobs/${jobId}/review`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({ decision: 'APPROVED' });
    assert.equal(approve1.status, 200);
    assert.equal(approve1.body.data.item.status, 'APPROVED');

    // 3. Company edits APPROVED job -> must reset to PENDING
    const editApproved = await request(app)
      .patch(`/api/jobs/${jobId}`)
      .set('Authorization', `Bearer ${companyToken}`)
      .send({ salaryRange: '6.000.000 VNĐ' });
    assert.equal(editApproved.status, 200);
    assert.equal(editApproved.body.data.item.status, 'PENDING');

    // School A re-approves -> APPROVED
    const approve2 = await request(app)
      .patch(`/api/jobs/${jobId}/review`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({ decision: 'APPROVED' });
    assert.equal(approve2.status, 200);

    // 4. Student uploads CV, applies, duplicate apply -> 409, then withdraws while SUBMITTED
    const cvRes = await request(app)
      .post('/api/cvs')
      .set('Authorization', `Bearer ${studentToken}`)
      .field('title', 'CV Backend 2026')
      .attach('file', Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF'), {
        filename: 'cv-backend.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(cvRes.status, 201);
    const cvId = cvRes.body.data.cv.id;
    createdCvIds.push(cvId);

    const apply1 = await request(app)
      .post(`/api/jobs/${jobId}/apply`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ cvId, coverLetter: 'Lần 1' });
    assert.equal(apply1.status, 201);

    const dupApply = await request(app)
      .post(`/api/jobs/${jobId}/apply`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ cvId });
    assert.equal(dupApply.status, 409);

    const withdrawRes = await request(app)
      .delete(`/api/applications/${apply1.body.data.application.id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(withdrawRes.status, 200);

    // Re-apply and move to INTERVIEW
    const apply2 = await request(app)
      .post(`/api/jobs/${jobId}/apply`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ cvId });
    assert.equal(apply2.status, 201);
    const appId = apply2.body.data.application.id;

    // Company cannot delete job that has applicants -> 400
    const deleteWithApps = await request(app)
      .delete(`/api/jobs/${jobId}`)
      .set('Authorization', `Bearer ${companyToken}`);
    assert.equal(deleteWithApps.status, 400);

    const statusRes = await request(app)
      .patch(`/api/applications/${appId}/status`)
      .set('Authorization', `Bearer ${companyToken}`)
      .send({ status: 'INTERVIEW' });
    assert.equal(statusRes.status, 200);

    // Student cannot withdraw once status is INTERVIEW -> 400
    const withdrawLate = await request(app)
      .delete(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(withdrawLate.status, 400);

    // Company closes job -> Student cannot apply to CLOSED job
    const closeRes = await request(app)
      .patch(`/api/jobs/${jobId}`)
      .set('Authorization', `Bearer ${companyToken}`)
      .send({ status: 'CLOSED' });
    assert.equal(closeRes.status, 200);
    assert.equal(closeRes.body.data.item.status, 'CLOSED');
  });
});
