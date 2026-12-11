import { prisma } from '../../config/prisma.js';
import { createLeadSchema, createQuizResultSchema } from './landing.schema.js';

export async function createLead(req, res, next) {
  try {
    const parsed = createLeadSchema.parse(req.body);

    // Honeypot anti-spam: bots filling hidden "website" field get silent 201 without DB write
    if (parsed.website && parsed.website.trim().length > 0) {
      return res.status(201).json({
        success: true,
        message:
          'Đã ghi nhận thông tin đăng ký tư vấn. Đội ngũ EduFlow sẽ liên hệ lại sớm.',
      });
    }

    const lead = await prisma.lead.create({
      data: {
        fullName: parsed.fullName,
        email: parsed.email,
        phone: parsed.phone || null,
        organizationName: parsed.organizationName || null,
        roleType: parsed.roleType,
        message: parsed.message || null,
      },
    });

    return res.status(201).json({
      success: true,
      message:
        'Đã ghi nhận thông tin đăng ký tư vấn. Đội ngũ EduFlow sẽ liên hệ lại sớm.',
      data: { lead },
    });
  } catch (err) {
    next(err);
  }
}

export async function saveQuizResult(req, res, next) {
  try {
    const parsed = createQuizResultSchema.parse(req.body);
    const userId = req.user?.id || null;

    const quizResult = await prisma.$transaction(async (tx) => {
      const created = await tx.quizResult.create({
        data: {
          userId,
          answers: parsed.answers,
          topTrack: parsed.topTrack,
          summary: parsed.summary || null,
        },
      });

      if (req.user?.role === 'STUDENT') {
        await tx.skillPassport.updateMany({
          where: { studentId: req.user.id },
          data: { careerTrack: parsed.topTrack },
        });
      }

      return created;
    });

    return res.status(201).json({
      success: true,
      savedToProfile: req.user?.role === 'STUDENT',
      message:
        req.user?.role === 'STUDENT'
          ? 'Đã lưu kết quả định hướng vào hồ sơ Skill Passport của bạn.'
          : 'Đã ghi nhận kết quả định hướng.',
      data: { quizResult },
    });
  } catch (err) {
    next(err);
  }
}
