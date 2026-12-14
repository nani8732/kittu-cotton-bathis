import nodemailer from 'nodemailer';
import { env } from './env.js';

let transporter = null;

export function isMailerConfigured() {
  return Boolean(
    env.smtp.host &&
      env.smtp.user &&
      env.smtp.pass &&
      env.smtp.user !== 'your_email@gmail.com' &&
      env.smtp.pass !== 'your_app_password' &&
      env.smtp.pass !== 'your16charapppassword'
  );
}

export function getMailer() {
  if (!transporter && isMailerConfigured()) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, html, text, attachments }) {
  try {
    const mailer = getMailer();
    if (!mailer) {
      return { sent: false, skipped: true, reason: 'SMTP not configured' };
    }
    const info = await mailer.sendMail({
      from: env.smtp.from,
      to,
      subject,
      html,
      text,
      attachments,
    });
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    return { sent: false, error: err.message };
  }
}
