import { Router } from 'express';
import {
  createAnnouncement,
  createLostFoundItem,
  createTimetableEntry,
  deleteAnnouncement,
  deleteEmergencyContact,
  deleteTimetableEntry,
  getAnnouncements,
  getEmergencyContacts,
  getLostFoundItems,
  getTimetables,
  submitLostFoundClaim,
  updateLostFoundStatusOrClaim,
  upsertEmergencyContact,
} from '../controllers/communityController.js';
import {
  createHostel,
  createHostelRoom,
  createMaintenanceRequest,
  createOrUpdateBook,
  deleteBusRoute,
  getBusRoutes,
  getHostelInfo,
  getLibraryBooks,
  getMaintenanceRequests,
  getMessData,
  issueOrReturnBook,
  submitMessFeedback,
  updateMaintenanceRequest,
  upsertBusRoute,
  upsertMessMenu,
} from '../controllers/campusServicesController.js';
import { authorizeRoles, optionalAuth, protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createMaintenanceSchema } from '../validators/schemas.js';
import { uploadMiddleware } from '../services/uploadService.js';
import { ROLES } from '../constants/domain.js';

const router = Router();

// Lost & Found
router.get('/lost-found', protect, getLostFoundItems);
router.post('/lost-found', protect, uploadMiddleware.single('image'), createLostFoundItem);
router.post('/lost-found/:id/claims', protect, submitLostFoundClaim);
router.patch('/lost-found/:id', protect, updateLostFoundStatusOrClaim);

// Announcements
router.get('/announcements', protect, getAnnouncements);
router.post(
  '/announcements',
  protect,
  authorizeRoles(ROLES.ADMIN),
  uploadMiddleware.single('attachment'),
  createAnnouncement
);
router.delete('/announcements/:id', protect, authorizeRoles(ROLES.ADMIN), deleteAnnouncement);

// Timetables
router.get('/timetables', protect, getTimetables);
router.post('/timetables', protect, authorizeRoles(ROLES.ADMIN), createTimetableEntry);
router.delete('/timetables/:id', protect, authorizeRoles(ROLES.ADMIN), deleteTimetableEntry);

// Emergency Contacts
router.get('/emergency', optionalAuth, getEmergencyContacts);
router.post('/emergency', protect, authorizeRoles(ROLES.ADMIN), upsertEmergencyContact);
router.patch('/emergency/:id', protect, authorizeRoles(ROLES.ADMIN), upsertEmergencyContact);
router.delete('/emergency/:id', protect, authorizeRoles(ROLES.ADMIN), deleteEmergencyContact);

// Library
router.get('/library/books', protect, getLibraryBooks);
router.post('/library/books', protect, authorizeRoles(ROLES.ADMIN, ROLES.STAFF), createOrUpdateBook);
router.patch('/library/books/:id', protect, authorizeRoles(ROLES.ADMIN, ROLES.STAFF), createOrUpdateBook);
router.post('/library/books/:id/circulation', protect, authorizeRoles(ROLES.ADMIN, ROLES.STAFF), issueOrReturnBook);

// Hostel
router.get('/hostels', protect, getHostelInfo);
router.post('/hostels', protect, authorizeRoles(ROLES.ADMIN), createHostel);
router.post('/hostels/rooms', protect, authorizeRoles(ROLES.ADMIN), createHostelRoom);

// Mess
router.get('/mess', protect, getMessData);
router.put('/mess/menu', protect, authorizeRoles(ROLES.ADMIN), upsertMessMenu);
router.post('/mess/feedback', protect, submitMessFeedback);

// Transport / Bus
router.get('/transport/routes', protect, getBusRoutes);
router.post('/transport/routes', protect, authorizeRoles(ROLES.ADMIN), upsertBusRoute);
router.patch('/transport/routes/:id', protect, authorizeRoles(ROLES.ADMIN), upsertBusRoute);
router.delete('/transport/routes/:id', protect, authorizeRoles(ROLES.ADMIN), deleteBusRoute);

// Maintenance Requests
router.get('/maintenance', protect, getMaintenanceRequests);
router.post(
  '/maintenance',
  protect,
  uploadMiddleware.array('images', 4),
  validateBody(createMaintenanceSchema),
  createMaintenanceRequest
);
router.patch(
  '/maintenance/:id',
  protect,
  authorizeRoles(ROLES.STAFF, ROLES.ADMIN),
  uploadMiddleware.array('proof', 3),
  updateMaintenanceRequest
);

export default router;
