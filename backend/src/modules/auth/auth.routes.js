import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { authRateLimiter } from '../../middlewares/rateLimit.js';
import * as authController from './auth.controller.js';

const router = Router();

router.get('/schools', authController.listApprovedSchools);
router.get('/captcha', authController.getCaptcha);
router.post('/register', authRateLimiter, authController.register);
router.post('/login', authRateLimiter, authController.login);
router.post('/demo-login', authRateLimiter, authController.demoLogin);
router.post('/forgot-password', authRateLimiter, authController.forgotPassword);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.get('/me', authenticate, authController.me);

export default router;
