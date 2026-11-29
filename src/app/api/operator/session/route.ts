import { NextResponse } from 'next/server';
import {
  AuthenticatedStaffUser,
  checkRateLimit,
  getAuthenticatedOperator,
  getClearSessionCookieConfig,
  getClientIp,
  getSessionCookieConfig,
  sanitizePlainText,
  signOperatorSession,
  verifyAdminCredentials,
  verifyPasswordScrypt,
} from '@/lib/security';
import { findOperatorByUsername, logAuditEvent } from '@/lib/store';

export async function GET() {
  const operator = await getAuthenticatedOperator();
  if (!operator) {
    return NextResponse.json({ authenticated: false, operator: null });
  }
  return NextResponse.json({ authenticated: true, operator });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`op_login:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many sign-in attempts. Please wait a minute.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const username = sanitizePlainText(body.username, 100);
  const password = typeof body.password === 'string' ? body.password.slice(0, 128) : '';

  let user: AuthenticatedStaffUser | null = verifyAdminCredentials(username, password);

  if (!user) {
    const dbOp = await findOperatorByUsername(username);
    if (dbOp && dbOp.active && verifyPasswordScrypt(password, dbOp.password_hash)) {
      user = {
        id: dbOp.id,
        username: dbOp.username,
        name: dbOp.name,
        role: dbOp.role,
        assigned_locality_id: dbOp.assigned_locality_id,
      };
    }
  }

  if (!user) {
    await logAuditEvent({
      action: 'STAFF_LOGIN',
      actor_id: username || 'unknown',
      actor_role: 'operator',
      outcome: 'failure',
    });
    return NextResponse.json(
      { error: 'Invalid credentials or access has not been granted by Admin.' },
      { status: 401 }
    );
  }

  const token = signOperatorSession(user);
  await logAuditEvent({
    action: user.role === 'admin' ? 'ADMIN_LOGIN' : 'OPERATOR_LOGIN',
    actor_id: user.id,
    actor_role: 'operator',
    outcome: 'success',
  });

  const isHttps =
    request.headers.get('x-forwarded-proto') === 'https' ||
    request.url.startsWith('https://');
  const res = NextResponse.json({ authenticated: true, operator: user });
  res.cookies.set(getSessionCookieConfig(token, isHttps));
  return res;
}

export async function DELETE(request: Request) {
  const operator = await getAuthenticatedOperator();
  if (operator) {
    await logAuditEvent({
      action: 'STAFF_LOGOUT',
      actor_id: operator.id,
      actor_role: 'operator',
      outcome: 'success',
    });
  }
  const isHttps =
    request.headers.get('x-forwarded-proto') === 'https' ||
    request.url.startsWith('https://');
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(getClearSessionCookieConfig(isHttps));
  return res;
}
