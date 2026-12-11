import { Router } from 'express';
import multer from 'multer';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import * as controller from './partnerships.controller.js';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter(_req, file, cb) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new AppError(
          'Chỉ hỗ trợ tệp PDF, DOC, DOCX, PNG hoặc JPG (tối đa 10MB).',
          400
        )
      );
    }
    return cb(null, true);
  },
});

const router = Router();

router.use(authenticate, requireRole('SCHOOL'));

router.get('/companies', controller.listCompanies);
router.get('/', controller.list);
router.post('/', controller.create);
router.get('/:id', controller.getById);
router.patch('/:id', controller.update);
router.delete('/:id', controller.remove);

router.post('/:id/documents', upload.single('file'), controller.uploadDocument);
router.get('/:id/documents/:docId/download', controller.downloadDocument);
router.delete('/:id/documents/:docId', controller.deleteDocument);

export default router;
