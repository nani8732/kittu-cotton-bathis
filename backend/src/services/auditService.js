import { AuditLog } from '../models/AuditLog.js';

export async function logAdminAction({ req, actorId, action, entityType, entityId = '', details = {} }) {
  try {
    await AuditLog.create({
      actor: actorId || req?.user?._id,
      action,
      entityType,
      entityId: String(entityId || ''),
      details,
      ipAddress: req?.ip || '',
    });
  } catch {
    // Non-blocking audit logging
  }
}
