import { Router } from 'express';
import { getPrices, updatePrices } from '../controller/priceController';
import { requireAdmin } from '../middleware/auth';

const router = Router();

// GET /api/prices  (public)
router.get('/', getPrices);

// PUT /api/prices  (admin only)
router.put('/', requireAdmin, updatePrices);

export default router;
