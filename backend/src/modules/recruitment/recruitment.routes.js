import { Router } from 'express';
import multer from 'multer';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import * as controller from './recruitment.controller.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const router = Router();

router.use(authenticate);

// Jobs
router.get('/jobs', requireRole('SCHOOL', 'COMPANY', 'STUDENT'), controller.listJobs);
router.post('/jobs', requireRole('COMPANY'), controller.createJob);
router.patch('/jobs/:id', requireRole('COMPANY'), controller.updateJob);
router.delete('/jobs/:id', requireRole('COMPANY'), controller.deleteJob);
router.patch('/jobs/:id/review', requireRole('SCHOOL'), controller.reviewJob);

// Applications
router.post('/jobs/:id/apply', requireRole('STUDENT'), controller.applyJob);
router.get(
  '/jobs/:id/applications',
  requireRole('COMPANY'),
  controller.listJobApplications
);
router.get('/applications/my', requireRole('STUDENT'), controller.listMyApplications);
router.patch(
  '/applications/:id/status',
  requireRole('COMPANY'),
  controller.updateApplicationStatus
);

// CVs
router.get('/cvs', requireRole('STUDENT'), controller.listCVs);
router.post('/cvs', requireRole('STUDENT'), upload.single('file'), controller.uploadCV);
router.get('/cvs/:id/download', requireRole('STUDENT', 'COMPANY'), controller.downloadCV);
router.delete('/cvs/:id', requireRole('STUDENT'), controller.deleteCV);

export default router;
