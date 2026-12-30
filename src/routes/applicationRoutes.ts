import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createApplication } from '../controller/applicationController';

const router = Router();

const applicationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many applications. Please try again later.' },
});

// POST /api/applications  (public) — driver application from /bli-akare
router.post('/', applicationLimiter, createApplication);

export default router;
