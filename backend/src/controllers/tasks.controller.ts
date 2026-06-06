import { Response } from 'express';
import { prisma } from '../utils/prisma.js';
import { createTaskSchema, updateTaskSchema, commentSchema, attachmentSchema } from '../validators/tasks.js';
import { logActivity } from '../utils/activity.js';
import { createNotification } from '../utils/notification.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

// Helper to get socket server instance
const getIo = (req: AuthenticatedRequest) => req.app.get('io') || null;

export async function getTasks(req: AuthenticatedRequest, res: Response) {
  const { status, priority, assigneeId, search } = req.query;

  // Build filters dynamically
  const where: any = {};

  if (status) {
    where.status = status;
  }
  if (priority) {
    where.priority = priority;
  }
  if (assigneeId) {
    where.assigneeId = assigneeId;
  }
  if (search && typeof search === 'string') {
    where.OR = [
      { title: { contains: search } },
      { description: { contains: search } },
    ];
  }

  // If role is EMPLOYEE, they can only see tasks where they are the assignee OR they created
  if (req.user?.role === 'EMPLOYEE') {
    where.OR = [
      ...(where.OR || []),
      { assigneeId: req.user.id },
      { creatorId: req.user.id },
    ];
  }

  try {
    const tasks = await prisma.task.findMany({
      where,
      include: {
        creator: {
          select: { id: true, name: true, email: true, role: true },
        },
        assignee: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return res.json({ tasks });
  } catch (error) {
    console.error('getTasks error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getTaskById(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;

  try {
    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        creator: {
          select: { id: true, name: true, email: true, role: true },
        },
        assignee: {
          select: { id: true, name: true, email: true, role: true },
        },
        comments: {
          include: {
            user: {
              select: { id: true, name: true, email: true, role: true },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
        attachments: {
          include: {
            uploadedBy: {
              select: { id: true, name: true, email: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        activityLogs: {
          include: {
            user: {
              select: { id: true, name: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // RBAC: Check if Employee has permission to view this task
    if (req.user?.role === 'EMPLOYEE' && task.assigneeId !== req.user.id && task.creatorId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied: you do not have permission to view this task' });
    }

    return res.json({ task });
  } catch (error) {
    console.error('getTaskById error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function createTask(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  // RBAC: Employees cannot create tasks
  if (req.user.role === 'EMPLOYEE') {
    return res.status(403).json({ error: 'Access denied: Employees cannot create tasks' });
  }

  const result = createTaskSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: result.error.errors[0].message });
  }

  const { title, description, status, priority, dueDate, assigneeId } = result.data;

  try {
    // Check if assignee exists
    if (assigneeId) {
      const assigneeExists = await prisma.user.findUnique({ where: { id: assigneeId } });
      if (!assigneeExists) {
        return res.status(400).json({ error: 'Assignee user not found' });
      }
    }

    const task = await prisma.task.create({
      data: {
        title,
        description: description || null,
        status: status || 'TODO',
        priority: priority || 'MEDIUM',
        dueDate: dueDate ? new Date(dueDate) : null,
        creatorId: req.user.id,
        assigneeId: assigneeId || null,
      },
      include: {
        creator: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } },
      },
    });

    const io = getIo(req);

    // Logs & Notifications
    await logActivity(req.user.id, task.id, 'CREATE', `Created task "${task.title}"`);

    if (assigneeId) {
      await createNotification(
        io,
        assigneeId,
        task.id,
        'TASK_ASSIGNED',
        'New Task Assigned',
        `You have been assigned the task: "${task.title}"`,
      );
    }

    // Broadcast Task Creation
    io?.emit('task:created', { task });

    return res.status(201).json({ task });
  } catch (error) {
    console.error('createTask error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function updateTask(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const { id } = req.params;

  try {
    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const userRole = req.user.role;
    const userId = req.user.id;

    // RBAC: Employees can ONLY update status on tasks assigned to them
    if (userRole === 'EMPLOYEE') {
      if (existing.assigneeId !== userId) {
        return res.status(403).json({ error: 'Access denied: you are not assigned to this task' });
      }

      // Filter update request to only allow status
      const { status } = req.body;
      if (status === undefined) {
        return res.status(400).json({ error: 'Employees can only modify status' });
      }

      const updated = await prisma.task.update({
        where: { id },
        data: { status },
        include: {
          creator: { select: { id: true, name: true, email: true } },
          assignee: { select: { id: true, name: true, email: true } },
        },
      });

      const io = getIo(req);
      await logActivity(userId, id, 'STATUS_CHANGE', `Changed status to ${status}`);

      // Notify creator if employee updates status
      await createNotification(
        io,
        existing.creatorId,
        id,
        'TASK_UPDATED',
        'Task Status Changed',
        `${req.user.name} changed status of "${existing.title}" to ${status}`,
      );

      io?.emit('task:updated', { task: updated });
      return res.json({ task: updated });
    }

    // Manager / Admin update
    const result = updateTaskSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: result.error.errors[0].message });
    }

    const { title, description, status, priority, dueDate, assigneeId } = result.data;

    // Check assignee exists
    if (assigneeId) {
      const assigneeExists = await prisma.user.findUnique({ where: { id: assigneeId } });
      if (!assigneeExists) {
        return res.status(400).json({ error: 'Assignee user not found' });
      }
    }

    const updated = await prisma.task.update({
      where: { id },
      data: {
        title: title !== undefined ? title : undefined,
        description: description !== undefined ? description : undefined,
        status: status !== undefined ? status : undefined,
        priority: priority !== undefined ? priority : undefined,
        dueDate: dueDate !== undefined ? (dueDate ? new Date(dueDate) : null) : undefined,
        assigneeId: assigneeId !== undefined ? assigneeId : undefined,
      },
      include: {
        creator: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } },
      },
    });

    const io = getIo(req);

    // Track activity & send notifications
    const changes = [];
    if (status && status !== existing.status) {
      changes.push(`status to ${status}`);
      if (existing.assigneeId) {
        await createNotification(io, existing.assigneeId, id, 'TASK_UPDATED', 'Task Updated', `Task status updated to ${status}`);
      }
    }
    if (priority && priority !== existing.priority) {
      changes.push(`priority to ${priority}`);
    }
    if (assigneeId !== undefined && assigneeId !== existing.assigneeId) {
      changes.push('assignee');
      if (assigneeId) {
        await createNotification(io, assigneeId, id, 'TASK_ASSIGNED', 'Task Assigned', `You have been assigned to: "${updated.title}"`);
      }
      if (existing.assigneeId) {
        await createNotification(io, existing.assigneeId, id, 'TASK_UPDATED', 'Task Unassigned', `You have been unassigned from: "${updated.title}"`);
      }
    }

    const details = changes.length > 0 ? `Updated ${changes.join(', ')}` : 'Updated task details';
    await logActivity(userId, id, 'UPDATE', details);

    io?.emit('task:updated', { task: updated });

    return res.json({ task: updated });
  } catch (error) {
    console.error('updateTask error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function deleteTask(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  // RBAC: Only Admin & Manager can delete tasks
  if (req.user.role === 'EMPLOYEE') {
    return res.status(403).json({ error: 'Access denied: Employees cannot delete tasks' });
  }

  const { id } = req.params;

  try {
    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Task not found' });
    }

    await prisma.task.delete({ where: { id } });

    const io = getIo(req);
    await logActivity(req.user.id, null, 'DELETE', `Deleted task: "${existing.title}"`);

    // Notify assignee if deleted
    if (existing.assigneeId) {
      await createNotification(
        io,
        existing.assigneeId,
        null,
        'TASK_UPDATED',
        'Task Deleted',
        `The task "${existing.title}" was deleted.`,
      );
    }

    io?.emit('task:deleted', { id });

    return res.status(204).send();
  } catch (error) {
    console.error('deleteTask error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function addComment(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const { id: taskId } = req.params;

  const result = commentSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: result.error.errors[0].message });
  }

  const { content } = result.data;

  try {
    const task = await prisma.task.findUnique({ where: { id: taskId } });
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // RBAC: Employees can comment ONLY on tasks they participate in
    if (req.user.role === 'EMPLOYEE' && task.assigneeId !== req.user.id && task.creatorId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied: you cannot comment on this task' });
    }

    const comment = await prisma.comment.create({
      data: {
        content,
        taskId,
        userId: req.user.id,
      },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    const io = getIo(req);
    await logActivity(req.user.id, taskId, 'COMMENT_ADD', 'Added a comment');

    // Notify other users
    const notifyTargetIds = new Set<string>();
    if (task.creatorId !== req.user.id) notifyTargetIds.add(task.creatorId);
    if (task.assigneeId && task.assigneeId !== req.user.id) notifyTargetIds.add(task.assigneeId);

    for (const targetId of notifyTargetIds) {
      await createNotification(
        io,
        targetId,
        taskId,
        'NEW_COMMENT',
        'New Task Comment',
        `${req.user.name} commented on "${task.title}"`,
      );
    }

    io?.to(`task:${taskId}`).emit('comment:new', { comment });
    // Also broadcast updates to task details listeners
    io?.emit('task:comment_count_updated', { taskId });

    return res.status(201).json({ comment });
  } catch (error) {
    console.error('addComment error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function addAttachment(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const { id: taskId } = req.params;

  const result = attachmentSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: result.error.errors[0].message });
  }

  const { fileName, fileUrl, fileType, fileSize } = result.data;

  try {
    const task = await prisma.task.findUnique({ where: { id: taskId } });
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // RBAC: Employees can attach ONLY on tasks they participate in
    if (req.user.role === 'EMPLOYEE' && task.assigneeId !== req.user.id && task.creatorId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied: you cannot add attachments to this task' });
    }

    const attachment = await prisma.attachment.create({
      data: {
        fileName,
        fileUrl,
        fileType,
        fileSize,
        taskId,
        uploadedById: req.user.id,
      },
      include: {
        uploadedBy: { select: { id: true, name: true, email: true } },
      },
    });

    const io = getIo(req);
    await logActivity(req.user.id, taskId, 'ATTACHMENT_ADD', `Attached file "${fileName}"`);

    // Notify other users
    const notifyTargetIds = new Set<string>();
    if (task.creatorId !== req.user.id) notifyTargetIds.add(task.creatorId);
    if (task.assigneeId && task.assigneeId !== req.user.id) notifyTargetIds.add(task.assigneeId);

    for (const targetId of notifyTargetIds) {
      await createNotification(
        io,
        targetId,
        taskId,
        'TASK_UPDATED',
        'Attachment Added',
        `${req.user.name} attached file "${fileName}" to "${task.title}"`,
      );
    }

    io?.to(`task:${taskId}`).emit('attachment:new', { attachment });

    return res.status(201).json({ attachment });
  } catch (error) {
    console.error('addAttachment error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
