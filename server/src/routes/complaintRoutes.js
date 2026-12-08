import { Router } from 'express';
import {
  addComplaintNote,
  assignComplaint,
  createComplaint,
  getComplaintById,
  getComplaints,
  getMapComplaints,
  reopenComplaint,
  submitFeedback,
  supportDuplicateComplaint,
  updateComplaintStatus,
} from '../controllers/complaintController.js';
import { authorizeRoles, optionalAuth, protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  assignComplaintSchema,
  createComplaintSchema,
  feedbackSchema,
  updateStatusSchema,
} from '../validators/schemas.js';
import { uploadMiddleware } from '../services/uploadService.js';
import { ROLES } from '../constants/domain.js';

const router = Router();

router.get('/map', optionalAuth, getMapComplaints);
router.get('/', protect, getComplaints);
router.post(
  '/',
  protect,
  uploadMiddleware.array('media', 5),
  validateBody(createComplaintSchema),
  createComplaint
);
router.get('/:id', protect, getComplaintById);
router.patch(
  '/:id/status',
  protect,
  authorizeRoles(ROLES.STAFF, ROLES.ADMIN),
  uploadMiddleware.array('proof', 4),
  validateBody(updateStatusSchema),
  updateComplaintStatus
);
router.patch(
  '/:id/assign',
  protect,
  authorizeRoles(ROLES.STAFF, ROLES.ADMIN),
  validateBody(assignComplaintSchema),
  assignComplaint
);
router.post('/:id/notes', protect, uploadMiddleware.array('attachments', 3), addComplaintNote);
router.post('/:id/reopen', protect, reopenComplaint);
router.post('/:id/feedback', protect, validateBody(feedbackSchema), submitFeedback);
router.post('/:id/support', protect, supportDuplicateComplaint);

export default router;
