import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { config } from './config/index.js';
import { authenticateSocket, AuthenticatedSocket } from './middleware/auth.js';
import authRoutes from './routes/auth.routes.js';
import taskRoutes from './routes/tasks.routes.js';
import notificationRoutes from './routes/notifications.routes.js';
import userRoutes from './routes/users.routes.js';

const app = express();
const httpServer = createServer(app);

// Initialize Socket.io
const io = new Server(httpServer, {
  cors: {
    origin: config.cors.origin,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.set('io', io);

// Security Middleware
app.use(helmet());
app.use(
  cors({
    origin: config.cors.origin,
    credentials: true,
  }),
);

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

// Request Parsing & Logging
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan(config.env === 'development' ? 'dev' : 'combined'));

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    env: config.env,
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/users', userRoutes);

// Socket.io connection logic
io.use(authenticateSocket);
io.on('connection', (socket: AuthenticatedSocket) => {
  const userId = socket.user?.id;
  if (userId) {
    socket.join(`user:${userId}`);
    socket.emit('connected', { userId });
    console.log(`User ${userId} connected via WebSockets`);

    socket.on('disconnect', () => {
      console.log(`User ${userId} disconnected`);
    });
  }
});

// Global Error Handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({
    error: config.env === 'production' ? 'Internal server error' : err.message,
  });
});

// Start Server
httpServer.listen(config.port, () => {
  console.log(`[server] TaskFlow API running on http://localhost:${config.port} in ${config.env} mode`);
});
