import { useQuery } from '@tanstack/react-query';
import { tasksApi } from '../api/client.js';
import { useSelector } from 'react-redux';
import { RootState } from '../store/index.js';
import { motion } from 'framer-motion';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  FolderOpen,
  Calendar,
  Zap
} from 'lucide-react';

export function DashboardPage() {
  const themeMode = useSelector((state: RootState) => state.theme.mode);

  // Fetch all tasks
  const { data: tasksData, isLoading, error } = useQuery({
    queryKey: ['tasks', {}],
    queryFn: () => tasksApi.list({}),
  });

  const tasks = tasksData?.tasks || [];

  // Aggregates
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length;
  const pendingTasks = tasks.filter((t) => t.status !== 'COMPLETED').length;
  const overdueTasks = tasks.filter((t) => {
    if (!t.dueDate || t.status === 'COMPLETED') return false;
    return new Date(t.dueDate) < new Date();
  }).length;

  // Pie chart data (Status)
  const statusCounts = tasks.reduce(
    (acc, t) => {
      acc[t.status] = (acc[t.status] || 0) + 1;
      return acc;
    },
    { TODO: 0, IN_PROGRESS: 0, REVIEW: 0, COMPLETED: 0 } as Record<string, number>
  );

  const statusData = [
    { name: 'To Do', value: statusCounts.TODO, color: '#64748b' },
    { name: 'In Progress', value: statusCounts.IN_PROGRESS, color: '#f59e0b' },
    { name: 'Review', value: statusCounts.REVIEW, color: '#3b82f6' },
    { name: 'Completed', value: statusCounts.COMPLETED, color: '#10b981' },
  ].filter((d) => d.value > 0);

  // Bar chart data (Priority)
  const priorityCounts = tasks.reduce(
    (acc, t) => {
      acc[t.priority] = (acc[t.priority] || 0) + 1;
      return acc;
    },
    { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 } as Record<string, number>
  );

  const priorityData = [
    { name: 'Low', count: priorityCounts.LOW, fill: '#3b82f6' },
    { name: 'Medium', count: priorityCounts.MEDIUM, fill: '#10b981' },
    { name: 'High', count: priorityCounts.HIGH, fill: '#f59e0b' },
    { name: 'Critical', count: priorityCounts.CRITICAL, fill: '#ef4444' },
  ];

  const statCards = [
    {
      title: 'Total Tasks',
      value: totalTasks,
      icon: FolderOpen,
      color: 'text-indigo-500 bg-indigo-500/10',
    },
    {
      title: 'Completed Tasks',
      value: completedTasks,
      icon: CheckCircle2,
      color: 'text-emerald-500 bg-emerald-500/10',
    },
    {
      title: 'Pending Tasks',
      value: pendingTasks,
      icon: Clock,
      color: 'text-amber-500 bg-amber-500/10',
    },
    {
      title: 'Overdue Tasks',
      value: overdueTasks,
      icon: AlertTriangle,
      color: 'text-red-500 bg-red-500/10',
    },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[...Array(4)].map((_, i) => (
            <div key={i} className={`h-28 rounded-2xl animate-pulse ${themeMode === 'dark' ? 'bg-[#1e293b]' : 'bg-white'}`} />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className={`h-80 rounded-2xl animate-pulse ${themeMode === 'dark' ? 'bg-[#1e293b]' : 'bg-white'}`} />
          <div className={`h-80 rounded-2xl animate-pulse ${themeMode === 'dark' ? 'bg-[#1e293b]' : 'bg-white'}`} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center text-red-500">
        <p>Failed to load dashboard statistics. Please refresh the page.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={`p-6 rounded-2xl border flex items-center justify-between ${
                themeMode === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{card.title}</p>
                <h3 className="text-3xl font-extrabold mt-1.5">{card.value}</h3>
              </div>
              <div className={`p-3.5 rounded-xl ${card.color}`}>
                <Icon className="h-6 w-6" />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Visual Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className={`p-6 rounded-2xl border ${
            themeMode === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2 mb-6">
            <Zap className="h-5 w-5 text-indigo-500" />
            <h4 className="font-bold text-sm">Status Distribution</h4>
          </div>

          <div className="h-64">
            {statusData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No tasks available to chart
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: themeMode === 'dark' ? '#1e293b' : '#ffffff',
                      borderColor: themeMode === 'dark' ? '#334155' : '#e2e8f0',
                      color: themeMode === 'dark' ? '#f8fafc' : '#0f172a',
                      borderRadius: '12px',
                    }}
                  />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </motion.div>

        {/* Priority Counts */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className={`p-6 rounded-2xl border ${
            themeMode === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2 mb-6">
            <Calendar className="h-5 w-5 text-sky-500" />
            <h4 className="font-bold text-sm">Tasks by Priority</h4>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData}>
                <XAxis
                  dataKey="name"
                  stroke={themeMode === 'dark' ? '#64748b' : '#94a3b8'}
                  fontSize={11}
                  tickLine={false}
                />
                <YAxis
                  stroke={themeMode === 'dark' ? '#64748b' : '#94a3b8'}
                  fontSize={11}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{
                    backgroundColor: themeMode === 'dark' ? '#1e293b' : '#ffffff',
                    borderColor: themeMode === 'dark' ? '#334155' : '#e2e8f0',
                    color: themeMode === 'dark' ? '#f8fafc' : '#0f172a',
                    borderRadius: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {priorityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Productivity insights placeholder */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className={`p-6 rounded-2xl border ${
          themeMode === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'
        }`}
      >
        <h4 className="font-bold text-sm mb-4">Workspace Insights</h4>
        <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/10">
          <div className="h-10 w-10 shrink-0 rounded-full bg-indigo-500/15 flex items-center justify-center text-indigo-500 font-bold">
            💡
          </div>
          <p className="text-xs text-slate-400 leading-relaxed text-center sm:text-left">
            {completedTasks > 0
              ? `Great job! You have completed ${completedTasks} task${completedTasks > 1 ? 's' : ''} out of ${totalTasks} total tasks. Keeping priorities well-balanced and checking off tasks ahead of schedule boosts total organization productivity.`
              : `Create new tasks on the Board and assign them to developers to start tracking team productivity. Make sure to specify due dates to prevent overdue alerts.`}
          </p>
        </div>
      </motion.div>
    </div>
  );
}
