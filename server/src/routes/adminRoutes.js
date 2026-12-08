import { Router } from 'express';
import {
  createCampusLocation,
  createDepartment,
  createStaffOrUser,
  deleteCampusLocation,
  exportComplaintsCSV,
  getAdminAnalytics,
  getAuditLogs,
  getCampusLocations,
  getDepartments,
  getSystemSettings,
  getUsers,
  triggerEscalationCheck,
  updateDepartment,
  updateSystemSettings,
  updateUserByAdmin,
} from '../controllers/adminController.js';
import { authorizeRoles, optionalAuth, protect } from '../middleware/auth.js';
import { ROLES } from '../constants/domain.js';

const router = Router();

// Public/authenticated metadata reads
router.get('/departments', optionalAuth, getDepartments);
router.get('/locations', optionalAuth, getCampusLocations);
router.get('/settings', optionalAuth, getSystemSettings);

// Admin-only management endpoints
router.get('/analytics', protect, authorizeRoles(ROLES.ADMIN), getAdminAnalytics);
router.get('/reports/csv', protect, authorizeRoles(ROLES.ADMIN), exportComplaintsCSV);
router.get('/users', protect, authorizeRoles(ROLES.ADMIN), getUsers);
router.post('/users', protect, authorizeRoles(ROLES.ADMIN), createStaffOrUser);
router.patch('/users/:id', protect, authorizeRoles(ROLES.ADMIN), updateUserByAdmin);

router.post('/departments', protect, authorizeRoles(ROLES.ADMIN), createDepartment);
router.patch('/departments/:id', protect, authorizeRoles(ROLES.ADMIN), updateDepartment);

router.post('/locations', protect, authorizeRoles(ROLES.ADMIN), createCampusLocation);
router.delete('/locations/:id', protect, authorizeRoles(ROLES.ADMIN), deleteCampusLocation);

router.get('/audit-logs', protect, authorizeRoles(ROLES.ADMIN), getAuditLogs);
router.patch('/settings', protect, authorizeRoles(ROLES.ADMIN), updateSystemSettings);
router.post('/escalations/run', protect, authorizeRoles(ROLES.ADMIN), triggerEscalationCheck);

export default router;
