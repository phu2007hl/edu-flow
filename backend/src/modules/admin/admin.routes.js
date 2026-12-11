import { Router } from 'express';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import * as controller from './admin.controller.js';

const router = Router();

router.use(authenticate, requireRole('ADMIN'));

router.get('/overview', controller.overview);
router.get('/users', controller.listUsers);
router.patch('/users/:id/status', controller.updateUserStatus);
router.patch('/users/:id/role', controller.updateUserRole);
router.get('/organizations', controller.listOrganizations);
router.patch('/organizations/:id/review', controller.reviewOrganization);
router.get('/leads', controller.listLeads);

export default router;
