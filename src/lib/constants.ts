import { DemoDepartmentId, IssueCategory, PriorityLevel, TicketStatus } from './types';

export interface LocalityOption {
  id: string;
  name_en: string;
  name_hi: string;
  zone_label: string;
  coarse_lat: number;
  coarse_lng: number;
}

export const INDORE_LOCALITIES: LocalityOption[] = [
  { id: 'vijay_nagar', name_en: 'Vijay Nagar', name_hi: 'विजय नगर', zone_label: 'Zone East / Scheme 54', coarse_lat: 22.753, coarse_lng: 75.894 },
  { id: 'palasia', name_en: 'Palasia (New & Old)', name_hi: 'पलासिया', zone_label: 'Zone Central', coarse_lat: 22.724, coarse_lng: 75.884 },
  { id: 'rajwada', name_en: 'Rajwada & Sarafa', name_hi: 'राजवाड़ा एवं सराफा', zone_label: 'Zone Heritage Core', coarse_lat: 22.718, coarse_lng: 75.855 },
  { id: 'bhawarkuan', name_en: 'Bhawarkuan Square', name_hi: 'भंवरकुआं चौराहा', zone_label: 'Zone South', coarse_lat: 22.692, coarse_lng: 75.868 },
  { id: 'sudama_nagar', name_en: 'Sudama Nagar', name_hi: 'सुदामा नगर', zone_label: 'Zone West', coarse_lat: 22.696, coarse_lng: 75.833 },
  { id: 'geeta_bhawan', name_en: 'Geeta Bhawan', name_hi: 'गीता भवन', zone_label: 'Zone Central', coarse_lat: 22.716, coarse_lng: 75.881 },
  { id: 'sapna_sangeeta', name_en: 'Sapna Sangeeta Road', name_hi: 'सपना संगीता रोड', zone_label: 'Zone Central-South', coarse_lat: 22.704, coarse_lng: 75.871 },
  { id: 'nipania', name_en: 'Nipania', name_hi: 'निपानिया', zone_label: 'Zone North-East', coarse_lat: 22.768, coarse_lng: 75.913 },
  { id: 'mahalaxmi_nagar', name_en: 'Mahalaxmi Nagar', name_hi: 'महालक्ष्मी नगर', zone_label: 'Zone East', coarse_lat: 22.755, coarse_lng: 75.908 },
  { id: 'rau', name_en: 'Rau', name_hi: 'राऊ', zone_label: 'Zone South-West', coarse_lat: 22.641, coarse_lng: 75.804 },
  { id: 'lig_patnipura', name_en: 'LIG & Patnipura', name_hi: 'एलआईजी एवं पाटनीपुरा', zone_label: 'Zone North-Central', coarse_lat: 22.739, coarse_lng: 75.889 },
  { id: 'khajrana', name_en: 'Khajrana', name_hi: 'खजराना', zone_label: 'Zone East', coarse_lat: 22.729, coarse_lng: 75.906 },
  { id: 'bengali_square', name_en: 'Bengali Square', name_hi: 'बंगाली चौराहा', zone_label: 'Zone East', coarse_lat: 22.715, coarse_lng: 75.912 },
  { id: 'tilak_nagar', name_en: 'Tilak Nagar & Saket', name_hi: 'तिलक नगर एवं साकेत', zone_label: 'Zone Central-East', coarse_lat: 22.721, coarse_lng: 75.896 },
  { id: 'pipliyahana', name_en: 'Pipliyahana', name_hi: 'पिपलियाहाना', zone_label: 'Zone South-East', coarse_lat: 22.703, coarse_lng: 75.902 },
  { id: 'navlakha', name_en: 'Navlakha & Teen Imli', name_hi: 'नवलखा एवं तीन इमली', zone_label: 'Zone South-East', coarse_lat: 22.699, coarse_lng: 75.882 },
  { id: 'annapurna', name_en: 'Annapurna & Usha Nagar', name_hi: 'अन्नपूर्णा एवं उषा नगर', zone_label: 'Zone South-West', coarse_lat: 22.693, coarse_lng: 75.845 },
  { id: 'malharganj', name_en: 'Malharganj & Chhatribagh', name_hi: 'मल्हारगंज एवं छत्रीबाग', zone_label: 'Zone West-Core', coarse_lat: 22.717, coarse_lng: 75.842 },
  { id: 'aerodrome', name_en: 'Aerodrome & Airport Road', name_hi: 'एरोड्रम एवं एयरपोर्ट रोड', zone_label: 'Zone North-West', coarse_lat: 22.728, coarse_lng: 75.814 },
  { id: 'banganga', name_en: 'Banganga & Pardesipura', name_hi: 'बाणगंगा एवं परदेशीपुरा', zone_label: 'Zone North', coarse_lat: 22.748, coarse_lng: 75.857 },
  { id: 'super_corridor', name_en: 'MR-10 & Super Corridor', name_hi: 'एमआर-10 एवं सुपर कॉरिडोर', zone_label: 'Zone North-West', coarse_lat: 22.773, coarse_lng: 75.839 },
  { id: 'lasudia', name_en: 'Lasudia & Dewas Naka', name_hi: 'लसूड़िया एवं देवास नाका', zone_label: 'Zone North-East', coarse_lat: 22.779, coarse_lng: 75.907 },
  { id: 'silicon_city', name_en: 'Silicon City & Rajendra Nagar', name_hi: 'सिलिकॉन सिटी एवं राजेंद्र नगर', zone_label: 'Zone South-West', coarse_lat: 22.668, coarse_lng: 75.826 },
  { id: 'bicholi_mardana', name_en: 'Bicholi Mardana', name_hi: 'बिचौली मर्दाना', zone_label: 'Zone South-East', coarse_lat: 22.695, coarse_lng: 75.925 },
];

export const STAFF_ROLE_LABELS: Record<
  'municipal_head' | 'field_operator' | 'inspector',
  { label: string; permissionsSummary: string }
> = {
  municipal_head: {
    label: 'Municipal Head (Area Supervisor)',
    permissionsSummary:
      'Can review, route, assign teams, update status, and resolve/close cases in their assigned area only.',
  },
  field_operator: {
    label: 'Field Operator (Triage & Execution)',
    permissionsSummary:
      'Can review, assign, and advance active cases in their assigned area (cannot reopen or reject cases).',
  },
  inspector: {
    label: 'Area Inspector (Verify & Notes Only)',
    permissionsSummary:
      'Can inspect cases, view exact GPS, and add staff notes in their assigned area (cannot change ticket status).',
  },
};

export const ISSUE_CATEGORIES: Record<
  IssueCategory,
  {
    id: IssueCategory;
    label_en: string;
    label_hi: string;
    desc_en: string;
    desc_hi: string;
    examples_en: string;
    examples_hi: string;
  }
> = {
  road_damage: {
    id: 'road_damage',
    label_en: 'Road Damage',
    label_hi: 'सड़क की क्षति',
    desc_en: 'Potholes, broken pavement, open trench, or waterlogged road surface.',
    desc_hi: 'गड्ढे, टूटी सड़क, खुला गड्ढा या सड़क पर जलभराव।',
    examples_en: 'e.g., Deep pothole near bus stop causing two-wheeler skids',
    examples_hi: 'उदाहरण: बस स्टॉप के पास गहरा गड्ढा जिससे दोपहिया फिसल रहे हैं',
  },
  waste_sanitation: {
    id: 'waste_sanitation',
    label_en: 'Waste / Sanitation',
    label_hi: 'कचरा / स्वच्छता',
    desc_en: 'Overflowing bin, uncollected garbage point, blocked drain, or street litter.',
    desc_hi: 'भरा हुआ कचरा डिब्बा, कचरा न उठना, बंद नाली या सड़क पर गंदगी।',
    examples_en: 'e.g., Corner dustbin overflowing for 2 days near vegetable market',
    examples_hi: 'उदाहरण: सब्जी मंडी के पास 2 दिनों से कचरा पेटी भरकर बाहर गिर रही है',
  },
  streetlight: {
    id: 'streetlight',
    label_en: 'Streetlight / Public Lighting',
    label_hi: 'स्ट्रीटलाइट / सार्वजनिक रोशनी',
    desc_en: 'Non-working streetlamp, flickering pole, or dark pedestrian stretch.',
    desc_hi: 'खराब स्ट्रीटलाइट, टिमटिमाता खंभा या पैदल मार्ग पर अंधेरा।',
    examples_en: 'e.g., Three consecutive poles dark near school gate after 7 PM',
    examples_hi: 'उदाहरण: स्कूल गेट के पास शाम 7 बजे के बाद तीन खंभों की लाइट बंद है',
  },
};

export const DEMO_DEPARTMENTS: Record<
  DemoDepartmentId,
  { id: DemoDepartmentId; label_en: string; label_hi: string }
> = {
  sanitation_demo: {
    id: 'sanitation_demo',
    label_en: 'Sanitation & Solid Waste (Demo)',
    label_hi: 'स्वच्छता एवं ठोस अपशिष्ट (डेमो)',
  },
  roads_demo: {
    id: 'roads_demo',
    label_en: 'Roads & Infrastructure (Demo)',
    label_hi: 'सड़क एवं बुनियादी ढांचा (डेमो)',
  },
  lighting_demo: {
    id: 'lighting_demo',
    label_en: 'Streetlighting & Electrical (Demo)',
    label_hi: 'स्ट्रीटलाइट एवं विद्युत (डेमो)',
  },
};

export const STATUS_META: Record<
  TicketStatus,
  {
    id: TicketStatus;
    label_en: string;
    label_hi: string;
    badgeClass: string;
    stepOrder: number;
  }
> = {
  received: {
    id: 'received',
    label_en: 'Received',
    label_hi: 'प्राप्त हुआ',
    badgeClass: 'bg-stone-100 text-stone-800 border-stone-300',
    stepOrder: 1,
  },
  under_review: {
    id: 'under_review',
    label_en: 'Under review',
    label_hi: 'समीक्षाधीन',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
    stepOrder: 2,
  },
  assigned: {
    id: 'assigned',
    label_en: 'Assigned',
    label_hi: 'टीम को सौंपा गया',
    badgeClass: 'bg-yellow-100 text-amber-950 border-amber-400',
    stepOrder: 3,
  },
  in_progress: {
    id: 'in_progress',
    label_en: 'In progress',
    label_hi: 'कार्य प्रगति पर',
    badgeClass: 'bg-orange-100 text-orange-950 border-orange-300',
    stepOrder: 4,
  },
  resolved: {
    id: 'resolved',
    label_en: 'Resolved',
    label_hi: 'समाधान हो गया',
    badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-300',
    stepOrder: 5,
  },
  needs_more_information: {
    id: 'needs_more_information',
    label_en: 'Needs more info',
    label_hi: 'अतिरिक्त जानकारी आवश्यक',
    badgeClass: 'bg-yellow-50 text-yellow-900 border-yellow-300',
    stepOrder: 2,
  },
  unable_to_proceed: {
    id: 'unable_to_proceed',
    label_en: 'Unable to proceed',
    label_hi: 'आगे बढ़ना संभव नहीं',
    badgeClass: 'bg-rose-50 text-rose-900 border-rose-300',
    stepOrder: 5,
  },
};

/**
 * Finite state machine for ticket lifecycle (Section 8).
 * Validated on the server for every transition.
 */
export const ALLOWED_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  received: ['under_review', 'needs_more_information', 'unable_to_proceed'],
  under_review: ['assigned', 'needs_more_information', 'unable_to_proceed'],
  needs_more_information: ['under_review', 'assigned', 'unable_to_proceed'],
  assigned: ['in_progress', 'needs_more_information', 'unable_to_proceed'],
  in_progress: ['resolved', 'needs_more_information', 'unable_to_proceed'],
  resolved: ['under_review'], // Only authorized operator can reopen
  unable_to_proceed: ['under_review'], // Only authorized operator can reopen
};

export const PRIORITY_LABELS: Record<
  PriorityLevel,
  { en: string; hi: string; badgeClass: string }
> = {
  standard: {
    en: 'Standard triage',
    hi: 'सामान्य प्राथमिकता',
    badgeClass: 'bg-stone-100 text-stone-700 border-stone-200',
  },
  elevated: {
    en: 'Elevated — recurring/busy area',
    hi: 'उच्च — व्यस्त क्षेत्र',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  urgent_safety: {
    en: 'Safety hazard flagged (review)',
    hi: 'सुरक्षा जोखिम चिह्नित (समीक्षा)',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};

export const CONSENT_NOTICE_VERSION = 'v1.0-demo-2026-11';
export const MAX_DESCRIPTION_LENGTH = 1000;
export const MIN_DESCRIPTION_LENGTH = 10;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
