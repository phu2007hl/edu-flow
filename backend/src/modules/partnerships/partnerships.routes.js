import { Router } from 'express';
import multer from 'multer';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import * as controller from './partnerships.controller.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

const router = Router();

router.use(authenticate);

// Company read-only view & document download
router.get('/company-view', requireRole('COMPANY'), controller.listForCompany);
router.get(
  '/:id/documents/:docId/download',
  requireRole('SCHOOL', 'COMPANY'),
  controller.downloadDocument
);

// School full CRUD & document management
router.use(requireRole('SCHOOL'));

router.get('/companies', controller.listCompanies);
router.get('/', controller.list);
router.post('/', controller.create);
router.get('/:id', controller.getById);
router.patch('/:id', controller.update);
router.delete('/:id', controller.remove);

router.post('/:id/documents', upload.single('file'), controller.uploadDocument);
router.delete('/:id/documents/:docId', controller.deleteDocument);

export default router;
