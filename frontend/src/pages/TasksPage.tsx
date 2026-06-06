import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tasksApi, usersApi } from '../api/client.js';
import { useSelector } from 'react-redux';
import { RootState } from '../store/index.js';
import { useAuth } from '../context/AuthContext.js';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Search,
  Filter,
  Calendar,
  MessageSquare,
  Paperclip,
  Activity,
  Trash2,
  X,
  FileText,
  User as UserIcon
} from 'lucide-react';
import { TaskStatus, TaskPriority } from '../types/index.js';

export function TasksPage() {
  const { user } = useAuth();
  const themeMode = useSelector((state: RootState) => state.theme.mode);
  const queryClient = useQueryClient();

  // Toolbar state
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | ''>('');
  const [assigneeFilter, setAssigneeFilter] = useState('');

  // Selected Task Detail Modal state
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  
  // Create Task Modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newStatus, setNewStatus] = useState<TaskStatus>('TODO');
  const [newPriority, setNewPriority] = useState<TaskPriority>('MEDIUM');
  const [newDueDate, setNewDueDate] = useState('');
  const [newAssigneeId, setNewAssigneeId] = useState('');
  const [createError, setCreateError] = useState('');

  // Task Details Editing state
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('MEDIUM');
  const [editDueDate, setEditDueDate] = useState('');
  const [editAssigneeId, setEditAssigneeId] = useState('');

  // Comment & Attachment state
  const [commentContent, setCommentContent] = useState('');
  const [mockFileName, setMockFileName] = useState('');
  const [mockFileUrl, setMockFileUrl] = useState('');

  // Fetch all tasks with active search/filters
  const { data: tasksData, isLoading: isTasksLoading } = useQuery({
    queryKey: ['tasks', { status: '', priority: priorityFilter, assigneeId: assigneeFilter, search }],
    queryFn: () => tasksApi.list({
      priority: priorityFilter || undefined,
      assigneeId: assigneeFilter || undefined,
      search: search || undefined,
    }),
  });

  const tasks = tasksData?.tasks || [];

  // Fetch task detail (if selected)
  const { data: taskDetailData } = useQuery({
    queryKey: ['task', selectedTaskId],
    queryFn: () => tasksApi.get(selectedTaskId!),
    enabled: !!selectedTaskId,
  });

  const selectedTask = taskDetailData?.task;

  // Fetch all team users
  const { data: usersData } = useQuery({
    queryKey: ['users'],
    queryFn: () => usersApi.list(),
    enabled: !!user && user.role !== 'EMPLOYEE', // Employees don't necessarily assign tasks
  });

  const users = usersData?.users || [];

  // Mutations
  const createTaskMutation = useMutation({
    mutationFn: (input: any) => tasksApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setIsCreateOpen(false);
      resetCreateForm();
    },
    onError: (err: any) => setCreateError(err.message || 'Failed to create task'),
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: any }) => tasksApi.update(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task', selectedTaskId] });
      setIsEditing(false);
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id: string) => tasksApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setSelectedTaskId(null);
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: ({ id, content }: { id: string; content: string }) => tasksApi.addComment(id, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', selectedTaskId] });
      setCommentContent('');
    },
  });

  const addAttachmentMutation = useMutation({
    mutationFn: ({ id, file }: { id: string; file: any }) => tasksApi.addAttachment(id, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', selectedTaskId] });
      setMockFileName('');
      setMockFileUrl('');
    },
  });

  // Helpers
  const resetCreateForm = () => {
    setNewTitle('');
    setNewDesc('');
    setNewStatus('TODO');
    setNewPriority('MEDIUM');
    setNewDueDate('');
    setNewAssigneeId('');
    setCreateError('');
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    createTaskMutation.mutate({
      title: newTitle,
      description: newDesc || undefined,
      status: newStatus,
      priority: newPriority,
      dueDate: newDueDate ? new Date(newDueDate).toISOString() : null,
      assigneeId: newAssigneeId || null,
    });
  };

  const handleSaveEdits = () => {
    if (!selectedTask) return;
    updateTaskMutation.mutate({
      id: selectedTask.id,
      input: {
        title: editTitle,
        description: editDesc,
        priority: editPriority,
        dueDate: editDueDate ? new Date(editDueDate).toISOString() : null,
        assigneeId: editAssigneeId || null,
      },
    });
  };

  const handleStatusChange = (taskId: string, status: TaskStatus) => {
    updateTaskMutation.mutate({ id: taskId, input: { status } });
  };

  const startEditing = () => {
    if (!selectedTask) return;
    setEditTitle(selectedTask.title);
    setEditDesc(selectedTask.description || '');
    setEditPriority(selectedTask.priority);
    setEditDueDate(selectedTask.dueDate ? selectedTask.dueDate.substring(0, 16) : '');
    setEditAssigneeId(selectedTask.assigneeId || '');
    setIsEditing(true);
  };

  // Organize Tasks by Column Status
  const columns: { title: string; status: TaskStatus; color: string }[] = [
    { title: 'To Do', status: 'TODO', color: 'border-t-slate-500' },
    { title: 'In Progress', status: 'IN_PROGRESS', color: 'border-t-amber-500' },
    { title: 'Review', status: 'REVIEW', color: 'border-t-blue-500' },
    { title: 'Completed', status: 'COMPLETED', color: 'border-t-emerald-500' },
  ];

  const getPriorityColor = (p: TaskPriority) => {
    switch (p) {
      case 'CRITICAL': return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'HIGH': return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'MEDIUM': return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      default: return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Filters Toolbar */}
      <div className={`p-4 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
        themeMode === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'
      }`}>
        <div className="flex flex-1 flex-col sm:flex-row items-center gap-3">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm bg-transparent border rounded-xl outline-none transition-all focus:border-indigo-500 border-inherit"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="h-4.5 w-4.5 text-slate-500 hidden sm:inline" />
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | '')}
              className="w-full sm:w-36 py-2 px-3 text-xs bg-transparent border rounded-xl outline-none border-inherit focus:border-indigo-500"
            >
              <option value="">All Priorities</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
            {user?.role !== 'EMPLOYEE' && (
              <select
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                className="w-full sm:w-44 py-2 px-3 text-xs bg-transparent border rounded-xl outline-none border-inherit focus:border-indigo-500"
              >
                <option value="">All Assignees</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            )}
          </div>
        </div>

        {user?.role !== 'EMPLOYEE' && (
          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm transition-all duration-150 shadow shadow-indigo-600/20 active:scale-95"
          >
            <Plus className="h-4 w-4" />
            New Task
          </button>
        )}
      </div>

      {/* Kanban Board Grid */}
      {isTasksLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className={`h-96 rounded-2xl animate-pulse ${themeMode === 'dark' ? 'bg-[#1e293b]' : 'bg-white'}`} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-start">
          {columns.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.status);
            return (
              <div
                key={col.status}
                className={`rounded-2xl border border-slate-200/60 dark:border-slate-800/60 p-4 border-t-4 ${col.color} ${
                  themeMode === 'dark' ? 'bg-[#1e293b]/30' : 'bg-slate-100/50'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <h5 className="font-bold text-sm text-slate-400">{col.title}</h5>
                  <span className="px-2 py-0.5 text-xs font-semibold rounded bg-slate-500/10 text-slate-500">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-3 min-h-[400px]">
                  {colTasks.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-500 border border-dashed border-slate-700/20 dark:border-slate-800 rounded-xl">
                      Empty column
                    </div>
                  ) : (
                    colTasks.map((task) => (
                      <motion.div
                        key={task.id}
                        layoutId={task.id}
                        onClick={() => setSelectedTaskId(task.id)}
                        className={`p-4 rounded-xl border border-slate-200 dark:border-slate-800/80 cursor-pointer transition-all duration-150 hover:shadow-lg ${
                          themeMode === 'dark' ? 'bg-[#1e293b] hover:border-slate-700' : 'bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <h6 className="font-semibold text-sm line-clamp-2 leading-relaxed">{task.title}</h6>
                        </div>

                        <p className="text-xs text-slate-400 line-clamp-2 mb-4 leading-relaxed">
                          {task.description || 'No description provided.'}
                        </p>

                        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 pt-3 mt-3">
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${getPriorityColor(task.priority)}`}>
                              {task.priority}
                            </span>
                            {task.dueDate && (
                              <div className={`flex items-center gap-1 text-[10px] ${
                                new Date(task.dueDate) < new Date() && task.status !== 'COMPLETED' ? 'text-red-500 font-bold' : 'text-slate-400'
                              }`}>
                                <Calendar className="h-3 w-3" />
                                {new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                              </div>
                            )}
                          </div>

                          {/* Assignee Avatar */}
                          {task.assignee ? (
                            <div
                              title={`Assigned to ${task.assignee.name}`}
                              className="h-6 w-6 rounded-full bg-gradient-to-tr from-indigo-500 to-sky-500 flex items-center justify-center text-[10px] text-white font-bold"
                            >
                              {task.assignee.name.charAt(0).toUpperCase()}
                            </div>
                          ) : (
                            <div title="Unassigned" className="h-6 w-6 rounded-full border border-dashed border-slate-500/30 flex items-center justify-center text-slate-500">
                              <UserIcon className="h-3.5 w-3.5" />
                            </div>
                          )}
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Task Details View Modal */}
      <AnimatePresence>
        {selectedTaskId && selectedTask && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-4xl max-h-[85vh] overflow-y-auto rounded-3xl border shadow-2xl flex flex-col ${
                themeMode === 'dark' ? 'bg-[#1e293b] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              {/* Header */}
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-start">
                <div className="space-y-1.5 flex-1 pr-6">
                  {isEditing ? (
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full text-xl font-bold bg-transparent border-b outline-none border-indigo-500 pb-1"
                    />
                  ) : (
                    <h3 className="text-xl font-bold leading-snug">{selectedTask.title}</h3>
                  )}
                  <p className="text-xs text-slate-400">Created by {selectedTask.creator.name}</p>
                </div>

                <div className="flex items-center gap-2">
                  {user?.role !== 'EMPLOYEE' && (
                    <button
                      onClick={() => {
                        if (window.confirm('Delete this task?')) {
                          deleteTaskMutation.mutate(selectedTask.id);
                        }
                      }}
                      className="p-2 text-red-500 hover:bg-red-500/10 rounded-xl transition-colors"
                      title="Delete Task"
                    >
                      <Trash2 className="h-4.5 w-4.5" />
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setSelectedTaskId(null);
                      setIsEditing(false);
                    }}
                    className="p-2 hover:bg-slate-500/15 rounded-xl transition-colors"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Details Column */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Description */}
                  <div className="space-y-2">
                    <h5 className="font-bold text-xs text-slate-400 uppercase tracking-wider">Description</h5>
                    {isEditing ? (
                      <textarea
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        rows={4}
                        className="w-full p-3 text-sm bg-transparent border rounded-xl outline-none border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                      />
                    ) : (
                      <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {selectedTask.description || 'No description provided.'}
                      </p>
                    )}
                  </div>

                  {/* Comment Thread */}
                  <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <h5 className="font-bold text-xs text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-indigo-500" />
                      Comments
                    </h5>

                    {/* Add Comment */}
                    <div className="flex gap-3 items-start">
                      <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white shrink-0 mt-1">
                        {user?.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 flex flex-col gap-2">
                        <textarea
                          placeholder="Write a comment..."
                          value={commentContent}
                          onChange={(e) => setCommentContent(e.target.value)}
                          rows={2}
                          className="w-full p-3 text-sm bg-transparent border rounded-xl outline-none focus:border-indigo-500 border-inherit"
                        />
                        <div className="flex justify-end">
                          <button
                            onClick={() => addCommentMutation.mutate({ id: selectedTask.id, content: commentContent })}
                            disabled={!commentContent.trim()}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition-all"
                          >
                            Comment
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Comments List */}
                    <div className="space-y-3 divide-y divide-slate-100 dark:divide-slate-800/80">
                      {selectedTask.comments?.map((comment) => (
                        <div key={comment.id} className="pt-3 flex gap-3 items-start">
                          <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-indigo-500 to-sky-500 flex items-center justify-center text-[10px] font-bold text-white shrink-0">
                            {comment.user.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold">{comment.user.name}</span>
                              <span className="text-[9px] text-slate-500">{comment.user.role}</span>
                              <span className="text-[9px] text-slate-500">
                                {new Date(comment.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-xs text-slate-300 mt-1 leading-relaxed">{comment.content}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Sidebar Panel */}
                <div className="space-y-6 lg:border-l lg:border-slate-800 lg:pl-8">
                  {/* Status Dropdown */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Status</label>
                    <select
                      value={selectedTask.status}
                      onChange={(e) => handleStatusChange(selectedTask.id, e.target.value as TaskStatus)}
                      className="w-full py-2.5 px-3.5 text-sm bg-transparent border rounded-xl outline-none border-inherit focus:border-indigo-500"
                    >
                      <option value="TODO">To Do</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="REVIEW">Review</option>
                      <option value="COMPLETED">Completed</option>
                    </select>
                  </div>

                  {/* Priority */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Priority</label>
                    {isEditing ? (
                      <select
                        value={editPriority}
                        onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
                        className="w-full py-2.5 px-3.5 text-sm bg-transparent border rounded-xl outline-none border-inherit focus:border-indigo-500"
                      >
                        <option value="LOW">Low</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HIGH">High</option>
                        <option value="CRITICAL">Critical</option>
                      </select>
                    ) : (
                      <div className="pt-1">
                        <span className={`inline-block px-3 py-1 text-xs font-bold uppercase rounded border ${getPriorityColor(selectedTask.priority)}`}>
                          {selectedTask.priority}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Due Date */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Due Date</label>
                    {isEditing ? (
                      <input
                        type="datetime-local"
                        value={editDueDate}
                        onChange={(e) => setEditDueDate(e.target.value)}
                        className="w-full py-2.5 px-3.5 text-sm bg-transparent border rounded-xl outline-none border-inherit focus:border-indigo-500"
                      />
                    ) : (
                      <div className="flex items-center gap-2 text-xs pt-1">
                        <Calendar className="h-4 w-4 text-indigo-500" />
                        <span>
                          {selectedTask.dueDate
                            ? new Date(selectedTask.dueDate).toLocaleString()
                            : 'No due date set'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Assignee */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Assignee</label>
                    {isEditing && user?.role !== 'EMPLOYEE' ? (
                      <select
                        value={editAssigneeId}
                        onChange={(e) => setEditAssigneeId(e.target.value)}
                        className="w-full py-2.5 px-3.5 text-sm bg-transparent border rounded-xl outline-none border-inherit focus:border-indigo-500"
                      >
                        <option value="">Unassigned</option>
                        {users.map((u) => (
                          <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                        ))}
                      </select>
                    ) : (
                      <div className="flex items-center gap-3 pt-1">
                        {selectedTask.assignee ? (
                          <>
                            <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-indigo-500 to-sky-500 flex items-center justify-center text-xs text-white font-bold shadow">
                              {selectedTask.assignee.name.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-xs font-semibold">{selectedTask.assignee.name}</span>
                          </>
                        ) : (
                          <span className="text-xs text-slate-500">Unassigned</span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Attachments Section */}
                  <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
                    <h5 className="font-bold text-xs text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <Paperclip className="h-4 w-4 text-indigo-500" />
                      Attachments
                    </h5>
                    
                    {/* Add Mock Attachment */}
                    <div className="space-y-2">
                      <input
                        type="text"
                        placeholder="File Name (e.g. spec.pdf)"
                        value={mockFileName}
                        onChange={(e) => setMockFileName(e.target.value)}
                        className="w-full p-2 text-xs bg-transparent border rounded-lg outline-none border-inherit focus:border-indigo-500"
                      />
                      <input
                        type="text"
                        placeholder="Mock File URL"
                        value={mockFileUrl}
                        onChange={(e) => setMockFileUrl(e.target.value)}
                        className="w-full p-2 text-xs bg-transparent border rounded-lg outline-none border-inherit focus:border-indigo-500"
                      />
                      <button
                        onClick={() => {
                          if (mockFileName.trim() && mockFileUrl.trim()) {
                            addAttachmentMutation.mutate({
                              id: selectedTask.id,
                              file: {
                                fileName: mockFileName,
                                fileUrl: mockFileUrl,
                                fileType: mockFileName.split('.').pop() || 'unknown',
                                fileSize: 1024 * 125, // 125kb
                              },
                            });
                          }
                        }}
                        disabled={!mockFileName.trim() || !mockFileUrl.trim()}
                        className="w-full py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-bold rounded-lg transition-colors border border-slate-700"
                      >
                        Link File
                      </button>
                    </div>

                    {/* List Attachments */}
                    <div className="space-y-2">
                      {selectedTask.attachments?.map((attachment) => (
                        <a
                          key={attachment.id}
                          href={attachment.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-800 hover:bg-slate-800/50 transition-colors"
                        >
                          <FileText className="h-5 w-5 text-indigo-500 shrink-0" />
                          <div className="overflow-hidden">
                            <p className="text-xs font-semibold truncate">{attachment.fileName}</p>
                            <span className="text-[9px] text-slate-500">
                              {(attachment.fileSize / 1024).toFixed(0)} KB • {attachment.fileType}
                            </span>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>

                  {/* Activity Log Audit Timeline */}
                  <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
                    <h5 className="font-bold text-xs text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <Activity className="h-4 w-4 text-indigo-500" />
                      Activity Timeline
                    </h5>

                    <div className="space-y-4 max-h-48 overflow-y-auto pr-1">
                      {selectedTask.activityLogs?.map((log) => (
                        <div key={log.id} className="flex gap-2.5 items-start text-[11px] leading-relaxed">
                          <div className="h-2 w-2 rounded-full bg-slate-500 shrink-0 mt-1.5" />
                          <div>
                            <span className="font-bold text-slate-300">{log.user.name}</span>{' '}
                            <span className="text-slate-400">{log.details || log.action}</span>
                            <span className="block text-[9px] text-slate-500 mt-0.5">
                              {new Date(log.createdAt).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Save/Edit Buttons */}
                  {user?.role !== 'EMPLOYEE' && (
                    <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
                      {isEditing ? (
                        <div className="flex gap-2">
                          <button
                            onClick={handleSaveEdits}
                            className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs transition-colors"
                          >
                            Save Changes
                          </button>
                          <button
                            onClick={() => setIsEditing(false)}
                            className="px-4 py-2 border hover:bg-slate-500/10 rounded-xl text-xs transition-colors border-inherit"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={startEditing}
                          className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-xs transition-colors border border-slate-700"
                        >
                          Edit Task Details
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Task Modal */}
      <AnimatePresence>
        {isCreateOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-lg rounded-3xl border shadow-2xl p-6 ${
                themeMode === 'dark' ? 'bg-[#1e293b] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold">Create New Task</h3>
                <button
                  onClick={() => setIsCreateOpen(false)}
                  className="p-1 rounded-lg hover:bg-slate-500/15"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleCreateTask} className="space-y-4">
                {createError && (
                  <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-xs">
                    {createError}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Title</label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Task title"
                    className="w-full p-2.5 text-sm bg-transparent border rounded-xl outline-none focus:border-indigo-500 border-inherit"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Description</label>
                  <textarea
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Describe the task..."
                    rows={3}
                    className="w-full p-2.5 text-sm bg-transparent border rounded-xl outline-none focus:border-indigo-500 border-inherit"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Status</label>
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value as TaskStatus)}
                      className="w-full p-2.5 text-sm bg-transparent border rounded-xl outline-none border-inherit focus:border-indigo-500"
                    >
                      <option value="TODO">To Do</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="REVIEW">Review</option>
                      <option value="COMPLETED">Completed</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Priority</label>
                    <select
                      value={newPriority}
                      onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                      className="w-full p-2.5 text-sm bg-transparent border rounded-xl outline-none border-inherit focus:border-indigo-500"
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                      <option value="CRITICAL">Critical</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Due Date</label>
                    <input
                      type="datetime-local"
                      value={newDueDate}
                      onChange={(e) => setNewDueDate(e.target.value)}
                      className="w-full p-2.5 text-sm bg-transparent border rounded-xl outline-none border-inherit focus:border-indigo-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Assignee</label>
                    <select
                      value={newAssigneeId}
                      onChange={(e) => setNewAssigneeId(e.target.value)}
                      className="w-full p-2.5 text-sm bg-transparent border rounded-xl outline-none border-inherit focus:border-indigo-500"
                    >
                      <option value="">Unassigned</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm transition-all shadow shadow-indigo-600/20 active:scale-[0.98] mt-6"
                >
                  Create Task
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
