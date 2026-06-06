import { z } from 'zod';

const TaskStatusEnum = z.enum(['TODO', 'IN_PROGRESS', 'REVIEW', 'COMPLETED']);
const TaskPriorityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().trim().optional(),
  status: TaskStatusEnum.optional().default('TODO'),
  priority: TaskPriorityEnum.optional().default('MEDIUM'),
  dueDate: z.string().datetime({ message: 'Invalid due date format' }).optional().nullable(),
  assigneeId: z.string().uuid('Invalid assignee ID format').optional().nullable(),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1, 'Title cannot be empty').optional(),
  description: z.string().trim().optional().nullable(),
  status: TaskStatusEnum.optional(),
  priority: TaskPriorityEnum.optional(),
  dueDate: z.string().datetime({ message: 'Invalid due date format' }).optional().nullable(),
  assigneeId: z.string().uuid('Invalid assignee ID format').optional().nullable(),
});

export const commentSchema = z.object({
  content: z.string().trim().min(1, 'Comment content cannot be empty'),
});

export const attachmentSchema = z.object({
  fileName: z.string().trim().min(1, 'File name is required'),
  fileUrl: z.string().url('Invalid file URL format'),
  fileType: z.string().trim().min(1, 'File type is required'),
  fileSize: z.number().positive('File size must be positive'),
});
