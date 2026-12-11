import { Router } from 'express';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import * as controller from './passport.controller.js';

const router = Router();

// Public endpoint (no login required)
router.get('/passport/public/:code', controller.getPublicPassport);

// Student endpoints
router.get('/passport/me', authenticate, requireRole('STUDENT'), controller.getMyPassport);
router.patch('/passport/me', authenticate, requireRole('STUDENT'), controller.updateMyPassport);
router.post('/passport/me/items', authenticate, requireRole('STUDENT'), controller.addItem);
router.patch(
  '/passport/me/items/:itemId',
  authenticate,
  requireRole('STUDENT'),
  controller.updateItem
);
router.delete(
  '/passport/me/items/:itemId',
  authenticate,
  requireRole('STUDENT'),
  controller.deleteItem
);

// School verification endpoints
router.get(
  '/passport/school/pending',
  authenticate,
  requireRole('SCHOOL'),
  controller.listPendingForSchool
);
router.patch(
  '/passport/school/items/:itemId/verify',
  authenticate,
  requireRole('SCHOOL'),
  controller.verifyItem
);

// Company evaluation endpoint
router.post(
  '/evaluations',
  authenticate,
  requireRole('COMPANY'),
  controller.createEvaluation
);

export default router;
