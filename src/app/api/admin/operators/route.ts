import { NextResponse } from 'next/server';
import { INDORE_LOCALITIES } from '@/lib/constants';
import {
  getAuthenticatedOperator,
  hashPasswordScrypt,
  sanitizePlainText,
} from '@/lib/security';
import {
  createOperatorAccount,
  findOperatorByUsername,
  listOperators,
  logAuditEvent,
  setOperatorActiveStatus,
} from '@/lib/store';

function toSafeOperator(op: {
  id: string;
  username: string;
  name: string;
  role: string;
  assigned_locality_id: string;
  active: boolean;
  created_by: string;
  created_at: string;
}) {
  return {
    id: op.id,
    username: op.username,
    name: op.name,
    role: op.role,
    assigned_locality_id: op.assigned_locality_id,
    active: op.active,
    created_by: op.created_by,
    created_at: op.created_at,
  };
}

export async function GET() {
  const staff = await getAuthenticatedOperator();
  if (!staff) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (staff.role !== 'admin') {
    return NextResponse.json(
      { error: 'Admin privileges required to manage operator access.' },
      { status: 403 }
    );
  }
  const operators = await listOperators();
  return NextResponse.json({ operators: operators.map(toSafeOperator) });
}

export async function POST(request: Request) {
  const staff = await getAuthenticatedOperator();
  if (!staff) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (staff.role !== 'admin') {
    return NextResponse.json(
      { error: 'Only Admin can grant operator or municipal head access.' },
      { status: 403 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const username = sanitizePlainText(body.username, 100).toLowerCase();
  const name = sanitizePlainText(body.name, 80);
  const password = typeof body.password === 'string' ? body.password.trim() : '';
  const localityId = sanitizePlainText(body.assigned_locality_id, 64) || 'all';

  if (username.length < 4) {
    return NextResponse.json(
      { error: 'Operator email or username must be at least 4 characters.' },
      { status: 400 }
    );
  }
  if (name.length < 2) {
    return NextResponse.json(
      { error: 'Please enter the operator or municipal head full name.' },
      { status: 400 }
    );
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: 'Password must be at least 8 characters.' },
      { status: 400 }
    );
  }

  const validLocality =
    localityId === 'all' || INDORE_LOCALITIES.some((l) => l.id === localityId);
  if (!validLocality) {
    return NextResponse.json(
      { error: 'Invalid assigned locality.' },
      { status: 400 }
    );
  }

  const existing = await findOperatorByUsername(username);
  if (existing) {
    return NextResponse.json(
      { error: 'An operator with this username/email already exists.' },
      { status: 409 }
    );
  }

  const newOp = await createOperatorAccount({
    id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    username,
    name,
    role: 'operator',
    assigned_locality_id: localityId,
    password_hash: hashPasswordScrypt(password),
    active: true,
    created_by: staff.username,
    created_at: new Date().toISOString(),
  });

  await logAuditEvent({
    action: 'ADMIN_GRANT_OPERATOR_ACCESS',
    actor_id: staff.id,
    actor_role: 'operator',
    target_id: newOp.id,
    outcome: 'success',
  });

  return NextResponse.json({ operator: toSafeOperator(newOp) }, { status: 201 });
}

export async function PATCH(request: Request) {
  const staff = await getAuthenticatedOperator();
  if (!staff) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (staff.role !== 'admin') {
    return NextResponse.json(
      { error: 'Only Admin can modify operator access.' },
      { status: 403 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const id = sanitizePlainText(body.id, 64);
  if (!id || typeof body.active !== 'boolean') {
    return NextResponse.json(
      { error: 'Operator id and active boolean are required.' },
      { status: 400 }
    );
  }

  const updated = await setOperatorActiveStatus(id, body.active);
  if (!updated) {
    return NextResponse.json({ error: 'Operator not found.' }, { status: 404 });
  }

  await logAuditEvent({
    action: body.active ? 'ADMIN_ENABLE_OPERATOR' : 'ADMIN_REVOKE_OPERATOR',
    actor_id: staff.id,
    actor_role: 'operator',
    target_id: updated.id,
    outcome: 'success',
  });

  return NextResponse.json({ operator: toSafeOperator(updated) });
}
