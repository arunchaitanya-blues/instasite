
import nodemailer from 'nodemailer';
import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { to, subject, text, html } = req.body;

  if (!process.env.MAILTRAP_TOKEN) {
    console.error("MAILTRAP_TOKEN is not set");
    return res.status(500).json({ error: 'Server SMTP configuration missing' });
  }

  try {
    // Configure Transport based on user request
    const transporter = nodemailer.createTransport({
      host: "live.smtp.mailtrap.io",
      port: 587,
      auth: {
        user: "api",
        pass: process.env.MAILTRAP_TOKEN
      }
    });

    const mailOptions = {
      from: '"InstantSite AI" <mailtrap@demomailtrap.com>', // You must use your verified Mailtrap sender here
      to: to,
      subject: subject,
      text: text,
      html: html,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("Message sent: %s", info.messageId);

    return res.status(200).json({ success: true, messageId: info.messageId });
  } catch (error: any) {
    console.error("SMTP Error:", error);
    return res.status(500).json({ 
      error: error.message || "Failed to send email" 
    });
  }
}
