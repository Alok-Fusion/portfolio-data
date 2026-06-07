import nodemailer from 'nodemailer';

const recipientEmail = 'kushwahaalok025@gmail.com';

function parseBody(body) {
  if (typeof body === 'string') {
    return JSON.parse(body);
  }

  return body ?? {};
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ message: 'Method not allowed.' });
  }

  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return response.status(500).json({
      message: 'Mail server is not configured. Add SMTP_HOST, SMTP_USER, and SMTP_PASS in Vercel.',
    });
  }

  let body;
  try {
    body = parseBody(request.body);
  } catch {
    return response.status(400).json({ message: 'Invalid request body.' });
  }

  const name = String(body.name ?? '').trim();
  const email = String(body.email ?? '').trim();
  const message = String(body.message ?? '').trim();

  if (name.length < 2 || name.length > 100) {
    return response.status(400).json({ message: 'Please enter a valid name.' });
  }

  if (!isValidEmail(email) || email.length > 160) {
    return response.status(400).json({ message: 'Please enter a valid email address.' });
  }

  if (message.length < 10 || message.length > 5000) {
    return response.status(400).json({ message: 'Please enter a message between 10 and 5000 characters.' });
  }

  const port = Number(process.env.SMTP_PORT ?? 587);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeMessage = escapeHtml(message).replaceAll('\n', '<br />');

  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM || `"Portfolio Contact" <${process.env.SMTP_USER}>`,
      to: recipientEmail,
      replyTo: email,
      subject: `Portfolio message from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111827;">
          <h2>New portfolio contact message</h2>
          <p><strong>Name:</strong> ${safeName}</p>
          <p><strong>Email:</strong> ${safeEmail}</p>
          <p><strong>Message:</strong></p>
          <p>${safeMessage}</p>
        </div>
      `,
    });

    return response.status(200).json({ message: 'Message sent successfully.' });
  } catch (error) {
    console.error('Contact form mail error:', error);
    return response.status(500).json({ message: 'Unable to send message right now.' });
  }
}
