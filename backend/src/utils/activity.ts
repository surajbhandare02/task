import { prisma } from './prisma.js';

export async function logActivity(
  userId: string,
  taskId: string | null,
  action: string,
  details: string | null = null,
) {
  try {
    await prisma.activityLog.create({
      data: {
        userId,
        taskId,
        action,
        details,
      },
    });
  } catch (err) {
    console.error('Failed to log activity:', err);
  }
}
