import cors from 'cors';
import express from 'express';
import { aiConfigured, env } from './config/env';
import { aiCallLog } from './services/aiService';
import { closePool, query } from './config/db';
import { scheduleDailyTasks } from './jobs/dailyTasks';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { adminRouter } from './routes/admin';
import { curriculumRouter } from './routes/curriculum';
import { guestAiLimit } from './middleware/guestLimits';
import { authenticate } from './middleware/authenticate';
import { aiRouter } from './routes/ai';
import { authRouter } from './routes/auth';
import { dailyTasksRouter } from './routes/dailyTasks';
import { lessonsRouter } from './routes/lessons';
import { levelsRouter } from './routes/levels';
import { placementRouter } from './routes/placement';
import { practiceRouter } from './routes/practice';
import { profileRouter } from './routes/profile';
import { feedbackRouter } from './routes/feedback';
import { examsRouter } from './routes/exams';
import { videoRouter } from './routes/video';
import { roleplayRouter } from './routes/roleplay';
import { tasksRouter } from './routes/tasks';
import { vocabularyRouter } from './routes/vocabulary';
import { ok } from './utils/http';

const app = express();

// The deployed frontend origins are always allowed, so a mis-edited CORS_ORIGIN
// environment variable can never lock learners out of the app.
const DEPLOYED_ORIGINS = ['https://english-app-hisham-fff5.vercel.app'];
const DEPLOYED_ORIGIN_PATTERNS = [/^https:\/\/english-app-[a-z0-9-]+\.vercel\.app$/, /^http:\/\/localhost(:\d+)?$/];

function originAllowed(origin: string): boolean {
  if (env.corsOrigins.includes('*') || env.corsOrigins.includes(origin)) {
    return true;
  }
  if (DEPLOYED_ORIGINS.includes(origin)) {
    return true;
  }
  return DEPLOYED_ORIGIN_PATTERNS.some((pattern) => pattern.test(origin));
}

app.set('trust proxy', 1);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || originAllowed(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
  }),
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (_req, res) => {
  // The free database sleeps, so health reports its state instead of hiding it.
  // It stays 200 either way: a failing health check would make the platform
  // restart the service in a loop instead of letting it wake.
  let database = 'up';
  try {
    await query('SELECT 1');
  } catch {
    database = 'waking';
  }
  ok(res, {
    status: 'ok',
    database,
    aiConfigured,
    ai: { providerOrder: env.AI_PROVIDER_ORDER, lastCalls: aiCallLog() },
    environment: env.NODE_ENV,
    uptimeSeconds: Math.round(process.uptime()),
  });
});

app.use('/api/auth', authRouter);
app.use('/api/placement', placementRouter);
app.use('/api/levels', levelsRouter);
app.use('/api/lessons', lessonsRouter);
app.use('/api/tasks', authenticate, guestAiLimit, tasksRouter);
app.use('/api/admin', adminRouter);
app.use('/api/internal/curriculum', curriculumRouter);
// Guests get a short allowance of AI turns; learners with accounts are untouched.
app.use('/api/ai', authenticate, guestAiLimit, aiRouter);
app.use('/api/roleplay', authenticate, guestAiLimit, roleplayRouter);
app.use('/api/practice', authenticate, guestAiLimit, practiceRouter);
app.use('/api/vocabulary', vocabularyRouter);
app.use('/api/daily-tasks', dailyTasksRouter);
app.use('/api/profile', profileRouter);
app.use('/api/feedback', feedbackRouter);
app.use('/api/video', videoRouter);
app.use('/api/exams', authenticate, guestAiLimit, examsRouter);

app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(env.PORT, () => {
  console.log(`[api] listening on port ${env.PORT} (${env.NODE_ENV})`);
  console.log(`[api] AI provider: ${env.AI_PROVIDER} (${aiConfigured ? 'configured' : 'missing key'})`);
  console.log(`[api] CORS origins: ${env.corsOrigins.join(', ')}`);
});

const cronTask = scheduleDailyTasks();

function shutdown(signal: string): void {
  console.log(`[api] ${signal} received, shutting down`);
  cronTask.stop();
  server.close(() => {
    closePool()
      .then(() => process.exit(0))
      .catch(() => process.exit(1));
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
