import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

const MINIMAL_PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Count 0/Kids[]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF'
);

describe('EduFlow Messaging & Meetings Upgrade (Contact Policy, Groups, Attachments, Minutes, .ics)', () => {
  let schoolToken = '';
  let companyToken = '';
  let studentToken = '';
  let adminToken = '';
  let schoolUserId = '';
  let companyUserId = '';
  let studentUserId = '';
  let outsiderStudentToken = '';
  let outsiderStudentId = '';
  let seededPartnershipId = '';

  const createdEmails = [];
  const createdConvIds = [];
  const createdMeetingIds = [];

  before(async () => {
    const [schoolRes, companyRes, studentRes, adminRes] = await Promise.all([
      request(app).post('/api/auth/demo-login').send({ role: 'SCHOOL' }),
      request(app).post('/api/auth/demo-login').send({ role: 'COMPANY' }),
      request(app).post('/api/auth/demo-login').send({ role: 'STUDENT' }),
      request(app).post('/api/auth/demo-login').send({ role: 'ADMIN' }),
    ]);

    schoolToken = schoolRes.body.data.accessToken;
    companyToken = companyRes.body.data.accessToken;
    studentToken = studentRes.body.data.accessToken;
    adminToken = adminRes.body.data.accessToken;

    schoolUserId = schoolRes.body.data.user.id;
    companyUserId = companyRes.body.data.user.id;
    studentUserId = studentRes.body.data.user.id;

    // Tạo 1 sinh viên ngoài (chưa xác minh trường, chưa ứng tuyển công ty)
    const outsiderEmail = `outsider-sv-${Date.now()}@example.com`;
    createdEmails.push(outsiderEmail);
    const hash = await bcrypt.hash('Password123!', 10);
    const outsider = await prisma.user.create({
      data: {
        email: outsiderEmail,
        passwordHash: hash,
        fullName: 'Sinh viên Ngoài (Test)',
        role: 'STUDENT',
        status: 'ACTIVE',
      },
    });
    outsiderStudentId = outsider.id;
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: outsiderEmail, password: 'Password123!' });
    outsiderStudentToken = loginRes.body.data.accessToken;

    const mou = await prisma.partnership.findFirst({
      where: { isDemo: true },
      select: { id: true },
    });
    seededPartnershipId = mou.id;
  });

  after(async () => {
    if (createdMeetingIds.length > 0) {
      await prisma.meeting.deleteMany({
        where: { id: { in: createdMeetingIds } },
      });
    }
    if (createdConvIds.length > 0) {
      await prisma.conversation.deleteMany({
        where: { id: { in: createdConvIds } },
      });
    }
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
    }
  });

  it('enforces contact rules: student->unapplied company (403), student->student (403), admin normal chat (403)', async () => {
    // Sinh viên ngoài nhắn cho Doanh nghiệp chưa ứng tuyển -> 403
    const unappliedRes = await request(app)
      .post(`/api/messages/conversations/${companyUserId}`)
      .set('Authorization', `Bearer ${outsiderStudentToken}`)
      .send({ content: 'Xin chào công ty chưa ứng tuyển' });
    assert.equal(unappliedRes.status, 403);

    // Sinh viên nhắn cho Sinh viên khác -> 403
    const svToSvRes = await request(app)
      .post(`/api/messages/conversations/${outsiderStudentId}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ content: 'Chào bạn sinh viên' });
    assert.equal(svToSvRes.status, 403);

    // Admin gọi contacts / nhắn tin thông thường -> 403
    const adminChatRes = await request(app)
      .get('/api/messages/contacts')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminChatRes.status, 403);
  });

  it('supports MOU group chat, attachment upload, blocks outsider attachment download (403), and Admin oversight on report', async () => {
    // Tạo nhóm gắn với MOU
    const groupRes = await request(app)
      .post('/api/messages/groups')
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({
        title: 'Nhóm Hợp tác MOU Test',
        partnershipId: seededPartnershipId,
        memberIds: [companyUserId],
      });
    assert.equal(groupRes.status, 201);
    const groupId = groupRes.body.data.group.id;
    createdConvIds.push(groupId);

    // Thử thêm sinh viên ngoài vào nhóm MOU -> 403
    const addOutsider = await request(app)
      .post(`/api/messages/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({ userId: outsiderStudentId });
    assert.equal(addOutsider.status, 403);

    // Gửi tin nhắn kèm file PDF trong nhóm
    const sendFileRes = await request(app)
      .post(`/api/messages/rooms/${groupId}`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .field('content', 'Gửi tài liệu kế hoạch hợp tác')
      .attach('file', MINIMAL_PDF, 'ke-hoach.pdf');
    assert.equal(sendFileRes.status, 201);
    const msgId = sendFileRes.body.data.message.id;
    assert.ok(sendFileRes.body.data.message.attachmentUrl);

    // Doanh nghiệp trong nhóm kiểm tra unread count -> >= 1
    const unreadRes = await request(app)
      .get('/api/messages/unread-count')
      .set('Authorization', `Bearer ${companyToken}`);
    assert.equal(unreadRes.status, 200);
    assert.ok(unreadRes.body.data.unreadCount >= 1);

    // Người ngoài cuộc trò chuyện tải file đính kèm -> 403
    const outsiderDownload = await request(app)
      .get(`/api/messages/attachments/${msgId}/download`)
      .set('Authorization', `Bearer ${outsiderStudentToken}`);
    assert.equal(outsiderDownload.status, 403);

    // Thành viên trong nhóm tải file đính kèm -> 200
    const memberDownload = await request(app)
      .get(`/api/messages/attachments/${msgId}/download`)
      .set('Authorization', `Bearer ${companyToken}`);
    assert.equal(memberDownload.status, 200);

    // Admin chưa có báo cáo vi phạm -> xem phòng chat bị 403
    const adminBeforeReport = await request(app)
      .get(`/api/messages/rooms/${groupId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminBeforeReport.status, 403);

    // Thành viên gửi báo cáo vi phạm -> Admin xem được (200)
    const reportRes = await request(app)
      .post(`/api/messages/rooms/${groupId}/report`)
      .set('Authorization', `Bearer ${companyToken}`)
      .send({ reason: 'Kiểm tra nội dung trao đổi có dấu hiệu vi phạm.' });
    assert.equal(reportRes.status, 201);

    const adminAfterReport = await request(app)
      .get(`/api/messages/rooms/${groupId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminAfterReport.status, 200);
  });

  it('enforces meeting invite policy (403 for unrelated user), generates unpredictable Jitsi URL, RSVP, .ics, minutes & 30m reminder', async () => {
    const soon = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    // Mời sinh viên ngoài không thuộc tổ chức liên quan -> 403
    const badInviteRes = await request(app)
      .post('/api/meetings')
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({
        title: 'Cuộc họp mời sai đối tượng',
        provider: 'JITSI',
        scheduledAt: soon,
        partnershipId: seededPartnershipId,
        inviteeIds: [outsiderStudentId],
      });
    assert.equal(badInviteRes.status, 403);

    // Tạo lịch họp gắn MOU và mời đại diện Doanh nghiệp hợp lệ
    const createRes = await request(app)
      .post('/api/meetings')
      .set('Authorization', `Bearer ${schoolToken}`)
      .send({
        title: 'Họp triển khai MOU 2026',
        provider: 'JITSI',
        scheduledAt: soon,
        durationMin: 60,
        partnershipId: seededPartnershipId,
        inviteeIds: [companyUserId],
      });
    assert.equal(createRes.status, 201);
    const meeting = createRes.body.data.meeting;
    createdMeetingIds.push(meeting.id);
    assert.match(meeting.meetingUrl, /^https:\/\/meet\.jit\.si\/eduflow-[a-f0-9]{24}$/);

    // Doanh nghiệp xác nhận tham gia (RSVP ACCEPTED)
    const rsvpRes = await request(app)
      .patch(`/api/meetings/${meeting.id}/rsvp`)
      .set('Authorization', `Bearer ${companyToken}`)
      .send({ status: 'ACCEPTED' });
    assert.equal(rsvpRes.status, 200);
    assert.equal(rsvpRes.body.data.invite.status, 'ACCEPTED');

    // Tải file .ics
    const icsRes = await request(app)
      .get(`/api/meetings/${meeting.id}/ics`)
      .set('Authorization', `Bearer ${companyToken}`);
    assert.equal(icsRes.status, 200);
    assert.match(icsRes.headers['content-type'], /text\/calendar/);
    assert.ok(icsRes.text.includes('BEGIN:VCALENDAR'));
    assert.ok(icsRes.text.includes('TRIGGER:-PT30M'));

    // Lưu biên bản cuộc họp (ghi chú + file PDF)
    const minutesRes = await request(app)
      .patch(`/api/meetings/${meeting.id}/minutes`)
      .set('Authorization', `Bearer ${schoolToken}`)
      .field('notes', 'Thống nhất tiếp nhận 20 thực tập sinh.')
      .attach('file', MINIMAL_PDF, 'bien-ban.pdf');
    assert.equal(minutesRes.status, 200);
    assert.equal(minutesRes.body.data.meeting.minutesFileName, 'bien-ban.pdf');

    // Xử lý nhắc lịch trước 30 phút
    const remindRes = await request(app)
      .post('/api/meetings/process-reminders')
      .set('Authorization', `Bearer ${schoolToken}`);
    assert.equal(remindRes.status, 200);
    assert.ok(remindRes.body.data.sentCount >= 1);

    // Dọn document biên bản vừa tự động tạo trong MOU để giữ sạch seed
    await prisma.document.deleteMany({
      where: {
        partnershipId: seededPartnershipId,
        title: `Biên bản: ${meeting.title}`,
      },
    });
  });
});
