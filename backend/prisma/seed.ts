import { PrismaClient } from '@prisma/client';

enum Role {
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  EMPLOYEE = 'EMPLOYEE',
}

enum TaskStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  REVIEW = 'REVIEW',
  COMPLETED = 'COMPLETED',
}

enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Clean the database in reverse order of dependencies
  await prisma.activityLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.task.deleteMany();
  await prisma.user.deleteMany();

  console.log('🧹 Cleaned existing database records.');

  // Create Users with hashed passwords
  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const managerPasswordHash = await bcrypt.hash('manager123', 10);
  const employeePasswordHash = await bcrypt.hash('employee123', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@taskflow.com',
      name: 'Alice Admin',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
  });

  const manager = await prisma.user.create({
    data: {
      email: 'manager@taskflow.com',
      name: 'Bob Manager',
      passwordHash: managerPasswordHash,
      role: Role.MANAGER,
    },
  });

  const employee1 = await prisma.user.create({
    data: {
      email: 'employee1@taskflow.com',
      name: 'Charlie Employee',
      passwordHash: employeePasswordHash,
      role: Role.EMPLOYEE,
    },
  });

  const employee2 = await prisma.user.create({
    data: {
      email: 'employee2@taskflow.com',
      name: 'Diana Developer',
      passwordHash: employeePasswordHash,
      role: Role.EMPLOYEE,
    },
  });

  console.log('👤 Created users with Admin, Manager, and Employee roles.');

  // Helper dates
  const now = new Date();
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
  const oneDayAgo = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);
  const twoDaysFromNow = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
  const fiveDaysFromNow = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
  const tenDaysFromNow = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);

  // Create Tasks
  const task1 = await prisma.task.create({
    data: {
      title: 'Design Database Schema',
      description: 'Create PostgreSQL database schema and establish relationships via Prisma ORM.',
      status: TaskStatus.COMPLETED,
      priority: TaskPriority.HIGH,
      dueDate: oneDayAgo,
      creatorId: manager.id,
      assigneeId: employee1.id,
    },
  });

  const task2 = await prisma.task.create({
    data: {
      title: 'Implement JWT Auth Flow',
      description: 'Implement secure login, register, refresh tokens, and RBAC middleware on the backend.',
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.CRITICAL,
      dueDate: twoDaysFromNow,
      creatorId: manager.id,
      assigneeId: employee1.id,
    },
  });

  const task3 = await prisma.task.create({
    data: {
      title: 'Build React Dashboard UI',
      description: 'Create responsive SaaS dashboard with statistics cards and charts using Recharts.',
      status: TaskStatus.TODO,
      priority: TaskPriority.MEDIUM,
      dueDate: fiveDaysFromNow,
      creatorId: manager.id,
      assigneeId: employee2.id,
    },
  });

  const task4 = await prisma.task.create({
    data: {
      title: 'Deploy Production infrastructure',
      description: 'Setup Docker compose files, Nginx reverse proxy, and SSL configuration.',
      status: TaskStatus.TODO,
      priority: TaskPriority.CRITICAL,
      dueDate: tenDaysFromNow,
      creatorId: admin.id,
      assigneeId: manager.id,
    },
  });

  const task5 = await prisma.task.create({
    data: {
      title: 'Verify WebSocket Integration',
      description: 'Perform load testing and validation of real-time update socket pathways.',
      status: TaskStatus.REVIEW,
      priority: TaskPriority.LOW,
      dueDate: twoDaysFromNow,
      creatorId: manager.id,
      assigneeId: employee2.id,
    },
  });

  console.log('📝 Created sample tasks.');

  // Create Comments
  await prisma.comment.create({
    data: {
      content: 'I have finalized the database schema model mapping. Ready for review.',
      taskId: task1.id,
      userId: employee1.id,
      createdAt: threeDaysAgo,
    },
  });

  await prisma.comment.create({
    data: {
      content: 'Looks solid! I have approved the PR. Please run the initial migration.',
      taskId: task1.id,
      userId: manager.id,
      createdAt: oneDayAgo,
    },
  });

  await prisma.comment.create({
    data: {
      content: 'Started auth service setup. Working on secure password hashing.',
      taskId: task2.id,
      userId: employee1.id,
      createdAt: now,
    },
  });

  console.log('💬 Created task comments.');

  // Create Notifications
  await prisma.notification.create({
    data: {
      type: 'TASK_ASSIGNED',
      title: 'New Task Assigned',
      message: 'You have been assigned the task "Implement JWT Auth Flow".',
      userId: employee1.id,
      taskId: task2.id,
      isRead: false,
    },
  });

  await prisma.notification.create({
    data: {
      type: 'NEW_COMMENT',
      title: 'New Comment Added',
      message: 'Bob Manager left a comment on "Design Database Schema".',
      userId: employee1.id,
      taskId: task1.id,
      isRead: true,
    },
  });

  console.log('🔔 Created notifications.');

  // Create Activity Logs
  await prisma.activityLog.create({
    data: {
      action: 'CREATE',
      details: 'Created task "Deploy Production infrastructure"',
      userId: admin.id,
      taskId: task4.id,
      createdAt: threeDaysAgo,
    },
  });

  await prisma.activityLog.create({
    data: {
      action: 'ASSIGN',
      details: 'Assigned task "Implement JWT Auth Flow" to Charlie Employee',
      userId: manager.id,
      taskId: task2.id,
      createdAt: oneDayAgo,
    },
  });

  await prisma.activityLog.create({
    data: {
      action: 'STATUS_CHANGE',
      details: 'Changed status of "Design Database Schema" to COMPLETED',
      userId: employee1.id,
      taskId: task1.id,
      createdAt: oneDayAgo,
    },
  });

  console.log('📋 Created activity logs.');

  // Create Attachments
  await prisma.attachment.create({
    data: {
      fileName: 'schema-diagram.png',
      fileUrl: 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?q=80&w=2000',
      fileType: 'image/png',
      fileSize: 1024 * 420, // 420 KB
      taskId: task1.id,
      uploadedById: employee1.id,
    },
  });

  console.log('📎 Created mock attachments.');
  console.log('✅ Database seeding finished successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
