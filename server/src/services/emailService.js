import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!env.smtp.host || !env.smtp.user || !env.smtp.pass) {
    return null;
  }
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.secure,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });
  return transporter;
}

export async function sendEmail({ to, subject, text, html }) {
  const mailer = getTransporter();
  if (!mailer) {
    if (env.nodeEnv !== 'test') {
      console.log(`[Email Fallback] To: ${to} | Subject: ${subject}`);
    }
    return { delivered: false, mode: 'fallback' };
  }

  try {
    const info = await mailer.sendMail({
      from: env.smtp.from,
      to,
      subject,
      text,
      html: html || `<p>${text}</p>`,
    });
    return { delivered: true, mode: 'smtp', messageId: info.messageId };
  } catch (err) {
    console.error('[Email] Send failed:', err.message);
    return { delivered: false, mode: 'error', error: err.message };
  }
}
