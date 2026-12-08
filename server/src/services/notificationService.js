import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { sendEmail } from './emailService.js';

let ioInstance = null;

export function setSocketIO(io) {
  ioInstance = io;
}

export function getSocketIO() {
  return ioInstance;
}

export function emitSocketEvent(room, event, payload) {
  if (ioInstance) {
    ioInstance.to(room).emit(event, payload);
  }
}

export function emitBroadcastEvent(event, payload) {
  if (ioInstance) {
    ioInstance.emit(event, payload);
  }
}

export async function createNotification({
  userId,
  type = 'SYSTEM',
  title,
  message,
  link = '',
  metadata = {},
  isEssential = false,
  sendEmailFlag = true,
}) {
  if (!userId) return null;

  const notification = await Notification.create({
    user: userId,
    type,
    title,
    message,
    link,
    metadata,
  });

  if (ioInstance) {
    ioInstance.to(`user:${String(userId)}`).emit('notification:new', notification);
  }

  if (sendEmailFlag) {
    try {
      const user = await User.findById(userId).select('email fullName notificationPreferences');
      if (user?.email) {
        const prefs = user.notificationPreferences || {};
        const isAnnouncement = type === 'NEW_ANNOUNCEMENT';
        const isDeadline = type === 'DEADLINE_REMINDER' || type === 'COMPLAINT_ESCALATED';
        const allowed =
          isEssential ||
          (isAnnouncement ? prefs.emailAnnouncements !== false : isDeadline ? prefs.emailDeadlines !== false : prefs.emailUpdates !== false);

        if (allowed) {
          const emailRes = await sendEmail({
            to: user.email,
            subject: `[CampusCare] ${title}`,
            text: `Hello ${user.fullName},\n\n${message}\n\nOpen CampusCare to view details.`,
          });
          if (emailRes.delivered) {
            notification.emailSent = true;
            await notification.save();
          }
        }
      }
    } catch (err) {
      console.error('[Notification] Email dispatch error:', err.message);
    }
  }

  return notification;
}
