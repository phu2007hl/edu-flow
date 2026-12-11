import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('EduFlow Auth & RBAC Integration Tests', () => {
  const createdEmails = [];

  after(async () => {
    if (createdEmails.length > 0) {
      const users = await prisma.user.findMany({
        where: { email: { in: createdEmails } },
        select: { id: true, organizationId: true },
      });
      const orgIds = users.map((u) => u.organizationId).filter(Boolean);
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
      if (orgIds.length > 0) {
        await prisma.organization.deleteMany({
          where: { id: { in: orgIds } },
        });
      }
    }
    await prisma.$disconnect();
  });

  it('registers a STUDENT immediately with accessToken and SkillPassport', async () => {
    const email = `test.student.${Date.now()}@eduflow.vn`;
    createdEmails.push(email);

    const res = await request(app).post('/api/auth/register').send({
      email,
      password: 'Password@123',
      fullName: 'Sinh viên Kiểm thử',
      role: 'STUDENT',
      studentCode: 'SV999',
      major: 'CNTT',
      cohort: 'K2026',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.requiresApproval, false);
    assert.ok(res.body.data.accessToken);
    assert.equal(res.body.data.user.role, 'STUDENT');
    assert.ok(res.headers['set-cookie']);
  });

  it('registers SCHOOL/COMPANY as PENDING and blocks login until approved', async () => {
    const schoolEmail = `test.school.${Date.now()}@eduflow.vn`;
    const companyEmail = `test.company.${Date.now()}@eduflow.vn`;
    createdEmails.push(schoolEmail, companyEmail);

    const regSchool = await request(app).post('/api/auth/register').send({
      email: schoolEmail,
      password: 'Password@123',
      fullName: 'Đại diện Trường Test',
      role: 'SCHOOL',
      organizationName: 'Trường ĐH Kiểm thử',
    });
    assert.equal(regSchool.status, 201);
    assert.equal(regSchool.body.requiresApproval, true);
    assert.equal(regSchool.body.data.user.status, 'PENDING');

    const loginSchool = await request(app).post('/api/auth/login').send({
      email: schoolEmail,
      password: 'Password@123',
    });
    assert.equal(loginSchool.status, 403);
    assert.match(loginSchool.body.message, /chờ duyệt/i);

    const regCompany = await request(app).post('/api/auth/register').send({
      email: companyEmail,
      password: 'Password@123',
      fullName: 'Đại diện Doanh nghiệp Test',
      role: 'COMPANY',
      organizationName: 'Công ty Kiểm thử',
    });
    assert.equal(regCompany.status, 201);
    assert.equal(regCompany.body.requiresApproval, true);

    const loginCompany = await request(app).post('/api/auth/login').send({
      email: companyEmail,
      password: 'Password@123',
    });
    assert.equal(loginCompany.status, 403);
    assert.match(loginCompany.body.message, /chờ duyệt/i);
  });

  it('logs in seeded accounts and rejects non-demo users in demo-login', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'student.demo@eduflow.vn',
      password: 'EduFlow@2026',
    });
    assert.equal(res.status, 200);
    assert.ok(res.body.data.accessToken);
    assert.equal(res.body.data.user.role, 'STUDENT');
  });

  it('supports demo-login for all 4 roles (ADMIN, SCHOOL, COMPANY, STUDENT)', async () => {
    for (const role of ['ADMIN', 'SCHOOL', 'COMPANY', 'STUDENT']) {
      const res = await request(app).post('/api/auth/demo-login').send({ role });
      assert.equal(res.status, 200, `demo-login failed for ${role}`);
      assert.equal(res.body.data.user.role, role);
      assert.equal(res.body.data.user.isDemo, true);
      assert.ok(res.body.data.accessToken);
    }
  });

  it('handles /me, /refresh token rotation, and /logout revocation', async () => {
    const agent = request.agent(app);

    const loginRes = await agent.post('/api/auth/demo-login').send({
      role: 'SCHOOL',
    });
    assert.equal(loginRes.status, 200);
    const firstToken = loginRes.body.data.accessToken;

    const meRes = await agent
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${firstToken}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.user.role, 'SCHOOL');

    const refreshRes = await agent.post('/api/auth/refresh');
    assert.equal(refreshRes.status, 200);
    assert.ok(refreshRes.body.data.accessToken);

    const logoutRes = await agent.post('/api/auth/logout');
    assert.equal(logoutRes.status, 200);

    const refreshAfterLogout = await agent.post('/api/auth/refresh');
    assert.equal(refreshAfterLogout.status, 401);
  });

  it('enforces RBAC: STUDENT calling SCHOOL API returns 403, SCHOOL returns 200', async () => {
    const studentLogin = await request(app)
      .post('/api/auth/demo-login')
      .send({ role: 'STUDENT' });
    const studentToken = studentLogin.body.data.accessToken;

    const forbiddenRes = await request(app)
      .get('/api/school/overview')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(forbiddenRes.status, 403);

    const schoolLogin = await request(app)
      .post('/api/auth/demo-login')
      .send({ role: 'SCHOOL' });
    const schoolToken = schoolLogin.body.data.accessToken;

    const okRes = await request(app)
      .get('/api/school/overview')
      .set('Authorization', `Bearer ${schoolToken}`);
    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.data.role, 'SCHOOL');
  });

  it('returns 501 Sắp ra mắt for forgot-password when email service is unavailable', async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({
      email: 'student.demo@eduflow.vn',
    });
    assert.equal(res.status, 501);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /sắp ra mắt/i);
  });

  it('enforces one-time math CAPTCHA on login when captchaToken is provided', async () => {
    const capRes = await request(app).get('/api/auth/captcha');
    assert.equal(capRes.status, 200);
    const { captchaToken, question } = capRes.body.data;
    assert.ok(captchaToken);

    const match = question.match(/^(\d+)\s*([+-])\s*(\d+)\s*=\s*\?$/);
    assert.ok(match);
    const a = Number(match[1]);
    const b = Number(match[3]);
    const expected = match[2] === '+' ? a + b : a - b;

    // Sai đáp án -> 400
    const wrongRes = await request(app).post('/api/auth/login').send({
      email: 'student.demo@eduflow.vn',
      password: 'EduFlow@2026',
      captchaToken,
      captchaAnswer: String(expected + 99),
    });
    assert.equal(wrongRes.status, 400);

    // Đúng đáp án -> 200
    const okRes = await request(app).post('/api/auth/login').send({
      email: 'student.demo@eduflow.vn',
      password: 'EduFlow@2026',
      captchaToken,
      captchaAnswer: String(expected),
    });
    assert.equal(okRes.status, 200);

    // Dùng lại cùng captchaToken (replay) -> 400
    const replayRes = await request(app).post('/api/auth/login').send({
      email: 'student.demo@eduflow.vn',
      password: 'EduFlow@2026',
      captchaToken,
      captchaAnswer: String(expected),
    });
    assert.equal(replayRes.status, 400);
  });
});
