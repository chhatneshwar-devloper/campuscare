import { Router } from 'express';
import {
  changePassword,
  forgotPassword,
  getMe,
  login,
  logout,
  registerStudent,
  resetPassword,
  updateProfile,
  uploadAvatar,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerStudentSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../validators/schemas.js';
import { uploadMiddleware } from '../services/uploadService.js';

const router = Router();

router.post('/register', validateBody(registerStudentSchema), registerStudent);
router.post('/login', validateBody(loginSchema), login);
router.post('/logout', protect, logout);
router.post('/forgot-password', validateBody(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', validateBody(resetPasswordSchema), resetPassword);
router.get('/me', protect, getMe);
router.patch('/profile', protect, validateBody(updateProfileSchema), updateProfile);
router.patch('/change-password', protect, validateBody(changePasswordSchema), changePassword);
router.post('/avatar', protect, uploadMiddleware.single('avatar'), uploadAvatar);

export default router;
