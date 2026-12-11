import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('EduFlow 3b: Recruitment, Moderation, CVs & Applications', () => {
  let schoolToken = '';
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
    companyToken = companyRes.body.data.accessToken;
    studentToken = studentRes.body.data.accessToken;
  });

  after(async () => {
    if (createdJobIds.length > 0) {
      await prisma.jobPost.deleteMany({
        where: { id: { in: createdJobIds } },
      });
    }
    if (createdCvIds.length > 0) {
      await prisma.cV.deleteMany({
        where: { id: { in: createdCvIds } },
      });
    }
    await prisma.$disconnect();
  });

  it('enforces RBAC and blocks demo COMPANY from editing/deleting seeded job', async () => {
    const studentCreate = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Unauthorized Job',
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

  it('runs full flow: post -> reject/resubmit/approve -> upload CV & apply -> update status', async () => {
    // 1. Company posts job -> PENDING
    const createRes = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${companyToken}`)
      .send({
        title: `Thực tập sinh Backend Node.js ${Date.now()}`,
        description: 'Tham gia phát triển API Express và PostgreSQL.',
        location: 'TP.HCM',
        salaryRange: '5.000.000 VNĐ',
        jobType: 'INTERNSHIP',
      });
    assert.equal(createRes.status, 201);
    const jobId = createRes.body.data.item.id;
    createdJobIds.push(jobId);
    assert.equal(createRes.body.data.item.status, 'PENDING');

    // 2. Student cannot see PENDING job
    const studentListBefore = await request(app)
      .get('/api/jobs')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.ok(
      !studentListBefore.body.data.items.some((j) => j.id === jobId)
    );

    // 3. Company cannot review its own job
    const companyReview = await request(app)
      .patch(`/api/jobs/${jobId}/review`)
      .set('Authorization', `Bearer ${companyToken}`)
      .send({ decision: 'APPROVED' });
    assert.equal(companyReview.status, 403);

    // 4. School rejects without reason -> 400; rejects with reason -> 200
    const badReject = await request(app)
      .patch(`/api/jobs/${jobId}/review`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({ decision: 'REJECTED', rejectionReason: '' });
    assert.equal(badReject.status, 400);

    const rejectRes = await request(app)
      .patch(`/api/jobs/${jobId}/review`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({
        decision: 'REJECTED',
        rejectionReason: 'Cần bổ sung rõ thời lượng thực tập.',
      });
    assert.equal(rejectRes.status, 200);
    assert.equal(rejectRes.body.data.item.status, 'REJECTED');

    // 5. Company edits -> resets to PENDING, then School approves
    const resubmitRes = await request(app)
      .patch(`/api/jobs/${jobId}`)
      .set('Authorization', `Bearer ${companyToken}`)
      .send({
        description:
          'Tham gia phát triển API Express, PostgreSQL trong 3 tháng.',
      });
    assert.equal(resubmitRes.status, 200);
    assert.equal(resubmitRes.body.data.item.status, 'PENDING');

    const approveRes = await request(app)
      .patch(`/api/jobs/${jobId}/review`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({ decision: 'APPROVED' });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.data.item.status, 'APPROVED');

    // 6. Student uploads PDF CV and applies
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

    const applyRes = await request(app)
      .post(`/api/jobs/${jobId}/apply`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ cvId, coverLetter: 'Em mong muốn thực tập vị trí Backend.' });
    assert.equal(applyRes.status, 201);
    const applicationId = applyRes.body.data.application.id;

    // 7. Company views applicants, downloads CV, updates status to INTERVIEW
    const applicantsRes = await request(app)
      .get(`/api/jobs/${jobId}/applications`)
      .set('Authorization', `Bearer ${companyToken}`);
    assert.equal(applicantsRes.status, 200);
    assert.equal(applicantsRes.body.data.items.length, 1);

    const cvDownload = await request(app)
      .get(`/api/cvs/${cvId}/download`)
      .set('Authorization', `Bearer ${companyToken}`);
    assert.equal(cvDownload.status, 200);
    assert.match(cvDownload.headers['content-disposition'], /attachment/i);

    const statusRes = await request(app)
      .patch(`/api/applications/${applicationId}/status`)
      .set('Authorization', `Bearer ${companyToken}`)
      .send({ status: 'INTERVIEW', companyNote: 'Mời phỏng vấn thứ 5' });
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.body.data.item.status, 'INTERVIEW');

    // 8. Student sees updated application status
    const myApps = await request(app)
      .get('/api/applications/my')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(myApps.status, 200);
    const foundApp = myApps.body.data.items.find((a) => a.id === applicationId);
    assert.equal(foundApp.status, 'INTERVIEW');
  });
});
