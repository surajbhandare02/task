import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { io, Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { RootState } from '../store/index.js';
import { addToast } from '../store/toastSlice.js';
import { Task, Comment, Notification } from '../types/index.js';

let socket: Socket | null = null;

export function useWebSockets() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const token = useSelector((state: RootState) => state.auth.token);
  const user = useSelector((state: RootState) => state.auth.user);

  useEffect(() => {
    if (!token || !user) {
      if (socket) {
        socket.disconnect();
        socket = null;
        console.log('[Socket] Disconnected due to logout/missing credentials');
      }
      return;
    }

    const socketUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';

    // Establish WebSocket Connection
    socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      console.log(`[Socket] Connected successfully with ID: ${socket?.id}`);
    });

    socket.on('connected', (data: { userId: string }) => {
      console.log(`[Socket] Room joined for user:${data.userId}`);
    });

    // Real-Time Task Creation
    socket.on('task:created', (data: { task: Task }) => {
      console.log('[Socket] Task created:', data.task);
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      
      if (data.task.creatorId !== user.id) {
        dispatch(
          addToast({
            type: 'info',
            title: 'Task Created',
            message: `A new task "${data.task.title}" has been created.`,
          })
        );
      }
    });

    // Real-Time Task Updates
    socket.on('task:updated', (data: { task: Task }) => {
      console.log('[Socket] Task updated:', data.task);
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task', data.task.id] });

      // Notify assignee of edits
      if (data.task.assigneeId === user.id && data.task.creatorId !== user.id) {
        dispatch(
          addToast({
            type: 'info',
            title: 'Task Updated',
            message: `Your assigned task "${data.task.title}" was updated.`,
          })
        );
      }
    });

    // Real-Time Task Deletion
    socket.on('task:deleted', (data: { id: string }) => {
      console.log('[Socket] Task deleted with ID:', data.id);
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task', data.id] });
    });

    // Real-Time Comments
    socket.on('comment:new', (data: { comment: Comment }) => {
      console.log('[Socket] New comment received:', data.comment);
      queryClient.invalidateQueries({ queryKey: ['task', data.comment.taskId] });

      if (data.comment.userId !== user.id) {
        dispatch(
          addToast({
            type: 'success',
            title: 'New Comment',
            message: `${data.comment.user.name} commented on an active task.`,
          })
        );
      }
    });

    // Real-Time System Notifications
    socket.on('notification:new', (data: { notification: Notification }) => {
      console.log('[Socket] New notification received:', data.notification);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });

      dispatch(
        addToast({
          type: 'info',
          title: data.notification.title,
          message: data.notification.message,
        })
      );
    });

    socket.on('connect_error', (err) => {
      console.error('[Socket] Connection error:', err.message);
    });

    socket.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected:', reason);
    });

    // Cleanup listeners and connection on unmount
    return () => {
      if (socket) {
        socket.off('connect');
        socket.off('connected');
        socket.off('task:created');
        socket.off('task:updated');
        socket.off('task:deleted');
        socket.off('comment:new');
        socket.off('notification:new');
        socket.off('connect_error');
        socket.off('disconnect');
        socket.disconnect();
        socket = null;
      }
    };
  }, [token, user, queryClient, dispatch]);

  return socket;
}
export { socket };
