import fs from 'fs';
import path from 'path';
import { neon } from '@neondatabase/serverless';
import {
  DEMO_DEPARTMENTS,
  INDORE_LOCALITIES,
  PRIORITY_LABELS,
} from './constants';
import { hashTrackingCode } from './security';
import {
  AuditEvent,
  OperatorAccount,
  OverviewMetrics,
  PublicTrackingProjection,
  ReportRecord,
  StaffRole,
} from './types';

interface PasswordOtpRecord {
  id: string;
  username: string;
  otp_hash: string;
  expires_at: string;
  used: boolean;
}

interface DatabaseSchema {
  reports: ReportRecord[];
  audit_events: AuditEvent[];
  operators?: OperatorAccount[];
  password_otps?: PasswordOtpRecord[];
}

const DATA_DIR = path.join(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'bharatbiz-db.json');

function getNeonUrl(): string | null {
  const url = process.env.DATABASE_URL?.trim();
  return url && url.startsWith('postgres') ? url : null;
}

export function isNeonConfigured(): boolean {
  return Boolean(getNeonUrl());
}

function createSeededDatabase(): DatabaseSchema {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();

  const seededReports: ReportRecord[] = [
    {
      id: 'rep-seed-001',
      tracking_code: 'BBZ-4821-XK92',
      tracking_code_hash: hashTrackingCode('BBZ-4821-XK92'),
      category: 'waste_sanitation',
      description:
        'Vijay Nagar square ke paas corner dustbin 2 din se overflow ho raha hai, kachra road par fail raha hai.',
      preferred_language: 'en',
      location: {
        locality_id: 'vijay_nagar',
        locality_name: 'Vijay Nagar',
        landmark: 'Near Vijay Nagar Square Bus Stop',
        coarse_lat: 22.753,
        coarse_lng: 75.894,
        geolocation_used: false,
      },
      triage_suggestion: {
        category_suggestion: 'waste_sanitation',
        summary_suggestion:
          'Waste / Sanitation reported in Vijay Nagar (Near Vijay Nagar Square Bus Stop): Overflowing corner dustbin spilling onto road for 2 days.',
        translation_suggestion:
          'Draft English summary for Vijay Nagar: Corner dustbin overflowing for 2 days, waste spilling onto the main road.',
        missing_information: [],
        priority_suggestion: 'elevated',
        priority_rationale: 'Busy junction and multi-day waste accumulation mentioned.',
        duplicate_candidate_ids: [],
        language_detected: 'hinglish',
        confidence: 'high_match',
        provider: 'deterministic-civic-rules-v1',
        fallback_used: true,
        created_at: hoursAgo(18),
      },
      ai_skipped_by_user: false,
      possible_duplicates: [],
      status: 'in_progress',
      assigned_department: 'sanitation_demo',
      priority: 'elevated',
      status_events: [
        {
          id: 'evt-101',
          previous_state: null,
          next_state: 'received',
          actor_id: 'resident-anon',
          actor_role: 'resident',
          resident_message: 'Report submitted by resident.',
          timestamp: hoursAgo(18),
        },
        {
          id: 'evt-102',
          previous_state: 'received',
          next_state: 'under_review',
          actor_id: 'op-indore-01',
          actor_role: 'operator',
          resident_message: 'Reviewed by civic operations desk; category confirmed.',
          timestamp: hoursAgo(14),
        },
        {
          id: 'evt-103',
          previous_state: 'under_review',
          next_state: 'assigned',
          actor_id: 'op-indore-01',
          actor_role: 'operator',
          resident_message: 'Assigned to Sanitation & Solid Waste (Demo) team.',
          timestamp: hoursAgo(12),
        },
        {
          id: 'evt-104',
          previous_state: 'assigned',
          next_state: 'in_progress',
          actor_id: 'op-indore-01',
          actor_role: 'operator',
          resident_message: 'Demo collection van scheduled for morning route clearance.',
          timestamp: hoursAgo(4),
        },
      ],
      internal_notes: [
        {
          id: 'note-101',
          author_id: 'op-indore-01',
          author_name: 'Asha Verma (Demo Reviewer)',
          text: 'Staff-only note: High footfall junction; verify if second bin is needed in next demo cycle.',
          created_at: hoursAgo(12),
        },
      ],
      consent_version: 'v1.0-demo-2026-11',
      is_seeded_demo: true,
      created_at: hoursAgo(18),
      updated_at: hoursAgo(4),
    },
    {
      id: 'rep-seed-002',
      tracking_code: 'BBZ-7390-MP44',
      tracking_code_hash: hashTrackingCode('BBZ-7390-MP44'),
      category: 'road_damage',
      description:
        'भंवरकुआं चौराहे के पास मुख्य सड़क पर गहरा गड्ढा है, बारिश के पानी से दिखता नहीं और दोपहिया फिसल रहे हैं।',
      preferred_language: 'hi',
      location: {
        locality_id: 'bhawarkuan',
        locality_name: 'Bhawarkuan Square',
        landmark: 'Opposite Coaching Hub Gate 2',
        coarse_lat: 22.692,
        coarse_lng: 75.868,
        geolocation_used: false,
      },
      triage_suggestion: {
        category_suggestion: 'road_damage',
        summary_suggestion:
          'Road Damage reported in Bhawarkuan Square: Deep waterlogged pothole causing two-wheeler skids.',
        translation_suggestion:
          'Draft English summary: Deep pothole near Bhawarkuan Square hidden by water, causing two-wheelers to skid.',
        missing_information: [],
        priority_suggestion: 'urgent_safety',
        priority_rationale: 'Safety hazard keywords detected (two-wheeler skid risk).',
        duplicate_candidate_ids: [],
        language_detected: 'hi',
        confidence: 'high_match',
        provider: 'deterministic-civic-rules-v1',
        fallback_used: true,
        created_at: hoursAgo(26),
      },
      ai_skipped_by_user: false,
      possible_duplicates: [],
      status: 'assigned',
      assigned_department: 'roads_demo',
      priority: 'urgent_safety',
      status_events: [
        {
          id: 'evt-201',
          previous_state: null,
          next_state: 'received',
          actor_id: 'resident-anon',
          actor_role: 'resident',
          resident_message: 'Report submitted by resident.',
          timestamp: hoursAgo(26),
        },
        {
          id: 'evt-202',
          previous_state: 'received',
          next_state: 'under_review',
          actor_id: 'op-indore-02',
          actor_role: 'operator',
          resident_message: 'Flagged for priority safety inspection.',
          timestamp: hoursAgo(22),
        },
        {
          id: 'evt-203',
          previous_state: 'under_review',
          next_state: 'assigned',
          actor_id: 'op-indore-02',
          actor_role: 'operator',
          resident_message: 'Assigned to Roads & Infrastructure (Demo) patching crew.',
          timestamp: hoursAgo(16),
        },
      ],
      internal_notes: [
        {
          id: 'note-201',
          author_id: 'op-indore-02',
          author_name: 'Rohan Joshi (Demo Supervisor)',
          text: 'Staff-only note: Confirm barricade placement before evening rush.',
          created_at: hoursAgo(16),
        },
      ],
      consent_version: 'v1.0-demo-2026-11',
      is_seeded_demo: true,
      created_at: hoursAgo(26),
      updated_at: hoursAgo(16),
    },
    {
      id: 'rep-seed-003',
      tracking_code: 'BBZ-9152-LT18',
      tracking_code_hash: hashTrackingCode('BBZ-9152-LT18'),
      category: 'streetlight',
      description:
        'Three streetlights are not working on the lane behind Palasia police station; complete darkness after 7 PM.',
      preferred_language: 'en',
      location: {
        locality_id: 'palasia',
        locality_name: 'Palasia (New & Old)',
        landmark: 'Lane behind Old Palasia Park',
        coarse_lat: 22.724,
        coarse_lng: 75.884,
        geolocation_used: false,
      },
      triage_suggestion: {
        category_suggestion: 'streetlight',
        summary_suggestion:
          'Streetlight / Public Lighting reported in Palasia: Three consecutive lights off creating dark stretch after 7 PM.',
        missing_information: [],
        priority_suggestion: 'elevated',
        priority_rationale: 'Multiple consecutive poles out on pedestrian lane.',
        duplicate_candidate_ids: [],
        language_detected: 'en',
        confidence: 'high_match',
        provider: 'deterministic-civic-rules-v1',
        fallback_used: true,
        created_at: hoursAgo(48),
      },
      ai_skipped_by_user: false,
      possible_duplicates: [],
      status: 'resolved',
      assigned_department: 'lighting_demo',
      priority: 'elevated',
      resolution_note: 'Demo electrical crew replaced faulty feeder fuse and verified all 3 poles.',
      status_events: [
        {
          id: 'evt-301',
          previous_state: null,
          next_state: 'received',
          actor_id: 'resident-anon',
          actor_role: 'resident',
          resident_message: 'Report submitted by resident.',
          timestamp: hoursAgo(48),
        },
        {
          id: 'evt-302',
          previous_state: 'received',
          next_state: 'under_review',
          actor_id: 'op-indore-01',
          actor_role: 'operator',
          resident_message: 'Verified lighting outage on Palasia feeder line.',
          timestamp: hoursAgo(40),
        },
        {
          id: 'evt-303',
          previous_state: 'under_review',
          next_state: 'assigned',
          actor_id: 'op-indore-01',
          actor_role: 'operator',
          resident_message: 'Assigned to Streetlighting & Electrical (Demo).',
          timestamp: hoursAgo(34),
        },
        {
          id: 'evt-304',
          previous_state: 'assigned',
          next_state: 'in_progress',
          actor_id: 'op-indore-01',
          actor_role: 'operator',
          resident_message: 'Technician inspecting pole junction box.',
          timestamp: hoursAgo(20),
        },
        {
          id: 'evt-305',
          previous_state: 'in_progress',
          next_state: 'resolved',
          actor_id: 'op-indore-01',
          actor_role: 'operator',
          resident_message:
            'Resolved: Demo electrical crew replaced faulty feeder fuse and verified all 3 poles.',
          timestamp: hoursAgo(6),
        },
      ],
      internal_notes: [],
      consent_version: 'v1.0-demo-2026-11',
      is_seeded_demo: true,
      created_at: hoursAgo(48),
      updated_at: hoursAgo(6),
    },
    {
      id: 'rep-seed-004',
      tracking_code: 'BBZ-6204-RW77',
      tracking_code_hash: hashTrackingCode('BBZ-6204-RW77'),
      category: 'waste_sanitation',
      description:
        'Drainage nali near Rajwada market lane is choked with plastic waste causing bad smell.',
      preferred_language: 'en',
      location: {
        locality_id: 'rajwada',
        locality_name: 'Rajwada & Sarafa',
        landmark: 'Near Cloth Market Entrance',
        coarse_lat: 22.718,
        coarse_lng: 75.855,
        geolocation_used: false,
      },
      ai_skipped_by_user: false,
      possible_duplicates: [],
      status: 'received',
      priority: 'elevated',
      status_events: [
        {
          id: 'evt-401',
          previous_state: null,
          next_state: 'received',
          actor_id: 'resident-anon',
          actor_role: 'resident',
          resident_message: 'Report submitted and queued for human review.',
          timestamp: hoursAgo(5),
        },
      ],
      internal_notes: [],
      consent_version: 'v1.0-demo-2026-11',
      is_seeded_demo: true,
      created_at: hoursAgo(5),
      updated_at: hoursAgo(5),
    },
    {
      id: 'rep-seed-005',
      tracking_code: 'BBZ-3318-SN51',
      tracking_code_hash: hashTrackingCode('BBZ-3318-SN51'),
      category: 'road_damage',
      description:
        'Sudama Nagar Sector D road pe cable digging ke baad mitti nahi bhari, bikes slip ho rahi hain.',
      preferred_language: 'en',
      location: {
        locality_id: 'sudama_nagar',
        locality_name: 'Sudama Nagar',
        landmark: 'Sector D Main Lane',
        coarse_lat: 22.696,
        coarse_lng: 75.833,
        geolocation_used: false,
      },
      ai_skipped_by_user: false,
      possible_duplicates: [],
      status: 'under_review',
      priority: 'urgent_safety',
      status_events: [
        {
          id: 'evt-501',
          previous_state: null,
          next_state: 'received',
          actor_id: 'resident-anon',
          actor_role: 'resident',
          resident_message: 'Report submitted by resident.',
          timestamp: hoursAgo(11),
        },
        {
          id: 'evt-502',
          previous_state: 'received',
          next_state: 'under_review',
          actor_id: 'op-indore-01',
          actor_role: 'operator',
          resident_message: 'Under review by Roads & Infrastructure desk.',
          timestamp: hoursAgo(8),
        },
      ],
      internal_notes: [],
      consent_version: 'v1.0-demo-2026-11',
      is_seeded_demo: true,
      created_at: hoursAgo(11),
      updated_at: hoursAgo(8),
    },
    {
      id: 'rep-seed-006',
      tracking_code: 'BBZ-8841-NP09',
      tracking_code_hash: hashTrackingCode('BBZ-8841-NP09'),
      category: 'streetlight',
      description: 'Nipania ring road service lane light pole flickering continuously.',
      preferred_language: 'en',
      location: {
        locality_id: 'nipania',
        locality_name: 'Nipania',
        landmark: 'Service Lane near Sai Mandir',
        coarse_lat: 22.768,
        coarse_lng: 75.913,
        geolocation_used: false,
      },
      ai_skipped_by_user: true,
      possible_duplicates: [],
      status: 'resolved',
      assigned_department: 'lighting_demo',
      priority: 'standard',
      resolution_note: 'LED driver module replaced in demo maintenance run.',
      status_events: [
        {
          id: 'evt-601',
          previous_state: null,
          next_state: 'received',
          actor_id: 'resident-anon',
          actor_role: 'resident',
          resident_message: 'Report submitted by resident.',
          timestamp: hoursAgo(72),
        },
        {
          id: 'evt-602',
          previous_state: 'received',
          next_state: 'resolved',
          actor_id: 'op-indore-02',
          actor_role: 'operator',
          resident_message: 'Resolved: LED driver module replaced in demo maintenance run.',
          timestamp: hoursAgo(30),
        },
      ],
      internal_notes: [],
      consent_version: 'v1.0-demo-2026-11',
      is_seeded_demo: true,
      created_at: hoursAgo(72),
      updated_at: hoursAgo(30),
    },
  ];

  return {
    reports: seededReports,
    audit_events: [
      {
        id: 'aud-seed-001',
        action: 'SEED_DEMO_DATASET',
        actor_id: 'system',
        actor_role: 'system',
        outcome: 'success',
        timestamp: hoursAgo(72),
      },
    ],
  };
}

let neonInitialized = false;

async function ensureNeonSchema() {
  const url = getNeonUrl();
  if (!url) return null;
  const sql = neon(url);

  if (!neonInitialized) {
    await sql`
      CREATE TABLE IF NOT EXISTS bharatbiz_reports (
        id TEXT PRIMARY KEY,
        tracking_code_hash TEXT UNIQUE NOT NULL,
        status TEXT NOT NULL,
        category TEXT NOT NULL,
        locality_id TEXT NOT NULL,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS bharatbiz_audit_events (
        id TEXT PRIMARY KEY,
        action TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        actor_role TEXT NOT NULL,
        target_id TEXT,
        outcome TEXT NOT NULL,
        timestamp TIMESTAMPTZ NOT NULL
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS bharatbiz_operators (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        assigned_locality_id TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        active BOOLEAN NOT NULL DEFAULT TRUE,
        created_by TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS bharatbiz_password_otps (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        otp_hash TEXT NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        used BOOLEAN NOT NULL DEFAULT FALSE
      )
    `;

    const existing = await sql`SELECT COUNT(*)::int AS cnt FROM bharatbiz_reports`;
    const count = existing[0]?.cnt ?? 0;
    if (count === 0) {
      const seeded = createSeededDatabase();
      for (const r of seeded.reports) {
        await sql`
          INSERT INTO bharatbiz_reports (id, tracking_code_hash, status, category, locality_id, data, created_at, updated_at)
          VALUES (${r.id}, ${r.tracking_code_hash}, ${r.status}, ${r.category}, ${r.location.locality_id}, ${JSON.stringify(r)}::jsonb, ${r.created_at}::timestamptz, ${r.updated_at}::timestamptz)
          ON CONFLICT (id) DO NOTHING
        `;
      }
      for (const a of seeded.audit_events) {
        await sql`
          INSERT INTO bharatbiz_audit_events (id, action, actor_id, actor_role, target_id, outcome, timestamp)
          VALUES (${a.id}, ${a.action}, ${a.actor_id}, ${a.actor_role}, ${a.target_id || null}, ${a.outcome}, ${a.timestamp}::timestamptz)
          ON CONFLICT (id) DO NOTHING
        `;
      }
    }
    neonInitialized = true;
  }

  return sql;
}

function ensureLocalDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createSeededDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    if (!Array.isArray(parsed.reports)) throw new Error('Invalid DB');
    return parsed;
  } catch {
    const initial = createSeededDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

function saveLocalDb(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_FILE);
}

export async function listAllReports(): Promise<ReportRecord[]> {
  const sql = await ensureNeonSchema();
  if (sql) {
    const rows = await sql`SELECT data FROM bharatbiz_reports ORDER BY created_at DESC`;
    return rows.map((row) => row.data as ReportRecord);
  }
  const db = ensureLocalDb();
  return [...db.reports].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function findReportById(id: string): Promise<ReportRecord | null> {
  const sql = await ensureNeonSchema();
  if (sql) {
    const rows = await sql`SELECT data FROM bharatbiz_reports WHERE id = ${id} LIMIT 1`;
    return (rows[0]?.data as ReportRecord) || null;
  }
  const db = ensureLocalDb();
  return db.reports.find((r) => r.id === id) || null;
}

export async function findReportByTrackingCode(code: string): Promise<ReportRecord | null> {
  const targetHash = hashTrackingCode(code);
  const sql = await ensureNeonSchema();
  if (sql) {
    const rows =
      await sql`SELECT data FROM bharatbiz_reports WHERE tracking_code_hash = ${targetHash} LIMIT 1`;
    return (rows[0]?.data as ReportRecord) || null;
  }
  const db = ensureLocalDb();
  return db.reports.find((r) => r.tracking_code_hash === targetHash) || null;
}

export async function createReportRecord(record: ReportRecord): Promise<ReportRecord> {
  const sql = await ensureNeonSchema();
  const auditTs = new Date().toISOString();
  if (sql) {
    await sql`
      INSERT INTO bharatbiz_reports (id, tracking_code_hash, status, category, locality_id, data, created_at, updated_at)
      VALUES (${record.id}, ${record.tracking_code_hash}, ${record.status}, ${record.category}, ${record.location.locality_id}, ${JSON.stringify(record)}::jsonb, ${record.created_at}::timestamptz, ${record.updated_at}::timestamptz)
    `;
    await sql`
      INSERT INTO bharatbiz_audit_events (id, action, actor_id, actor_role, target_id, outcome, timestamp)
      VALUES (${`aud-${Date.now()}`}, 'REPORT_CREATED', 'resident-anon', 'public', ${record.id}, 'success', ${auditTs}::timestamptz)
    `;
    return record;
  }

  const db = ensureLocalDb();
  db.reports.unshift(record);
  db.audit_events.unshift({
    id: `aud-${Date.now()}`,
    action: 'REPORT_CREATED',
    actor_id: 'resident-anon',
    actor_role: 'public',
    target_id: record.id,
    outcome: 'success',
    timestamp: auditTs,
  });
  saveLocalDb(db);
  return record;
}

export async function updateReportRecord(
  id: string,
  updater: (existing: ReportRecord) => ReportRecord,
  audit?: Omit<AuditEvent, 'id' | 'timestamp'>
): Promise<ReportRecord | null> {
  const sql = await ensureNeonSchema();
  if (sql) {
    const existing = await findReportById(id);
    if (!existing) return null;
    const updated = updater(existing);
    await sql`
      UPDATE bharatbiz_reports
      SET status = ${updated.status},
          category = ${updated.category},
          data = ${JSON.stringify(updated)}::jsonb,
          updated_at = ${updated.updated_at}::timestamptz
      WHERE id = ${id}
    `;
    if (audit) {
      const aid = `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const ats = new Date().toISOString();
      await sql`
        INSERT INTO bharatbiz_audit_events (id, action, actor_id, actor_role, target_id, outcome, timestamp)
        VALUES (${aid}, ${audit.action}, ${audit.actor_id}, ${audit.actor_role}, ${audit.target_id || null}, ${audit.outcome}, ${ats}::timestamptz)
      `;
    }
    return updated;
  }

  const db = ensureLocalDb();
  const idx = db.reports.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  const updated = updater(db.reports[idx]);
  db.reports[idx] = updated;
  if (audit) {
    db.audit_events.unshift({
      ...audit,
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    });
  }
  saveLocalDb(db);
  return updated;
}

export async function logAuditEvent(
  event: Omit<AuditEvent, 'id' | 'timestamp'>
): Promise<void> {
  const aid = `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const ats = new Date().toISOString();
  const sql = await ensureNeonSchema();
  if (sql) {
    await sql`
      INSERT INTO bharatbiz_audit_events (id, action, actor_id, actor_role, target_id, outcome, timestamp)
      VALUES (${aid}, ${event.action}, ${event.actor_id}, ${event.actor_role}, ${event.target_id || null}, ${event.outcome}, ${ats}::timestamptz)
    `;
    return;
  }

  const db = ensureLocalDb();
  db.audit_events.unshift({ ...event, id: aid, timestamp: ats });
  db.audit_events = db.audit_events.slice(0, 200);
  saveLocalDb(db);
}

export async function listAuditEvents(limit = 40): Promise<AuditEvent[]> {
  const sql = await ensureNeonSchema();
  if (sql) {
    const rows =
      await sql`SELECT id, action, actor_id, actor_role, target_id, outcome, timestamp FROM bharatbiz_audit_events ORDER BY timestamp DESC LIMIT ${limit}`;
    return rows.map((r) => ({
      id: r.id as string,
      action: r.action as string,
      actor_id: r.actor_id as string,
      actor_role: r.actor_role as 'operator' | 'system' | 'public',
      target_id: (r.target_id as string) || undefined,
      outcome: r.outcome as 'success' | 'failure' | 'blocked',
      timestamp: new Date(r.timestamp as string).toISOString(),
    }));
  }
  const db = ensureLocalDb();
  return [...db.audit_events].slice(0, limit);
}

export async function listOperators(): Promise<OperatorAccount[]> {
  const sql = await ensureNeonSchema();
  if (sql) {
    const rows =
      await sql`SELECT id, username, name, role, assigned_locality_id, password_hash, active, created_by, created_at FROM bharatbiz_operators ORDER BY created_at DESC`;
    return rows.map((r) => ({
      id: r.id as string,
      username: r.username as string,
      name: r.name as string,
      role: r.role as StaffRole,
      assigned_locality_id: r.assigned_locality_id as string,
      password_hash: r.password_hash as string,
      active: Boolean(r.active),
      created_by: r.created_by as string,
      created_at: new Date(r.created_at as string).toISOString(),
    }));
  }
  const db = ensureLocalDb();
  return [...(db.operators || [])];
}

export async function findOperatorByUsername(
  username: string
): Promise<OperatorAccount | null> {
  const clean = username.trim().toLowerCase();
  const sql = await ensureNeonSchema();
  if (sql) {
    const rows =
      await sql`SELECT id, username, name, role, assigned_locality_id, password_hash, active, created_by, created_at FROM bharatbiz_operators WHERE LOWER(username) = ${clean} LIMIT 1`;
    if (rows.length === 0) return null;
    const r = rows[0];
    return {
      id: r.id as string,
      username: r.username as string,
      name: r.name as string,
      role: r.role as StaffRole,
      assigned_locality_id: r.assigned_locality_id as string,
      password_hash: r.password_hash as string,
      active: Boolean(r.active),
      created_by: r.created_by as string,
      created_at: new Date(r.created_at as string).toISOString(),
    };
  }
  const db = ensureLocalDb();
  return (db.operators || []).find((o) => o.username.toLowerCase() === clean) || null;
}

export async function createOperatorAccount(
  account: OperatorAccount
): Promise<OperatorAccount> {
  const sql = await ensureNeonSchema();
  if (sql) {
    await sql`
      INSERT INTO bharatbiz_operators (id, username, name, role, assigned_locality_id, password_hash, active, created_by, created_at)
      VALUES (${account.id}, ${account.username.toLowerCase()}, ${account.name}, ${account.role}, ${account.assigned_locality_id}, ${account.password_hash}, ${account.active}, ${account.created_by}, ${account.created_at}::timestamptz)
    `;
    return account;
  }
  const db = ensureLocalDb();
  db.operators = [account, ...(db.operators || [])];
  saveLocalDb(db);
  return account;
}

export async function setOperatorActiveStatus(
  id: string,
  active: boolean
): Promise<OperatorAccount | null> {
  const sql = await ensureNeonSchema();
  if (sql) {
    const rows = await sql`
      UPDATE bharatbiz_operators
      SET active = ${active}
      WHERE id = ${id}
      RETURNING id, username, name, role, assigned_locality_id, password_hash, active, created_by, created_at
    `;
    if (rows.length === 0) return null;
    const r = rows[0];
    return {
      id: r.id as string,
      username: r.username as string,
      name: r.name as string,
      role: r.role as StaffRole,
      assigned_locality_id: r.assigned_locality_id as string,
      password_hash: r.password_hash as string,
      active: Boolean(r.active),
      created_by: r.created_by as string,
      created_at: new Date(r.created_at as string).toISOString(),
    };
  }
  const db = ensureLocalDb();
  const list = db.operators || [];
  const idx = list.findIndex((o) => o.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], active };
  db.operators = list;
  saveLocalDb(db);
  return list[idx];
}

export async function deleteOperatorAccount(id: string): Promise<boolean> {
  const sql = await ensureNeonSchema();
  if (sql) {
    const rows = await sql`
      DELETE FROM bharatbiz_operators
      WHERE id = ${id}
      RETURNING id
    `;
    return rows.length > 0;
  }
  const db = ensureLocalDb();
  const list = db.operators || [];
  const next = list.filter((o) => o.id !== id);
  if (next.length === list.length) return false;
  db.operators = next;
  saveLocalDb(db);
  return true;
}

export async function updateOperatorPasswordHash(
  username: string,
  newPasswordHash: string
): Promise<boolean> {
  const clean = username.trim().toLowerCase();
  const sql = await ensureNeonSchema();
  if (sql) {
    const rows = await sql`
      UPDATE bharatbiz_operators
      SET password_hash = ${newPasswordHash}
      WHERE LOWER(username) = ${clean}
      RETURNING id
    `;
    return rows.length > 0;
  }
  const db = ensureLocalDb();
  const list = db.operators || [];
  const idx = list.findIndex((o) => o.username.toLowerCase() === clean);
  if (idx === -1) return false;
  list[idx] = { ...list[idx], password_hash: newPasswordHash };
  db.operators = list;
  saveLocalDb(db);
  return true;
}

export async function savePasswordOtp(record: PasswordOtpRecord): Promise<void> {
  const sql = await ensureNeonSchema();
  if (sql) {
    await sql`
      INSERT INTO bharatbiz_password_otps (id, username, otp_hash, expires_at, used)
      VALUES (${record.id}, ${record.username.toLowerCase()}, ${record.otp_hash}, ${record.expires_at}::timestamptz, ${record.used})
    `;
    return;
  }
  const db = ensureLocalDb();
  db.password_otps = [record, ...(db.password_otps || [])].slice(0, 100);
  saveLocalDb(db);
}

export async function verifyAndConsumePasswordOtp(
  username: string,
  otpHash: string
): Promise<boolean> {
  const clean = username.trim().toLowerCase();
  const nowIso = new Date().toISOString();
  const sql = await ensureNeonSchema();
  if (sql) {
    const rows = await sql`
      SELECT id FROM bharatbiz_password_otps
      WHERE LOWER(username) = ${clean}
        AND otp_hash = ${otpHash}
        AND used = FALSE
        AND expires_at > ${nowIso}::timestamptz
      ORDER BY expires_at DESC
      LIMIT 1
    `;
    if (rows.length === 0) return false;
    await sql`UPDATE bharatbiz_password_otps SET used = TRUE WHERE id = ${rows[0].id}`;
    return true;
  }
  const db = ensureLocalDb();
  const otps = db.password_otps || [];
  const idx = otps.findIndex(
    (o) =>
      o.username.toLowerCase() === clean &&
      o.otp_hash === otpHash &&
      !o.used &&
      new Date(o.expires_at).getTime() > Date.now()
  );
  if (idx === -1) return false;
  otps[idx] = { ...otps[idx], used: true };
  db.password_otps = otps;
  saveLocalDb(db);
  return true;
}

export function toPublicProjection(report: ReportRecord): PublicTrackingProjection {
  return {
    tracking_code: report.tracking_code,
    category: report.category,
    description: report.description,
    coarse_locality: report.location.locality_name,
    landmark: report.location.landmark,
    status: report.status,
    assigned_department_label: report.assigned_department
      ? DEMO_DEPARTMENTS[report.assigned_department]?.label_en
      : undefined,
    priority_label: PRIORITY_LABELS[report.priority].en,
    ai_summary_suggestion: report.ai_skipped_by_user
      ? undefined
      : report.triage_suggestion?.summary_suggestion,
    status_timeline: report.status_events.map((e) => ({
      id: e.id,
      previous_state: e.previous_state,
      next_state: e.next_state,
      resident_message: e.resident_message,
      timestamp: e.timestamp,
    })),
    resolution_note: report.resolution_note,
    created_at: report.created_at,
    updated_at: report.updated_at,
    is_demo_record: report.is_seeded_demo,
  };
}

export async function computeOverviewMetrics(): Promise<OverviewMetrics> {
  const reports = await listAllReports();

  const by_category = {
    road_damage: 0,
    waste_sanitation: 0,
    streetlight: 0,
  };

  const by_status = {
    received: 0,
    under_review: 0,
    assigned: 0,
    in_progress: 0,
    resolved: 0,
    needs_more_information: 0,
    unable_to_proceed: 0,
  };

  const localityMap = new Map<
    string,
    {
      locality_id: string;
      locality_name: string;
      coarse_lat: number;
      coarse_lng: number;
      count: number;
      open_count: number;
      resolved_count: number;
    }
  >();

  for (const loc of INDORE_LOCALITIES) {
    localityMap.set(loc.id, {
      locality_id: loc.id,
      locality_name: loc.name_en,
      coarse_lat: loc.coarse_lat,
      coarse_lng: loc.coarse_lng,
      count: 0,
      open_count: 0,
      resolved_count: 0,
    });
  }

  for (const r of reports) {
    by_category[r.category] = (by_category[r.category] || 0) + 1;
    by_status[r.status] = (by_status[r.status] || 0) + 1;

    const entry = localityMap.get(r.location.locality_id);
    if (entry) {
      entry.count += 1;
      if (r.status === 'resolved' || r.status === 'unable_to_proceed') {
        entry.resolved_count += 1;
      } else {
        entry.open_count += 1;
      }
    }
  }

  const dayBuckets = new Map<string, number>();
  for (let i = 3; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 3600 * 1000);
    const label = d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
    dayBuckets.set(label, 0);
  }
  for (const r of reports) {
    const label = new Date(r.created_at).toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
    });
    if (dayBuckets.has(label)) {
      dayBuckets.set(label, (dayBuckets.get(label) || 0) + 1);
    }
  }

  return {
    total_reports: reports.length,
    by_category,
    by_status,
    by_locality: Array.from(localityMap.values()).filter((l) => l.count > 0),
    recent_trend: Array.from(dayBuckets.entries()).map(([label, count]) => ({
      label,
      count,
    })),
    is_sample_demo_data: true,
    generated_at: new Date().toISOString(),
  };
}
