import { prisma } from './prisma.js';
import { Server } from 'socket.io';

export async function createNotification(
  io: Server | null,
  userId: string,
  taskId: string | null,
  type: string,
  title: string,
  message: string,
) {
  try {
    const notification = await prisma.notification.create({
      data: {
        userId,
        taskId,
        type,
        title,
        message,
        isRead: false,
      },
    });

    if (io) {
      io.to(`user:${userId}`).emit('notification:new', { notification });
      console.log(`[Socket] Real-time notification dispatched to user:${userId}`);
    }

    return notification;
  } catch (err) {
    console.error('Failed to create/dispatch notification:', err);
    return null;
  }
}
