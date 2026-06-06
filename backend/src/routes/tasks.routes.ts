import { Router } from 'express';
import {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  addComment,
  addAttachment,
} from '../controllers/tasks.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// Apply auth middleware to all task routes
router.use(authenticate);

router.get('/', getTasks);
router.get('/:id', getTaskById);
router.post('/', createTask);
router.put('/:id', updateTask);
router.delete('/:id', deleteTask);

router.post('/:id/comments', addComment);
router.post('/:id/attachments', addAttachment);

export default router;
