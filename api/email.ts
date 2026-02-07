
import type { VercelRequest, VercelResponse } from '@vercel/node';
import nodemailer from 'nodemailer';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { to, subject, text, html } = req.body;

  // 1. Get SMTP Credentials from Environment Variables
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587');
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const secure = process.env.SMTP_SECURE === 'true'; // usually true for 465, false for 587

  if (!host || !user || !pass) {
    console.error("Missing SMTP Environment Variables");
    return res.status(500).json({ 
      error: 'Server SMTP configuration missing. Please add SMTP_HOST, SMTP_USER, and SMTP_PASS to Vercel.' 
    });
  }

  try {
    // 2. Create Transporter
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });

    // 3. Send Email
    const info = await transporter.sendMail({
      from: `"${process.env.SMTP_FROM_NAME || 'InstantSite'}" <${user}>`,
      to,
      subject,
      text,
      html,
    });

    console.log("Message sent: %s", info.messageId);
    return res.status(200).json({ success: true, messageId: info.messageId });

  } catch (error: any) {
    console.error("SMTP Error:", error);
    return res.status(500).json({ error: error.message || 'Failed to send email' });
  }
}
