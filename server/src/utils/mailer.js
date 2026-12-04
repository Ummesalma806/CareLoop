import nodemailer from 'nodemailer';

export const isMailConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

let transporter;
export async function sendMail({ to, subject, text, html }) {
  if (!isMailConfigured()) {
    // Local development: print the email instead of sending it
    console.log(`\n[mail not configured] To: ${to}\nSubject: ${subject}\n${text}\n`);
    return;
  }
  const port = Number(process.env.SMTP_PORT || 587);
  transporter ||= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transporter.sendMail({ from: process.env.MAIL_FROM || `Careloop <${process.env.SMTP_USER}>`, to, subject, text, html });
}
