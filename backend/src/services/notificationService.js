import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { AdminSetting } from '../models/AdminSetting.js';
import { sendEmail } from '../config/mailer.js';

export async function notifyCustomer({
  userId,
  email,
  type,
  title,
  message,
  link = '/customer/notifications',
  emailSubject,
  emailHtml,
  metadata = {},
}) {
  const notif = await Notification.create({
    recipient: userId,
    recipientRole: 'customer',
    type,
    title,
    message,
    link,
    metadata,
  });

  if (email) {
    const user = await User.findById(userId).select('notificationPreferences email');
    const wantsEmail = user?.notificationPreferences?.emailOrders !== false;
    if (wantsEmail) {
      await sendEmail({
        to: email || user.email,
        subject: emailSubject || `${title} — Cotton Wicks Store`,
        html:
          emailHtml ||
          `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:20px;border:1px solid #fed7aa;border-radius:12px;">
            <h2 style="color:#ea580c;margin:0 0 12px;">Cotton Wicks Store</h2>
            <h3 style="color:#1f2937;margin:0 0 8px;">${title}</h3>
            <p style="color:#4b5563;line-height:1.6;">${message}</p>
            <hr style="border:none;border-top:1px solid #f3f4f6;margin:20px 0;" />
            <p style="font-size:12px;color:#9ca3af;">Pure Cotton Wicks for Every Sacred Moment</p>
          </div>`,
      });
    }
  }

  return notif;
}

export async function notifyAdmins({ type, title, message, link = '/admin/dashboard', metadata = {} }) {
  const admins = await User.find({ role: 'admin', isBlocked: false }).select('_id email');
  if (!admins.length) return [];

  const docs = admins.map((admin) => ({
    recipient: admin._id,
    recipientRole: 'admin',
    type,
    title,
    message,
    link,
    metadata,
  }));
  const created = await Notification.insertMany(docs);

  const settings = await AdminSetting.findOne({ key: 'global' });
  if (settings?.emailNotificationsEnabled !== false) {
    for (const admin of admins) {
      await sendEmail({
        to: admin.email,
        subject: `[Admin Alert] ${title}`,
        html: `<div style="font-family:Arial,sans-serif;padding:16px;">
          <h3 style="color:#ea580c;">${title}</h3>
          <p>${message}</p>
        </div>`,
      });
    }
  }

  return created;
}
