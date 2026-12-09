import { closePool } from '../config/db';
import { generateDailyTasksForActiveUsers } from '../services/dailyTasks';

async function main(): Promise<void> {
  const result = await generateDailyTasksForActiveUsers();
  console.log('[daily-tasks] manual run finished');
  console.log(JSON.stringify(result, null, 2));
  await closePool();
}

main().catch(async (error) => {
  console.error('[daily-tasks] manual run failed', error);
  await closePool();
  process.exit(1);
});
