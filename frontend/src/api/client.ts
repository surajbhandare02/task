import api from '../services/api.js';
import type { Task, TaskFilters, TaskInput, User, Comment, Attachment, Notification } from '../types/index.js';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

// Convert Axios errors to ApiError format
async function wrapRequest<T>(reqPromise: Promise<any>): Promise<T> {
  try {
    const res = await reqPromise;
    return res.data as T;
  } catch (err: any) {
    if (err.response) {
      throw new ApiError(err.response.data.error || 'Request failed', err.response.status);
    }
    throw new ApiError(err.message || 'Network error', 500);
  }
}

export const authApi = {
  register: (email: string, password: string, name: string) =>
    wrapRequest<{ user: User; token: string }>(
      api.post('/auth/register', { email, password, name })
    ),

  login: (email: string, password: string) =>
    wrapRequest<{ user: User; token: string }>(
      api.post('/auth/login', { email, password })
    ),

  me: () => wrapRequest<{ user: User }>(api.get('/auth/me')),
  
  logout: () => wrapRequest<void>(api.post('/auth/logout')),
};

export const tasksApi = {
  list: (filters: TaskFilters = {}) => {
    const params: any = {};
    if (filters.status) params.status = filters.status;
    if (filters.priority) params.priority = filters.priority;
    if (filters.assigneeId) params.assigneeId = filters.assigneeId;
    if (filters.search) params.search = filters.search;
    return wrapRequest<{ tasks: Task[] }>(api.get('/tasks', { params }));
  },

  get: (id: string) => wrapRequest<{ task: Task }>(api.get(`/tasks/${id}`)),

  create: (input: TaskInput) =>
    wrapRequest<{ task: Task }>(api.post('/tasks', input)),

  update: (id: string, input: Partial<TaskInput>) =>
    wrapRequest<{ task: Task }>(api.put(`/tasks/${id}`, input)),

  delete: (id: string) =>
    wrapRequest<void>(api.delete(`/tasks/${id}`)),

  addComment: (id: string, content: string) =>
    wrapRequest<{ comment: Comment }>(api.post(`/tasks/${id}/comments`, { content })),

  addAttachment: (id: string, file: { fileName: string; fileUrl: string; fileType: string; fileSize: number }) =>
    wrapRequest<{ attachment: Attachment }>(api.post(`/tasks/${id}/attachments`, file)),
};

export const notificationsApi = {
  list: () => wrapRequest<{ notifications: Notification[] }>(api.get('/notifications')),
  markRead: (id: string) => wrapRequest<{ notification: Notification }>(api.put(`/notifications/${id}/read`)),
  markAllRead: () => wrapRequest<{ message: string }>(api.put('/notifications/read-all')),
};

export const usersApi = {
  list: () => wrapRequest<{ users: User[] }>(api.get('/users')),
};
