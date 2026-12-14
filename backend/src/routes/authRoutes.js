import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as authCtrl from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' },
});

router.post('/register', authLimiter, authCtrl.register);
router.post('/login', authLimiter, authCtrl.login);
router.post('/google', authLimiter, authCtrl.googleAuth);
router.post('/verify-email', authCtrl.verifyEmail);
router.post('/resend-verification', protect, authCtrl.resendVerification);
router.post('/forgot-password', authLimiter, authCtrl.forgotPassword);
router.post('/reset-password', authLimiter, authCtrl.resetPassword);
router.post('/logout', authCtrl.logout);

router.get('/me', protect, authCtrl.getMe);
router.put('/profile', protect, upload.single('avatar'), authCtrl.updateProfile);
router.put('/change-password', protect, authCtrl.changePassword);

export default router;
