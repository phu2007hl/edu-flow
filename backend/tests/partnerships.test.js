import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('EduFlow 3a: Partnerships (MOU/MOA) & Documents API', () => {
  let schoolToken = '';
  let companyToken = '';
  let studentToken = '';
  let demoCompanyId = '';
  let seededPartnershipId = '';
  const createdPartnershipIds = [];

  before(async () => {
    const [schoolRes, companyRes, studentRes] = await Promise.all([
      request(app).post('/api/auth/demo-login').send({ role: 'SCHOOL' }),
      request(app).post('/api/auth/demo-login').send({ role: 'COMPANY' }),
      request(app).post('/api/auth/demo-login').send({ role: 'STUDENT' }),
    ]);

    schoolToken = schoolRes.body.data.accessToken;
    companyToken = companyRes.body.data.accessToken;
    studentToken = studentRes.body.data.accessToken;

    const companiesRes = await request(app)
      .get('/api/partnerships/companies')
      .set('Authorization', `Bearer ${schoolToken}`);
    demoCompanyId = companiesRes.body.data.items[0].id;
  });

  after(async () => {
    if (createdPartnershipIds.length > 0) {
      await prisma.partnership.deleteMany({
        where: { id: { in: createdPartnershipIds } },
      });
    }
    await prisma.$disconnect();
  });

  it('rejects STUDENT and COMPANY from accessing /api/partnerships (403)', async () => {
    const studentRes = await request(app)
      .get('/api/partnerships')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(studentRes.status, 403);

    const companyRes = await request(app)
      .get('/api/partnerships')
      .set('Authorization', `Bearer ${companyToken}`);
    assert.equal(companyRes.status, 403);
  });

  it('lists seeded MOU with 30-day expiring warning and supports search/filter', async () => {
    const res = await request(app)
      .get('/api/partnerships?expiringSoon=true&q=NexusTech')
      .set('Authorization', `Bearer ${schoolToken}`);

    assert.equal(res.status, 200);
    assert.ok(res.body.data.items.length >= 1);
    const seeded = res.body.data.items.find((p) => p.code === 'MOU-2026-001');
    assert.ok(seeded);
    assert.equal(seeded.isExpiringSoon, true);
    assert.ok(res.body.data.summary.expiringSoonCount >= 1);
    seededPartnershipId = seeded.id;
  });

  it('blocks demo SCHOOL user from deleting seeded MOU-2026-001 (403)', async () => {
    const res = await request(app)
      .delete(`/api/partnerships/${seededPartnershipId}`)
      .set('Authorization', `Bearer ${schoolToken}`);

    assert.equal(res.status, 403);
    assert.match(res.body.message, /demo/i);
  });

  it('creates, updates, uploads/downloads PDF document, and deletes own partnership', async () => {
    const code = `MOU-TEST-${Date.now()}`;
    const createRes = await request(app)
      .post('/api/partnerships')
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({
        title: 'Thỏa thuận hợp tác kiểm thử',
        code,
        companyId: demoCompanyId,
        status: 'ACTIVE',
        expiresAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
        scope: 'Tiếp nhận 10 sinh viên thực tập.',
      });

    assert.equal(createRes.status, 201);
    const createdId = createRes.body.data.item.id;
    createdPartnershipIds.push(createdId);
    assert.equal(createRes.body.data.item.isExpiringSoon, true);

    const updateRes = await request(app)
      .patch(`/api/partnerships/${createdId}`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({ title: 'Thỏa thuận hợp tác đã cập nhật' });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.item.title, 'Thỏa thuận hợp tác đã cập nhật');

    // Reject disallowed file type
    const badUpload = await request(app)
      .post(`/api/partnerships/${createdId}/documents`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .attach('file', Buffer.from('binary'), {
        filename: 'malware.exe',
        contentType: 'application/x-msdownload',
      });
    assert.equal(badUpload.status, 400);

    // Upload valid PDF
    const uploadRes = await request(app)
      .post(`/api/partnerships/${createdId}/documents`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .field('title', 'Bản scan MOU')
      .field('type', 'MOU')
      .attach('file', Buffer.from('%PDF-1.4 sample'), {
        filename: 'mou-scan.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(uploadRes.status, 201);
    const docId = uploadRes.body.data.document.id;

    // Download uploaded PDF
    const downloadRes = await request(app)
      .get(`/api/partnerships/${createdId}/documents/${docId}/download`)
      .set('Authorization', `Bearer ${schoolToken}`);
    assert.equal(downloadRes.status, 200);

    // Delete own partnership
    const deleteRes = await request(app)
      .delete(`/api/partnerships/${createdId}`)
      .set('Authorization', `Bearer ${schoolToken}`);
    assert.equal(deleteRes.status, 200);
  });
});
