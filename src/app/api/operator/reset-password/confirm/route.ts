import { NextResponse } from 'next/server';
import {
  checkRateLimit,
  getClientIp,
  hashPasswordScrypt,
  hashTrackingCode,
  sanitizePlainText,
} from '@/lib/security';
import {
  logAuditEvent,
  updateOperatorPasswordHash,
  verifyAndConsumePasswordOtp,
} from '@/lib/store';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`otp_confirm:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many verification attempts. Please wait a minute.' },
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
  const otp = sanitizePlainText(body.otp, 12).replace(/\D/g, '');
  const newPassword = typeof body.new_password === 'string' ? body.new_password.trim() : '';

  if (!username || otp.length !== 6) {
    return NextResponse.json(
      { error: 'Valid email and 6-digit OTP are required.' },
      { status: 400 }
    );
  }
  if (newPassword.length < 8) {
    return NextResponse.json(
      { error: 'New password must be at least 8 characters.' },
      { status: 400 }
    );
  }

  const validOtp = await verifyAndConsumePasswordOtp(username, hashTrackingCode(otp));
  if (!validOtp) {
    await logAuditEvent({
      action: 'OPERATOR_PASSWORD_RESET',
      actor_id: username,
      actor_role: 'operator',
      outcome: 'failure',
    });
    return NextResponse.json(
      { error: 'Invalid or expired OTP. Please request a new OTP.' },
      { status: 400 }
    );
  }

  const updated = await updateOperatorPasswordHash(username, hashPasswordScrypt(newPassword));
  if (!updated) {
    return NextResponse.json({ error: 'Operator account not found.' }, { status: 404 });
  }

  await logAuditEvent({
    action: 'OPERATOR_PASSWORD_RESET',
    actor_id: username,
    actor_role: 'operator',
    outcome: 'success',
  });

  return NextResponse.json({
    reset: true,
    message: 'Password updated successfully. You can now sign in with your new password.',
  });
}
