import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { apiRateLimiter } from './middlewares/rateLimit.js';
import authRoutes from './modules/auth/auth.routes.js';
import landingRoutes from './modules/landing/landing.routes.js';
import partnershipsRoutes from './modules/partnerships/partnerships.routes.js';
import eventsRoutes from './modules/events/events.routes.js';
import passportRoutes from './modules/passport/passport.routes.js';
import recruitmentRoutes from './modules/recruitment/recruitment.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import schoolRoutes from './modules/school/school.routes.js';
import reportsRoutes from './modules/reports/reports.routes.js';
import companyRoutes from './modules/company/company.routes.js';
import studentRoutes from './modules/student/student.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';
import messagingRoutes from './modules/messaging/messaging.routes.js';

const app = express();
app.set('trust proxy', 1);

const allowedOrigins = env.frontendUrl
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'eduflow-api',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', apiRateLimiter);
app.use('/api/auth', authRoutes);
app.use('/api', landingRoutes);
app.use('/api/partnerships', partnershipsRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/school', schoolRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api', messagingRoutes);
app.use('/api', passportRoutes);
app.use('/api', recruitmentRoutes);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Không tìm thấy endpoint yêu cầu.',
  });
});

app.use(errorHandler);

export default app;
