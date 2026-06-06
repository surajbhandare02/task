import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useLocation } from 'react-router-dom';
import { useWebSockets } from '../hooks/useWebSockets.js';
import { useAuth } from '../context/AuthContext.js';
import { RootState } from '../store/index.js';
import { toggleTheme } from '../store/themeSlice.js';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationsApi } from '../api/client.js';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  CheckSquare,
  Bell,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  Check,
  ListTodo
} from 'lucide-react';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  // Activate WebSocket listener connections
  useWebSockets();

  const themeMode = useSelector((state: RootState) => state.theme.mode);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Fetch Notifications
  const { data: notificationsData } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsApi.list(),
    enabled: !!user,
    refetchInterval: 10000, // Poll notifications every 10s as a websocket fallback
  });

  const notifications = notificationsData?.notifications || [];
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // Mutations
  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const menuItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Tasks Board', path: '/tasks', icon: CheckSquare },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className={`min-h-screen flex ${themeMode === 'dark' ? 'bg-[#0f172a] text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {/* Sidebar - Desktop */}
      <aside className={`hidden md:flex flex-col w-64 border-r ${themeMode === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="h-16 flex items-center px-6 gap-2 border-b border-inherit">
          <ListTodo className="h-6 w-6 text-indigo-500" />
          <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-indigo-500 to-sky-500 bg-clip-text text-transparent">
            TaskFlow
          </span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <button
                key={item.name}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
                    : themeMode === 'dark'
                    ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.name}
              </button>
            );
          })}
        </nav>

        {/* User Card */}
        <div className="p-4 border-t border-inherit">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-indigo-500 to-sky-500 flex items-center justify-center text-white font-bold text-sm shadow">
              {user?.name.charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="font-semibold text-sm truncate">{user?.name}</p>
              <span className={`inline-block px-2 py-0.5 mt-0.5 rounded text-[10px] font-semibold tracking-wider uppercase ${
                user?.role === 'ADMIN'
                  ? 'bg-red-500/15 text-red-500 border border-red-500/20'
                  : user?.role === 'MANAGER'
                  ? 'bg-amber-500/15 text-amber-500 border border-amber-500/20'
                  : 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/20'
              }`}>
                {user?.role}
              </span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-xl text-red-500 hover:bg-red-500/10 transition-colors duration-150"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Sidebar - Mobile Drawer */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-black md:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 20 }}
              className={`fixed top-0 bottom-0 left-0 w-64 z-50 flex flex-col md:hidden border-r ${
                themeMode === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <div className="h-16 flex items-center justify-between px-6 border-b border-inherit">
                <div className="flex items-center gap-2">
                  <ListTodo className="h-6 w-6 text-indigo-500" />
                  <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-indigo-500 to-sky-500 bg-clip-text text-transparent">
                    TaskFlow
                  </span>
                </div>
                <button onClick={() => setIsSidebarOpen(false)} className="p-1 rounded-lg hover:bg-slate-500/10">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="flex-1 px-4 py-6 space-y-1">
                {menuItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.name}
                      onClick={() => {
                        navigate(item.path);
                        setIsSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
                          : themeMode === 'dark'
                          ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      {item.name}
                    </button>
                  );
                })}
              </nav>

              <div className="p-4 border-t border-inherit">
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-indigo-500 to-sky-500 flex items-center justify-center text-white font-bold text-sm shadow">
                    {user?.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-sm truncate">{user?.name}</p>
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-500 uppercase">
                      {user?.role}
                    </span>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-xl text-red-500 hover:bg-red-500/10 transition-colors duration-150"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Pane */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className={`h-16 flex items-center justify-between px-6 border-b shrink-0 ${
          themeMode === 'dark' ? 'bg-[#1e293b] border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 -ml-2 rounded-lg hover:bg-slate-500/10 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h2 className="text-lg font-bold truncate md:text-xl">
              {location.pathname === '/' ? 'Dashboard' : 'Tasks Board'}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            {/* Theme Toggle */}
            <button
              onClick={() => dispatch(toggleTheme())}
              className={`p-2 rounded-xl border transition-colors ${
                themeMode === 'dark'
                  ? 'border-slate-800 hover:bg-slate-800 text-yellow-500'
                  : 'border-slate-200 hover:bg-slate-100 text-indigo-600'
              }`}
            >
              {themeMode === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            {/* Notification Center */}
            <div className="relative">
              <button
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className={`relative p-2 rounded-xl border transition-colors ${
                  themeMode === 'dark'
                    ? 'border-slate-800 hover:bg-slate-800'
                    : 'border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 min-w-[20px] px-1 bg-indigo-600 text-white rounded-full flex items-center justify-center text-[10px] font-bold ring-2 ring-inherit animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown */}
              <AnimatePresence>
                {isNotificationsOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setIsNotificationsOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className={`absolute right-0 mt-2 w-80 rounded-2xl border shadow-xl z-20 overflow-hidden ${
                        themeMode === 'dark' ? 'bg-[#1e293b] border-slate-800 shadow-black/50' : 'bg-white border-slate-200 shadow-slate-200/50'
                      }`}
                    >
                      <div className="p-4 border-b border-inherit flex items-center justify-between">
                        <span className="font-semibold text-sm">Notifications</span>
                        {unreadCount > 0 && (
                          <button
                            onClick={() => markAllReadMutation.mutate()}
                            className="text-xs text-indigo-500 hover:underline font-medium"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-inherit">
                        {notifications.length === 0 ? (
                          <div className="p-8 text-center text-xs text-slate-500">
                            No notifications yet
                          </div>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n.id}
                              className={`p-4 transition-colors flex items-start gap-3 ${
                                !n.isRead
                                  ? themeMode === 'dark'
                                    ? 'bg-slate-800/40'
                                    : 'bg-indigo-50/30'
                                  : ''
                              }`}
                            >
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold">{n.title}</p>
                                <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">{n.message}</p>
                                <span className="text-[9px] text-slate-500 mt-1 block">
                                  {new Date(n.createdAt).toLocaleTimeString()}
                                </span>
                              </div>
                              {!n.isRead && (
                                <button
                                  onClick={() => markReadMutation.mutate(n.id)}
                                  className="p-1 rounded-full bg-indigo-600/10 text-indigo-500 hover:bg-indigo-600 hover:text-white transition-colors"
                                >
                                  <Check className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Avatar Desktop */}
            <div className="h-9 w-9 rounded-full bg-indigo-600 flex items-center justify-center text-white font-semibold text-sm hidden md:flex">
              {user?.name.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Workspace content wrapper */}
        <main className="flex-1 overflow-y-auto focus:outline-none">
          <div className="py-6 px-6 max-w-7xl mx-0">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
