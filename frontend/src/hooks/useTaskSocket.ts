import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import type { Task } from '../types';

interface TaskSocketHandlers {
  onCreated?: (task: Task) => void;
  onUpdated?: (task: Task) => void;
  onDeleted?: (id: number) => void;
}

export function useTaskSocket(handlers: TaskSocketHandlers) {
  const { token } = useAuth();
  const socketRef = useRef<Socket | null>(null);
  const handlersRef = useRef(handlers);

  handlersRef.current = handlers;

  useEffect(() => {
    if (!token) return;

    const socket = io('/', {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('task:created', ({ task }: { task: Task }) => {
      handlersRef.current.onCreated?.(task);
    });

    socket.on('task:updated', ({ task }: { task: Task }) => {
      handlersRef.current.onUpdated?.(task);
    });

    socket.on('task:deleted', ({ id }: { id: number }) => {
      handlersRef.current.onDeleted?.(id);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token]);
}
