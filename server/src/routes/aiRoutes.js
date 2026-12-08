import { Router } from 'express';
import {
  categorizeComplaint,
  checkDuplicates,
  complaintAssistant,
  summarizeComplaint,
} from '../controllers/aiController.js';
import { authorizeRoles, protect } from '../middleware/auth.js';
import { ROLES } from '../constants/domain.js';

const router = Router();

router.post('/complaint-assistant', protect, complaintAssistant);
router.post('/categorize', protect, categorizeComplaint);
router.post('/summarize', protect, authorizeRoles(ROLES.STAFF, ROLES.ADMIN), summarizeComplaint);
router.post('/duplicate-check', protect, checkDuplicates);

export default router;
