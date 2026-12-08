import Complaint from '../models/Complaint.js';
import ComplaintHistory from '../models/ComplaintHistory.js';
import User from '../models/User.js';
import SystemSettings from '../models/SystemSettings.js';
import { ACTIVE_STATUSES, ROLES } from '../constants/domain.js';
import { createNotification } from './notificationService.js';

/**
 * Checks active complaints for upcoming deadlines (reminders) and overdue SLAs (auto-escalation).
 * Runs independently on the backend via node-cron or manual admin trigger.
 */
export async function processDeadlinesAndEscalations() {
  const now = new Date();
  const settings = await SystemSettings.findOne({ key: 'default' });
  const reminderHours = settings?.escalationRules?.reminderBeforeHours ?? 4;
  const autoEscalate = settings?.escalationRules?.autoEscalateOnOverdue ?? true;
  const maxLevel = settings?.escalationRules?.maxEscalationLevel ?? 3;

  const reminderWindowEnd = new Date(now.getTime() + reminderHours * 60 * 60 * 1000);

  // 1. Deadline reminders for complaints nearing SLA
  const nearingDeadline = await Complaint.find({
    status: { $in: ACTIVE_STATUSES },
    deadlineAt: { $gt: now, $lte: reminderWindowEnd },
    $or: [
      { lastReminderSentAt: null },
      { lastReminderSentAt: { $lt: new Date(now.getTime() - 12 * 60 * 60 * 1000) } },
    ],
  });

  for (const complaint of nearingDeadline) {
    if (complaint.assignedStaff) {
      await createNotification({
        userId: complaint.assignedStaff,
        type: 'DEADLINE_REMINDER',
        title: `Deadline Approaching: ${complaint.trackingId}`,
        message: `Complaint "${complaint.title}" is due before ${complaint.deadlineAt.toLocaleString()}.`,
        link: `/complaints/${complaint._id}`,
        metadata: { complaintId: complaint._id, trackingId: complaint.trackingId },
      });
    }
    complaint.lastReminderSentAt = now;
    await complaint.save();
  }

  // 2. Overdue & Escalation check
  const overdueComplaints = await Complaint.find({
    status: { $in: ACTIVE_STATUSES },
    deadlineAt: { $lt: now },
  });

  const admins = await User.find({ role: ROLES.ADMIN, isActive: true }).select('_id');

  let escalatedCount = 0;

  for (const complaint of overdueComplaints) {
    let changed = false;
    if (!complaint.isOverdue) {
      complaint.isOverdue = true;
      changed = true;
    }

    const lastEscalation = complaint.escalationHistory?.length
      ? complaint.escalationHistory[complaint.escalationHistory.length - 1].escalatedAt
      : null;
    const hoursSinceLastEscalation = lastEscalation
      ? (now.getTime() - new Date(lastEscalation).getTime()) / (1000 * 60 * 60)
      : Infinity;

    if (
      autoEscalate &&
      complaint.escalationLevel < maxLevel &&
      hoursSinceLastEscalation >= 24
    ) {
      const nextLevel = complaint.escalationLevel + 1;
      const previousStatus = complaint.status;
      complaint.escalationLevel = nextLevel;
      complaint.status = 'Escalated';
      complaint.escalationHistory.push({
        level: nextLevel,
        escalatedAt: now,
        reason: `Automatic SLA breach escalation (Level ${nextLevel})`,
        escalatedTo: admins[0]?._id || null,
      });
      changed = true;
      escalatedCount += 1;

      await ComplaintHistory.create({
        complaint: complaint._id,
        action: 'AUTO_ESCALATED',
        fromStatus: previousStatus,
        toStatus: 'Escalated',
        note: `Automatically escalated to Level ${nextLevel} because SLA deadline (${complaint.deadlineAt.toISOString()}) passed.`,
        actorRole: 'system',
        actorLabel: 'CampusCare SLA Monitor',
      });

      for (const admin of admins) {
        await createNotification({
          userId: admin._id,
          type: 'COMPLAINT_ESCALATED',
          title: `Complaint Escalated (L${nextLevel}): ${complaint.trackingId}`,
          message: `"${complaint.title}" exceeded its resolution deadline and has been escalated.`,
          link: `/complaints/${complaint._id}`,
          isEssential: true,
          metadata: { complaintId: complaint._id, level: nextLevel },
        });
      }

      if (complaint.assignedStaff) {
        await createNotification({
          userId: complaint.assignedStaff,
          type: 'COMPLAINT_ESCALATED',
          title: `Overdue Complaint Escalated: ${complaint.trackingId}`,
          message: `"${complaint.title}" is overdue and escalated to Level ${nextLevel}.`,
          link: `/complaints/${complaint._id}`,
          isEssential: true,
        });
      }
    }

    if (changed) {
      await complaint.save();
    }
  }

  return {
    remindersSent: nearingDeadline.length,
    overdueChecked: overdueComplaints.length,
    escalatedCount,
  };
}
