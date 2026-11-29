import fs from 'fs';
import path from 'path';
import nodemailer from 'nodemailer';

export interface EmailDispatchResult {
  sent: boolean;
  mode: 'smtp' | 'simulated_demo';
  to: string;
  subject: string;
  body: string;
  portal_url: string;
  error_hint?: string;
  sent_at: string;
}

function getLogoAttachment() {
  const logoPath = path.join(process.cwd(), 'public', 'bharatbiz-logo.png');
  if (!fs.existsSync(logoPath)) return [];
  return [
    {
      filename: 'bharatbiz-logo.png',
      path: logoPath,
      cid: 'bharatbiz-logo',
    },
  ];
}

function getTransporter() {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.replace(/\s+/g, '').trim();
  if (!smtpUser || !smtpPass) {
    return {
      transporter: null,
      smtpUser: '',
      hint: 'SMTP_USER or SMTP_PASS is empty in .env. Add your Gmail + 16-char App Password and restart the server to send real emails.',
    };
  }
  const port = Number(process.env.SMTP_PORT || 465);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: { user: smtpUser, pass: smtpPass },
  });
  return { transporter, smtpUser, hint: undefined };
}

export async function sendOperatorAssignmentEmail(params: {
  toEmail: string;
  officerName: string;
  roleLabel: string;
  areaLabel: string;
  username: string;
  plainPassword: string;
  portalBaseUrl?: string;
}): Promise<EmailDispatchResult> {
  const {
    toEmail,
    officerName,
    roleLabel,
    areaLabel,
    username,
    plainPassword,
    portalBaseUrl,
  } = params;

  const baseUrl =
    portalBaseUrl?.replace(/\/$/, '') ||
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') ||
    'http://localhost:3000';
  const portalUrl = `${baseUrl}/operator`;

  const subject = `BharatBiz AI (Indore) — Assigned Role: ${roleLabel} (${areaLabel})`;
  const body = [
    `Hello ${officerName},`,
    '',
    `You are assigned to "${roleLabel}" for "${areaLabel}, Indore District" on BharatBiz AI.`,
    '',
    `Sign-In Link: ${portalUrl}`,
    `Your Username: ${username}`,
    `Your Password: ${plainPassword}`,
    '',
    `Scope Notice: Your access is strictly limited to your assigned role and area (${areaLabel}).`,
    `If you ever need to reset your password, use "Forgot / Reset Password (Email OTP)" on ${portalUrl}.`,
    '',
    `— BharatBiz AI Admin (Indore Civic Operations)`,
  ].join('\n');

  const attachments = getLogoAttachment();
  const hasLogo = attachments.length > 0;
  const html = `
  <div style="font-family:Segoe UI,Arial,sans-serif;background:#FAF8F3;padding:24px;color:#1C1917;">
    <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #FDE68A;border-radius:16px;overflow:hidden;">
      <div style="background:#1C1917;padding:20px 24px;display:flex;align-items:center;gap:14px;">
        ${
          hasLogo
            ? `<img src="cid:bharatbiz-logo" alt="BharatBiz AI" width="56" height="56" style="border-radius:50%;border:2px solid #F59E0B;object-fit:contain;background:#0C0A09;" />`
            : ''
        }
        <div>
          <div style="color:#FFFFFF;font-size:18px;font-weight:700;">BharatBiz AI</div>
          <div style="color:#FBBF24;font-size:12px;">Indore Civic Issue-to-Action Loop</div>
        </div>
      </div>
      <div style="padding:24px;">
        <p style="margin:0 0 12px;">Hello <strong>${officerName}</strong>,</p>
        <p style="margin:0 0 16px;line-height:1.5;">
          You are assigned to <strong>${roleLabel}</strong> for <strong>${areaLabel}, Indore District</strong> on BharatBiz AI.
        </p>
        <div style="background:#FFFBEB;border:1px solid #FCD34D;border-radius:12px;padding:14px 16px;margin-bottom:18px;font-size:13px;">
          <div><strong>Username:</strong> <code>${username}</code></div>
          <div style="margin-top:6px;"><strong>Password:</strong> <code>${plainPassword}</code></div>
          <div style="margin-top:6px;"><strong>Assigned Area:</strong> ${areaLabel}</div>
        </div>
        <a href="${portalUrl}" style="display:inline-block;background:#EA580C;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:10px;">
          Sign In to Operator Console →
        </a>
        <p style="margin:16px 0 0;font-size:12px;color:#57534E;">
          Portal Link: <a href="${portalUrl}" style="color:#EA580C;">${portalUrl}</a>
        </p>
      </div>
    </div>
  </div>`;

  const { transporter, smtpUser, hint } = getTransporter();
  if (transporter && toEmail.includes('@')) {
    try {
      await transporter.sendMail({
        from: `"BharatBiz AI Admin" <${smtpUser}>`,
        to: toEmail,
        subject,
        text: body,
        html,
        attachments,
      });
      return {
        sent: true,
        mode: 'smtp',
        to: toEmail,
        subject,
        body,
        portal_url: portalUrl,
        sent_at: new Date().toISOString(),
      };
    } catch (err) {
      return {
        sent: false,
        mode: 'simulated_demo',
        to: toEmail,
        subject,
        body,
        portal_url: portalUrl,
        error_hint: err instanceof Error ? err.message : 'SMTP delivery failed.',
        sent_at: new Date().toISOString(),
      };
    }
  }

  return {
    sent: false,
    mode: 'simulated_demo',
    to: toEmail,
    subject,
    body,
    portal_url: portalUrl,
    error_hint: hint,
    sent_at: new Date().toISOString(),
  };
}

export async function sendPasswordResetOtpEmail(params: {
  toEmail: string;
  officerName: string;
  otp: string;
  portalBaseUrl?: string;
}): Promise<EmailDispatchResult> {
  const { toEmail, officerName, otp, portalBaseUrl } = params;
  const baseUrl =
    portalBaseUrl?.replace(/\/$/, '') ||
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') ||
    'http://localhost:3000';
  const portalUrl = `${baseUrl}/operator`;

  const subject = `BharatBiz AI — Password Reset OTP: ${otp}`;
  const body = [
    `Hello ${officerName},`,
    '',
    `Your 6-digit verification OTP to reset your BharatBiz AI Operator password is: ${otp}`,
    `This OTP expires in 10 minutes.`,
    '',
    `Portal Link: ${portalUrl}`,
    `If you did not request this reset, please ignore this email.`,
  ].join('\n');

  const attachments = getLogoAttachment();
  const hasLogo = attachments.length > 0;
  const html = `
  <div style="font-family:Segoe UI,Arial,sans-serif;background:#FAF8F3;padding:24px;color:#1C1917;">
    <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #FDE68A;border-radius:16px;overflow:hidden;">
      <div style="background:#1C1917;padding:18px 24px;display:flex;align-items:center;gap:12px;">
        ${
          hasLogo
            ? `<img src="cid:bharatbiz-logo" alt="BharatBiz AI" width="48" height="48" style="border-radius:50%;border:2px solid #F59E0B;object-fit:contain;background:#0C0A09;" />`
            : ''
        }
        <div>
          <div style="color:#FFFFFF;font-size:16px;font-weight:700;">BharatBiz AI</div>
          <div style="color:#FBBF24;font-size:11px;">Password Reset Verification</div>
        </div>
      </div>
      <div style="padding:24px;">
        <p style="margin:0 0 12px;">Hello <strong>${officerName}</strong>,</p>
        <p style="margin:0 0 14px;">Use the 6-digit OTP below to reset your password (valid for 10 minutes):</p>
        <div style="background:#FFFBEB;border:2px dashed #EA580C;border-radius:12px;padding:14px;text-align:center;font-size:28px;font-weight:800;letter-spacing:6px;color:#EA580C;margin-bottom:16px;">
          ${otp}
        </div>
        <a href="${portalUrl}" style="display:inline-block;background:#EA580C;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;padding:10px 18px;border-radius:10px;">
          Open Operator Portal →
        </a>
      </div>
    </div>
  </div>`;

  const { transporter, smtpUser, hint } = getTransporter();
  if (transporter && toEmail.includes('@')) {
    try {
      await transporter.sendMail({
        from: `"BharatBiz AI Security" <${smtpUser}>`,
        to: toEmail,
        subject,
        text: body,
        html,
        attachments,
      });
      return {
        sent: true,
        mode: 'smtp',
        to: toEmail,
        subject,
        body,
        portal_url: portalUrl,
        sent_at: new Date().toISOString(),
      };
    } catch (err) {
      return {
        sent: false,
        mode: 'simulated_demo',
        to: toEmail,
        subject,
        body,
        portal_url: portalUrl,
        error_hint: err instanceof Error ? err.message : 'SMTP delivery failed.',
        sent_at: new Date().toISOString(),
      };
    }
  }

  return {
    sent: false,
    mode: 'simulated_demo',
    to: toEmail,
    subject,
    body,
    portal_url: portalUrl,
    error_hint: hint,
    sent_at: new Date().toISOString(),
  };
}
