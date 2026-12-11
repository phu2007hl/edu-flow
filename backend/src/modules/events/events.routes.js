import { Router } from 'express';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import * as controller from './events.controller.js';

const router = Router();

router.get('/', authenticate, requireRole('SCHOOL', 'COMPANY', 'STUDENT'), controller.list);
router.post('/', authenticate, requireRole('SCHOOL', 'COMPANY'), controller.create);
router.patch('/:id', authenticate, requireRole('SCHOOL'), controller.update);
router.delete('/:id', authenticate, requireRole('SCHOOL'), controller.remove);

router.post('/checkin', authenticate, requireRole('STUDENT'), controller.checkin);
router.post('/:id/register', authenticate, requireRole('STUDENT'), controller.register);
router.delete(
  '/:id/register',
  authenticate,
  requireRole('STUDENT'),
  controller.cancelRegistration
);
router.get(
  '/:id/qr-token',
  authenticate,
  requireRole('SCHOOL'),
  controller.getQrToken
);
router.get(
  '/:id/registrations',
  authenticate,
  requireRole('SCHOOL'),
  controller.listRegistrations
);
router.post(
  '/:id/registrations/:userId/checkin',
  authenticate,
  requireRole('SCHOOL'),
  controller.manualCheckin
);

export default router;
