import { Router } from 'express';
import multer from 'multer';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import * as controller from './recruitment.controller.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const router = Router();

// Jobs
router.get('/jobs/schools', authenticate, requireRole('COMPANY'), controller.listSchools);
router.get('/jobs', authenticate, requireRole('SCHOOL', 'COMPANY', 'STUDENT'), controller.listJobs);
router.post('/jobs', authenticate, requireRole('COMPANY'), controller.createJob);
router.patch('/jobs/:id', authenticate, requireRole('COMPANY'), controller.updateJob);
router.delete('/jobs/:id', authenticate, requireRole('COMPANY'), controller.deleteJob);
router.patch('/jobs/:id/review', authenticate, requireRole('SCHOOL'), controller.reviewJob);

// Applications
router.post('/jobs/:id/apply', authenticate, requireRole('STUDENT'), controller.applyJob);
router.get(
  '/jobs/:id/applications',
  authenticate,
  requireRole('COMPANY'),
  controller.listJobApplications
);
router.get('/applications/my', authenticate, requireRole('STUDENT'), controller.listMyApplications);
router.patch(
  '/applications/:id/status',
  authenticate,
  requireRole('COMPANY'),
  controller.updateApplicationStatus
);
router.delete(
  '/applications/:id',
  authenticate,
  requireRole('STUDENT'),
  controller.withdrawApplication
);

// CVs
router.get('/cvs', authenticate, requireRole('STUDENT'), controller.listCVs);
router.post('/cvs', authenticate, requireRole('STUDENT'), upload.single('file'), controller.uploadCV);
router.get('/cvs/:id/download', authenticate, requireRole('STUDENT', 'COMPANY'), controller.downloadCV);
router.delete('/cvs/:id', authenticate, requireRole('STUDENT'), controller.deleteCV);

export default router;
