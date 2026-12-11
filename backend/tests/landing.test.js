import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('EduFlow Landing APIs (Leads & Career Quiz)', () => {
  const createdLeadIds = [];
  const createdQuizIds = [];

  after(async () => {
    if (createdLeadIds.length > 0) {
      await prisma.lead.deleteMany({
        where: { id: { in: createdLeadIds } },
      });
    }
    if (createdQuizIds.length > 0) {
      await prisma.quizResult.deleteMany({
        where: { id: { in: createdQuizIds } },
      });
    }
    await prisma.$disconnect();
  });

  it('validates and saves consultation lead via POST /api/leads', async () => {
    const invalidRes = await request(app).post('/api/leads').send({
      fullName: 'A',
      email: 'not-an-email',
      roleType: 'SCHOOL',
    });
    assert.equal(invalidRes.status, 400);

    const res = await request(app).post('/api/leads').send({
      fullName: 'Nguyễn Thị Lan (Mẫu)',
      email: 'lan.lead@eduflow.vn',
      phone: '0909123456',
      organizationName: 'Khoa CNTT ĐH ABC (Mẫu)',
      roleType: 'SCHOOL',
      message: 'Muốn tìm hiểu quản lý MOU và thực tập.',
      consentPersonalData: true,
      website: '',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.lead.id);
    createdLeadIds.push(res.body.data.lead.id);

    // Honeypot check: filled "website" field must not create a DB record
    const spamRes = await request(app).post('/api/leads').send({
      fullName: 'Spam Bot',
      email: 'spam@bot.invalid',
      roleType: 'OTHER',
      consentPersonalData: true,
      website: 'https://spam.example',
    });
    assert.equal(spamRes.status, 201);
    assert.equal(spamRes.body.data, undefined);
  });

  it('saves quiz result anonymously and links to STUDENT profile when logged in', async () => {
    const anonRes = await request(app)
      .post('/api/quiz-results')
      .send({
        answers: ['tech', 'tech', 'biz', 'tech', 'ops'],
        topTrack: 'Công nghệ, Dữ liệu & Phân tích Hệ thống',
        summary: 'Phù hợp phân tích dữ liệu và phát triển phần mềm.',
      });

    assert.equal(anonRes.status, 201);
    assert.equal(anonRes.body.savedToProfile, false);
    createdQuizIds.push(anonRes.body.data.quizResult.id);

    const studentLogin = await request(app)
      .post('/api/auth/demo-login')
      .send({ role: 'STUDENT' });
    const token = studentLogin.body.data.accessToken;

    const studentRes = await request(app)
      .post('/api/quiz-results')
      .set('Authorization', `Bearer ${token}`)
      .send({
        answers: ['creative', 'creative', 'creative', 'biz', 'creative'],
        topTrack: 'Thiết kế Sản phẩm & Truyền thông Sáng tạo',
      });

    assert.equal(studentRes.status, 201);
    assert.equal(studentRes.body.savedToProfile, true);
    createdQuizIds.push(studentRes.body.data.quizResult.id);
  });
});
