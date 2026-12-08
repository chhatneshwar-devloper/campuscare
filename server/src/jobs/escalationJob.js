import cron from 'node-cron';
import { processDeadlinesAndEscalations } from '../services/deadlineService.js';

let scheduledTask = null;

export function startEscalationCronJob() {
  if (scheduledTask) return scheduledTask;

  // Runs every 15 minutes independently of user sessions
  scheduledTask = cron.schedule('*/15 * * * *', async () => {
    try {
      const summary = await processDeadlinesAndEscalations();
      if (summary.escalatedCount > 0 || summary.remindersSent > 0) {
        console.log('[Cron SLA]', summary);
      }
    } catch (err) {
      console.error('[Cron SLA] Job error:', err.message);
    }
  });

  return scheduledTask;
}

export function stopEscalationCronJob() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
}
