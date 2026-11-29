import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { sendPasswordResetOtpEmail } from '@/lib/email';
import {
  checkRateLimit,
  getClientIp,
  hashTrackingCode,
  sanitizePlainText,
} from '@/lib/security';
import {
  findOperatorByUsername,
  logAuditEvent,
  savePasswordOtp,
} from '@/lib/store';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`otp_req:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many OTP requests. Please wait a minute.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const username = sanitizePlainText(body.username, 100).toLowerCase();
  if (!username) {
    return NextResponse.json({ error: 'Please enter your officer email.' }, { status: 400 });
  }

  const op = await findOperatorByUsername(username);
  if (!op || !op.active) {
    // Non-revealing response for unknown/revoked accounts
    return NextResponse.json({
      requested: true,
      message:
        'If an active operator account matches this email, a 6-digit OTP has been sent.',
    });
  }

  const otp = String(crypto.randomInt(100000, 999999));
  const expiresAt = new Date(Date.now() + 10 * 60_000).toISOString();
  await savePasswordOtp({
    id: `otp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    username: op.username,
    otp_hash: hashTrackingCode(otp),
    expires_at: expiresAt,
    used: false,
  });

  const origin =
    request.headers.get('origin') ||
    `${request.headers.get('x-forwarded-proto') || 'http'}://${
      request.headers.get('host') || 'localhost:3000'
    }`;

  const emailRes = await sendPasswordResetOtpEmail({
    toEmail: op.username,
    officerName: op.name,
    otp,
    portalBaseUrl: origin,
  });

  await logAuditEvent({
    action: 'OPERATOR_OTP_REQUESTED',
    actor_id: op.id,
    actor_role: 'operator',
    outcome: 'success',
  });

  return NextResponse.json({
    requested: true,
    email_sent: emailRes.sent,
    mode: emailRes.mode,
    error_hint: emailRes.error_hint,
    // Only include demo preview OTP when SMTP is not configured so local testing works
    demo_otp_preview: emailRes.sent ? undefined : otp,
    message: emailRes.sent
      ? `6-digit OTP sent to ${op.username}.`
      : `Simulated Demo OTP generated (configure SMTP_USER & SMTP_PASS in .env to send real Gmail).`,
  });
}
