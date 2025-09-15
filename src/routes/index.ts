import { Router } from 'express';
import identifyController from '../controllers/identifyController';
import { validateIdentifyRequest } from '../middleware/validateRequest';

const router = Router();

// Define routes
router.post('/identify', validateIdentifyRequest, identifyController.identify);

// Health check route
router.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

export default router;
