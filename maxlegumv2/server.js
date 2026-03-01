// server.js — Maxlegum Advocates & Consultants
// Node.js + Express backend for contact form handling and API routing.
// Run: node server.js  |  Port: 5000

const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:3000' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Rate Limiting ────────────────────────────────────────────────────────────
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: { error: 'Too many requests. Please try again later.' },
});

// ─── Email Transporter ────────────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// ─── Validation Rules ─────────────────────────────────────────────────────────
const contactValidation = [
  body('firstName').trim().notEmpty().withMessage('First name is required.').escape(),
  body('lastName').trim().notEmpty().withMessage('Last name is required.').escape(),
  body('email').isEmail().withMessage('A valid email is required.').normalizeEmail(),
  body('phone').optional().isMobilePhone().withMessage('Invalid phone number.'),
  body('practiceArea').trim().escape(),
  body('message').trim().notEmpty().withMessage('Please describe your matter.').isLength({ max: 2000 }).escape(),
];

// ─── Routes ───────────────────────────────────────────────────────────────────

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', firm: 'Maxlegum Advocates & Consultants', time: new Date().toISOString() });
});

// Contact form submission
app.post('/api/contact', contactLimiter, contactValidation, async (req, res) => {
  // Validate input
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { firstName, lastName, email, phone, practiceArea, message } = req.body;

  // ── Email to the firm ──────────────────────────────────────────────────────
  const firmMailOptions = {
    from: `"Maxlegum Website" <${process.env.SMTP_USER}>`,
    to: process.env.FIRM_EMAIL || 'info@maxlegum.com',
    subject: `New Enquiry — ${practiceArea || 'General'} | ${firstName} ${lastName}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#1A0B2E;color:#ffffff;border-radius:12px;overflow:hidden;">
        <div style="background:#FF8C00;padding:24px 32px;">
          <h2 style="margin:0;color:#050208;font-family:Georgia,serif;">New Client Enquiry</h2>
          <p style="margin:4px 0 0;color:#050208;font-size:13px;opacity:0.7;">Received via maxlegum.com</p>
        </div>
        <div style="padding:32px;">
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:10px 0;color:rgba(255,255,255,0.55);font-size:12px;letter-spacing:1px;text-transform:uppercase;width:140px;">Name</td><td style="padding:10px 0;color:#fff;">${firstName} ${lastName}</td></tr>
            <tr><td style="padding:10px 0;color:rgba(255,255,255,0.55);font-size:12px;letter-spacing:1px;text-transform:uppercase;">Email</td><td style="padding:10px 0;color:#FF8C00;"><a href="mailto:${email}" style="color:#FF8C00;">${email}</a></td></tr>
            <tr><td style="padding:10px 0;color:rgba(255,255,255,0.55);font-size:12px;letter-spacing:1px;text-transform:uppercase;">Phone</td><td style="padding:10px 0;color:#fff;">${phone || '—'}</td></tr>
            <tr><td style="padding:10px 0;color:rgba(255,255,255,0.55);font-size:12px;letter-spacing:1px;text-transform:uppercase;">Practice Area</td><td style="padding:10px 0;color:#fff;">${practiceArea || '—'}</td></tr>
          </table>
          <div style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;padding:20px;margin-top:16px;">
            <p style="margin:0 0 8px;color:rgba(255,255,255,0.55);font-size:12px;letter-spacing:1px;text-transform:uppercase;">Matter Description</p>
            <p style="margin:0;color:#fff;line-height:1.6;">${message}</p>
          </div>
        </div>
      </div>
    `,
  };

  // ── Auto-reply to client ───────────────────────────────────────────────────
  const clientMailOptions = {
    from: `"Maxlegum Advocates & Consultants" <${process.env.SMTP_USER}>`,
    to: email,
    subject: `We've received your enquiry — Maxlegum Advocates`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#1A0B2E;color:#ffffff;border-radius:12px;overflow:hidden;">
        <div style="background:#FF8C00;padding:24px 32px;">
          <h2 style="margin:0;color:#050208;font-family:Georgia,serif;">Maxlegum Advocates & Consultants</h2>
          <p style="margin:4px 0 0;color:#050208;font-size:13px;opacity:0.7;">New Delhi, India</p>
        </div>
        <div style="padding:32px;">
          <p style="font-size:16px;color:#fff;">Dear ${firstName},</p>
          <p style="color:rgba(255,255,255,0.75);line-height:1.7;">Thank you for reaching out to Maxlegum Advocates & Consultants. We have received your enquiry regarding <strong style="color:#FF8C00;">${practiceArea || 'your legal matter'}</strong>.</p>
          <p style="color:rgba(255,255,255,0.75);line-height:1.7;">One of our advocates will contact you within <strong>2 business hours</strong> on the contact details you provided. If your matter is urgent, please call us directly.</p>
          <div style="background:rgba(255,140,0,0.1);border:1px solid rgba(255,140,0,0.2);border-radius:8px;padding:20px;margin:24px 0;">
            <p style="margin:0 0 8px;color:#FF8C00;font-size:12px;letter-spacing:1px;text-transform:uppercase;">Important Note</p>
            <p style="margin:0;color:rgba(255,255,255,0.65);font-size:13px;line-height:1.6;">This auto-reply confirms receipt of your message and does not constitute legal advice. All information shared with us is treated as strictly confidential.</p>
          </div>
          <p style="color:rgba(255,255,255,0.75);">Warm regards,<br><strong>Maxlegum Advocates & Consultants</strong><br><span style="color:#FF8C00;">info@maxlegum.com</span></p>
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(firmMailOptions);
    await transporter.sendMail(clientMailOptions);
    return res.status(200).json({ success: true, message: 'Your enquiry has been submitted. We will contact you shortly.' });
  } catch (err) {
    console.error('Email error:', err);
    return res.status(500).json({ error: 'Failed to send your message. Please try again or call us directly.' });
  }
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ Maxlegum API running on http://localhost:${PORT}`);
});

module.exports = app;
