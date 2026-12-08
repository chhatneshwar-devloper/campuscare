import AuditLog from '../models/AuditLog.js';

export async function recordAuditLog({
  actor = null,
  action,
  entityType,
  entityId = '',
  details = {},
  req = null,
}) {
  try {
    await AuditLog.create({
      actor: actor?._id || null,
      actorEmail: actor?.email || 'system',
      actorRole: actor?.role || 'system',
      action,
      entityType,
      entityId: entityId ? String(entityId) : '',
      details,
      ipAddress: req?.ip || '',
    });
  } catch (err) {
    console.error('[AuditLog] Failed to write audit log:', err.message);
  }
}
