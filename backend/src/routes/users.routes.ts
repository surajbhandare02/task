import { Router } from 'express';
import { getUsers } from '../controllers/users.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, getUsers);

export default router;
