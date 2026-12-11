import { Router } from 'express';
import { optionalAuthenticate } from '../../middlewares/optionalAuth.js';
import { formRateLimiter } from '../../middlewares/rateLimit.js';
import * as landingController from './landing.controller.js';

const router = Router();

router.post('/leads', formRateLimiter, landingController.createLead);
router.post(
  '/quiz-results',
  optionalAuthenticate,
  landingController.saveQuizResult
);

export default router;
