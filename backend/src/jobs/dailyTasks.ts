import cron from 'node-cron';
import { generateDailyTasksForActiveUsers } from '../services/dailyTasks';

/** Runs every day at 00:00 UTC. */
export function scheduleDailyTasks(): cron.ScheduledTask {
  const task = cron.schedule('0 0 * * *', async () => {
    try {
      const result = await generateDailyTasksForActiveUsers();
      console.log('[daily-tasks] cron finished', result);
    } catch (error) {
      console.error('[daily-tasks] cron failed', error);
    }
  });
  console.log('[daily-tasks] cron scheduled for 00:00 UTC');
  return task;
}
