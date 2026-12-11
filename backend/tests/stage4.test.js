import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('EduFlow Stage 4: Admin, Student Verify, Notifications, Reports, Messaging & Meetings', () => {
  let demoAdminToken = '';
  let realAdminToken = '';
  let schoolToken = '';
  let companyToken = '';
  let studentToken = '';
  let schoolUserId = '';
  let companyUserId = '';

  const createdUserEmails = [];
  const createdOrgIds = [];
  const createdLeadIds = [];
  const createdMeetingIds = [];
  let createdConvId = null;

  before(async () => {
    const realAdminEmail = `real-admin-${Date.now()}@example.com`;
    const realAdminPass = 'RealAdminPass123!';
    createdUserEmails.push(realAdminEmail);
    const passwordHash = await bcrypt.hash(realAdminPass, 10);
    await prisma.user.create({
      data: {
        email: realAdminEmail,
        passwordHash,
        fullName: 'Quản trị viên Thật (Test)',
        role: 'ADMIN',
        status: 'ACTIVE',
        isDemo: false,
      },
    });

    const [adminRes, realAdminLoginRes, schoolRes, companyRes, studentRes] =
      await Promise.all([
        request(app).post('/api/auth/demo-login').send({ role: 'ADMIN' }),
        request(app)
          .post('/api/auth/login')
          .send({ email: realAdminEmail, password: realAdminPass }),
        request(app).post('/api/auth/demo-login').send({ role: 'SCHOOL' }),
        request(app).post('/api/auth/demo-login').send({ role: 'COMPANY' }),
        request(app).post('/api/auth/demo-login').send({ role: 'STUDENT' }),
      ]);

    demoAdminToken = adminRes.body.data.accessToken;
    realAdminToken = realAdminLoginRes.body.data.accessToken;
    schoolToken = schoolRes.body.data.accessToken;
    companyToken = companyRes.body.data.accessToken;
    studentToken = studentRes.body.data.accessToken;
    schoolUserId = schoolRes.body.data.user.id;
    companyUserId = companyRes.body.data.user.id;
  });

  after(async () => {
    if (createdMeetingIds.length > 0) {
      await prisma.meeting.deleteMany({
        where: { id: { in: createdMeetingIds } },
      });
    }
    if (createdConvId) {
      await prisma.message.deleteMany({
        where: { conversationId: createdConvId },
      });
      await prisma.conversation.deleteMany({
        where: { id: createdConvId },
      });
    }
    if (createdLeadIds.length > 0) {
      await prisma.lead.deleteMany({
        where: { id: { in: createdLeadIds } },
      });
    }
    if (createdUserEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdUserEmails } },
      });
    }
    if (createdOrgIds.length > 0) {
      await prisma.organization.deleteMany({
        where: { id: { in: createdOrgIds } },
      });
    }
  });

  it('4a: RBAC chặn non-ADMIN truy cập /api/admin/*', async () => {
    const res = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(res.status, 403);
  });

  it('4a: Admin Demo chỉ được xem (403 khi ghi, không thấy Lead thật); Admin thật duyệt tổ chức & xem Lead', async () => {
    const email = `pending-co-${Date.now()}@example.com`;
    createdUserEmails.push(email);

    const regRes = await request(app).post('/api/auth/register').send({
      fullName: 'Đại diện Công ty Mới',
      email,
      password: 'Password123!',
      role: 'COMPANY',
      organizationName: 'Công ty Test Duyệt (Mẫu)',
    });
    assert.equal(regRes.status, 201);
    const createdUser = await prisma.user.findUnique({ where: { email } });
    assert.equal(createdUser.status, 'PENDING');
    if (createdUser.organizationId) {
      createdOrgIds.push(createdUser.organizationId);
    }

    // Demo Admin bị chặn 403 khi duyệt tổ chức hoặc khóa tài khoản, và không thấy Lead thật
    const demoApprove = await request(app)
      .patch(`/api/admin/organizations/${createdUser.organizationId}/review`)
      .set('Authorization', `Bearer ${demoAdminToken}`)
      .send({ decision: 'APPROVED' });
    assert.equal(demoApprove.status, 403);

    const demoLock = await request(app)
      .patch(`/api/admin/users/${createdUser.id}/status`)
      .set('Authorization', `Bearer ${demoAdminToken}`)
      .send({ status: 'LOCKED' });
    assert.equal(demoLock.status, 403);

    const demoLeads = await request(app)
      .get('/api/admin/leads')
      .set('Authorization', `Bearer ${demoAdminToken}`);
    assert.equal(demoLeads.status, 200);
    assert.equal(demoLeads.body.data.items.length, 0);

    // Admin thật duyệt được tổ chức, khóa tài khoản & xem Lead
    const orgsRes = await request(app)
      .get('/api/admin/organizations?status=PENDING')
      .set('Authorization', `Bearer ${realAdminToken}`);
    assert.equal(orgsRes.status, 200);
    assert.ok(orgsRes.body.data.items.some((o) => o.id === createdUser.organizationId));

    const approveRes = await request(app)
      .patch(`/api/admin/organizations/${createdUser.organizationId}/review`)
      .set('Authorization', `Bearer ${realAdminToken}`)
      .send({ decision: 'APPROVED' });
    assert.equal(approveRes.status, 200);

    const updatedUser = await prisma.user.findUnique({ where: { email } });
    assert.equal(updatedUser.status, 'ACTIVE');

    const lockRes = await request(app)
      .patch(`/api/admin/users/${createdUser.id}/status`)
      .set('Authorization', `Bearer ${realAdminToken}`)
      .send({ status: 'LOCKED' });
    assert.equal(lockRes.status, 200);
    assert.equal(lockRes.body.data.user.status, 'LOCKED');

    const leadRes = await request(app).post('/api/leads').send({
      fullName: 'Khách hàng Test Lead',
      email: `lead-${Date.now()}@example.com`,
      organizationName: 'Trường Test',
      roleType: 'SCHOOL',
      consentPersonalData: true,
    });
    assert.equal(leadRes.status, 201);
    if (leadRes.body.data?.id) {
      createdLeadIds.push(leadRes.body.data.id);
    }

    const adminLeadsRes = await request(app)
      .get('/api/admin/leads')
      .set('Authorization', `Bearer ${realAdminToken}`);
    assert.equal(adminLeadsRes.status, 200);
    assert.ok(adminLeadsRes.body.data.items.length >= 1);
  });

  it('4b & 4c: Nhà trường xác minh sinh viên theo tên trường & sinh viên nhận thông báo', async () => {
    const email = `sv-verify-${Date.now()}@example.com`;
    createdUserEmails.push(email);

    const regRes = await request(app).post('/api/auth/register').send({
      fullName: 'Sinh viên Chờ Xác Minh',
      email,
      password: 'Password123!',
      role: 'STUDENT',
      schoolName: 'Khoa Công nghệ Thông tin – Trường ĐH Bách Khoa (Mẫu)',
    });
    assert.equal(regRes.status, 201);

    const loginRes = await request(app).post('/api/auth/login').send({
      email,
      password: 'Password123!',
    });
    assert.equal(loginRes.status, 200);
    const newStudentToken = loginRes.body.data.accessToken;
    const newStudentId = loginRes.body.data.user.id;

    const listRes = await request(app)
      .get('/api/school/students?filter=pending')
      .set('Authorization', `Bearer ${schoolToken}`);
    assert.equal(listRes.status, 200);
    assert.ok(listRes.body.data.items.some((s) => s.id === newStudentId));

    const verifyRes = await request(app)
      .patch(`/api/school/students/${newStudentId}/verify`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({ decision: 'VERIFY' });
    assert.equal(verifyRes.status, 200);
    assert.ok(verifyRes.body.data.student.organizationId);

    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${newStudentToken}`);
    assert.equal(notifRes.status, 200);
    assert.ok(notifRes.body.data.unreadCount >= 1);

    const readAllRes = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${newStudentToken}`);
    assert.equal(readAllRes.status, 200);

    const afterReadRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${newStudentToken}`);
    assert.equal(afterReadRes.body.data.unreadCount, 0);
  });

  it('4d: Báo cáo Nhà trường trả về JSON và xuất CSV có BOM UTF-8', async () => {
    const jsonRes = await request(app)
      .get('/api/reports/school')
      .set('Authorization', `Bearer ${schoolToken}`);
    assert.equal(jsonRes.status, 200);
    assert.ok(typeof jsonRes.body.data.partnerships.total === 'number');
    assert.ok(typeof jsonRes.body.data.recruitment.acceptanceRate === 'number');

    const csvRes = await request(app)
      .get('/api/reports/school/export')
      .set('Authorization', `Bearer ${schoolToken}`);
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers['content-type'], /text\/csv/);
    assert.match(csvRes.headers['content-disposition'], /attachment/);
    assert.ok(csvRes.text.includes('Chỉ số'));
  });

  it('4e: Hồ sơ Doanh nghiệp, Tổng quan SV, Nhắn tin 1-1 & Lịch họp Jitsi/Meet', async () => {
    const profileGet = await request(app)
      .get('/api/company/profile')
      .set('Authorization', `Bearer ${companyToken}`);
    assert.equal(profileGet.status, 200);
    assert.ok(profileGet.body.data.organization?.name);

    const demoProfilePatch = await request(app)
      .patch('/api/company/profile')
      .set('Authorization', `Bearer ${companyToken}`)
      .send({ name: 'Hacked Demo Org' });
    assert.equal(demoProfilePatch.status, 403);

    const unsafeMeetingRes = await request(app)
      .post('/api/meetings')
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({
        title: 'XSS Meeting Test',
        provider: 'GOOGLE_MEET',
        meetingUrl: 'javascript:alert(1)',
        scheduledAt: new Date(Date.now() + 86400000).toISOString(),
      });
    assert.equal(unsafeMeetingRes.status, 400);

    const studentOv = await request(app)
      .get('/api/student/overview')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(studentOv.status, 200);
    assert.ok(typeof studentOv.body.data.stats.applicationsCount === 'number');

    const contactsRes = await request(app)
      .get('/api/messages/contacts')
      .set('Authorization', `Bearer ${schoolToken}`);
    assert.equal(contactsRes.status, 200);
    assert.ok(contactsRes.body.data.items.some((c) => c.id === companyUserId));

    const sendMsgRes = await request(app)
      .post(`/api/messages/conversations/${companyUserId}`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({ content: 'Chào doanh nghiệp, trao đổi kế hoạch MOU (test).' });
    assert.equal(sendMsgRes.status, 201);

    const convRes = await request(app)
      .get(`/api/messages/conversations/${companyUserId}`)
      .set('Authorization', `Bearer ${schoolToken}`);
    assert.equal(convRes.status, 200);
    createdConvId = convRes.body.data.conversation.id;
    assert.ok(convRes.body.data.conversation.messages.length >= 1);

    const companyNotif = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${companyToken}`);
    assert.equal(companyNotif.status, 200);
    assert.ok(companyNotif.body.data.items.some((n) => n.title.includes('Tin nhắn mới')));

    const meetRes = await request(app)
      .post('/api/meetings')
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({
        title: 'Họp triển khai thực tập (Test)',
        provider: 'JITSI',
        scheduledAt: new Date(Date.now() + 86400000).toISOString(),
        durationMin: 45,
        inviteeIds: [companyUserId],
      });
    assert.equal(meetRes.status, 201);
    assert.match(meetRes.body.data.meeting.meetingUrl, /^https:\/\/meet\.jit\.si\//);
    createdMeetingIds.push(meetRes.body.data.meeting.id);

    const meetListRes = await request(app)
      .get('/api/meetings')
      .set('Authorization', `Bearer ${companyToken}`);
    assert.equal(meetListRes.status, 200);
    assert.ok(meetListRes.body.data.items.some((m) => m.id === meetRes.body.data.meeting.id));

    const delMeetRes = await request(app)
      .delete(`/api/meetings/${meetRes.body.data.meeting.id}`)
      .set('Authorization', `Bearer ${schoolToken}`);
    assert.equal(delMeetRes.status, 200);
    assert.ok(schoolUserId);
  });
});
