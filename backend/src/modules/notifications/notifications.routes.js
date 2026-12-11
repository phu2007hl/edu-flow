import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import * as controller from './notifications.controller.js';

const router = Router();

router.get('/', authenticate, controller.list);
router.patch('/read-all', authenticate, controller.markAllRead);
router.patch('/:id/read', authenticate, controller.markRead);

export default router;
