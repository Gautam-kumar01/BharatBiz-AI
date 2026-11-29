import { NextResponse } from 'next/server';
import { INDORE_LOCALITIES, STAFF_ROLE_LABELS } from '@/lib/constants';
import { sendOperatorAssignmentEmail } from '@/lib/email';
import {
  getAuthenticatedOperator,
  hashPasswordScrypt,
  sanitizePlainText,
} from '@/lib/security';
import {
  createOperatorAccount,
  deleteOperatorAccount,
  findOperatorByUsername,
  listOperators,
  logAuditEvent,
  setOperatorActiveStatus,
} from '@/lib/store';

const ALLOWED_PROVISION_ROLES = [
  'municipal_head',
  'field_operator',
  'inspector',
] as const;

type ProvisionableRole = (typeof ALLOWED_PROVISION_ROLES)[number];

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
  const localityId = sanitizePlainText(body.assigned_locality_id, 64) || 'vijay_nagar';
  const requestedRole = sanitizePlainText(body.role, 32) as ProvisionableRole;

  if (!ALLOWED_PROVISION_ROLES.includes(requestedRole)) {
    return NextResponse.json(
      {
        error:
          'Invalid role. Allowed roles: municipal_head, field_operator, inspector (Admin role cannot be assigned via API).',
      },
      { status: 400 }
    );
  }

  if (username.length < 4) {
    return NextResponse.json(
      { error: 'Operator email or username must be at least 4 characters.' },
      { status: 400 }
    );
  }
  if (name.length < 2) {
    return NextResponse.json(
      { error: 'Please enter the officer full name.' },
      { status: 400 }
    );
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: 'Password must be at least 8 characters.' },
      { status: 400 }
    );
  }

  const matchedLocality = INDORE_LOCALITIES.find((l) => l.id === localityId);
  const validLocality = localityId === 'all' || Boolean(matchedLocality);
  if (!validLocality) {
    return NextResponse.json(
      { error: 'Invalid assigned Indore locality.' },
      { status: 400 }
    );
  }

  const existing = await findOperatorByUsername(username);
  if (existing) {
    return NextResponse.json(
      { error: 'An operator with this email/username already exists.' },
      { status: 409 }
    );
  }

  const newOp = await createOperatorAccount({
    id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    username,
    name,
    role: requestedRole,
    assigned_locality_id: localityId,
    password_hash: hashPasswordScrypt(password),
    active: true,
    created_by: staff.username,
    created_at: new Date().toISOString(),
  });

  await logAuditEvent({
    action: `ADMIN_GRANT_${requestedRole.toUpperCase()}`,
    actor_id: staff.id,
    actor_role: 'operator',
    target_id: newOp.id,
    outcome: 'success',
  });

  const areaLabel =
    localityId === 'all' ? 'All Indore Areas' : matchedLocality?.name_en || localityId;
  const roleLabel = STAFF_ROLE_LABELS[requestedRole].label;

  const origin =
    request.headers.get('origin') ||
    `${request.headers.get('x-forwarded-proto') || 'http'}://${
      request.headers.get('host') || 'localhost:3000'
    }`;

  const emailNotification = await sendOperatorAssignmentEmail({
    toEmail: username,
    officerName: name,
    roleLabel,
    areaLabel,
    username,
    plainPassword: password,
    portalBaseUrl: origin,
  });

  return NextResponse.json(
    { operator: toSafeOperator(newOp), email_notification: emailNotification },
    { status: 201 }
  );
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

export async function DELETE(request: Request) {
  const staff = await getAuthenticatedOperator();
  if (!staff) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (staff.role !== 'admin') {
    return NextResponse.json(
      { error: 'Only Admin can delete operator accounts.' },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const id = sanitizePlainText(searchParams.get('id'), 64);
  if (!id) {
    return NextResponse.json({ error: 'Operator id is required.' }, { status: 400 });
  }

  const deleted = await deleteOperatorAccount(id);
  if (!deleted) {
    return NextResponse.json({ error: 'Operator not found.' }, { status: 404 });
  }

  await logAuditEvent({
    action: 'ADMIN_DELETE_OPERATOR',
    actor_id: staff.id,
    actor_role: 'operator',
    target_id: id,
    outcome: 'success',
  });

  return NextResponse.json({ deleted: true, id });
}
