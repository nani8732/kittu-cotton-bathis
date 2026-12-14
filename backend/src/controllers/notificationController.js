import { Notification } from '../models/Notification.js';
import { asyncHandler, AppError } from '../utils/errors.js';

export const getMyNotifications = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'admin'
      ? { $or: [{ recipient: req.user._id }, { recipientRole: 'admin' }] }
      : { recipient: req.user._id, recipientRole: 'customer' };

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(50),
    Notification.countDocuments({ ...filter, isRead: false }),
  ]);

  res.json({ success: true, notifications, unreadCount });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notif = await Notification.findById(req.params.id);
  if (!notif) throw new AppError('Notification not found.', 404);

  if (
    notif.recipient &&
    notif.recipient.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new AppError('Access denied.', 403);
  }

  notif.isRead = true;
  await notif.save();
  res.json({ success: true, notification: notif });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'admin'
      ? { $or: [{ recipient: req.user._id }, { recipientRole: 'admin' }] }
      : { recipient: req.user._id, recipientRole: 'customer' };

  await Notification.updateMany({ ...filter, isRead: false }, { isRead: true });
  res.json({ success: true, message: 'All notifications marked as read.' });
});
