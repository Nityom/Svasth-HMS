import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { animate } from 'framer-motion';
import doctorReviews from './data/doctor-reviews.json';
import './svaasth-landing.css';

const LogoOrbit = lazy(() => import('./LogoOrbit'));

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */
const MODULES = [
  {
    key: 'opd',
    code: '01',
    label: 'OPD',
    subtitle: 'Apex Multispeciality · Dr. Rajesh Sharma',
    slots: [
      { id: '01', title: '01 Consult', sub: 'Room 02', free: true, detail: 'Ramesh Kulkarni · Vitals recorded · 10:30 AM', badge: 'In room' },
      { id: '02', title: '02 Vitals', sub: 'Captured', free: true, detail: 'Priya Patil · BP 118/76 · Waiting for consult', badge: 'Next up' },
      { id: '03', title: '03 Walk-in', sub: 'CRX-1041', free: true, detail: 'Suresh Deshpande · Follow-up registered', badge: 'Queued' },
      { id: '04', title: '04 WhatsApp', sub: 'CRX-1042', free: true, detail: 'Anaya Deshmukh · Self-booked via Svaasth Connect', badge: 'Auto-synced' },
      { id: '05', title: '05 Lab rev.', sub: 'Ready', free: true, detail: 'Meena Joshi · CBC report attached to chart', badge: 'Report in' },
      { id: '06', title: 'Slot full', sub: '1:00 PM', free: false, detail: 'Morning OPD break', badge: 'Paused' },
    ],
  },
  {
    key: 'rx',
    code: '02',
    label: 'Digital Rx',
    subtitle: 'Clinical Consultation · Letterhead PDF Engine',
    slots: [
      { id: 'rx1', title: 'Templates', sub: 'Ortho set', free: true, detail: '1-click reusable regimens saved per doctor', badge: 'Configured' },
      { id: 'rx2', title: 'Dosing', sub: '1-0-1 · 5d', free: true, detail: 'Structured frequency, timing & clear patient notes', badge: 'Bilingual' },
      { id: 'rx3', title: 'Print PDF', sub: 'Letterhead', free: true, detail: 'Matches existing hospital stationery or full header', badge: 'A4 / A5' },
      { id: 'rx4', title: 'WhatsApp', sub: 'Instant send', free: true, detail: 'Auto-delivers signed Rx PDF to patient WhatsApp', badge: 'Verified' },
      { id: 'rx5', title: 'History', sub: 'Past Rx', free: true, detail: 'Repeat previous prescriptions with 1 tap', badge: 'Linked' },
      { id: 'rx6', title: 'Draft lock', sub: 'Signed', free: false, detail: 'Signed prescriptions stay audit-protected', badge: 'Locked' },
    ],
  },
  {
    key: 'ipd',
    code: '03',
    label: 'IPD Beds',
    subtitle: 'Ward & Inpatient Board · 16 Active Beds',
    slots: [
      { id: 'b1', title: 'Ward A · 01', sub: 'Occupied', free: true, detail: 'Admitted 05 Dec · Post-op knee recovery notes', badge: 'Day 2' },
      { id: 'b2', title: 'Ward A · 02', sub: 'Available', free: true, detail: 'Sanitized & ready for next inpatient admission', badge: 'Open bed' },
      { id: 'b3', title: 'ICU · 01', sub: 'Monitored', free: true, detail: 'Hourly vitals & nursing chart synced live', badge: 'Active' },
      { id: 'b4', title: 'Case sheet', sub: 'Rounds', free: true, detail: 'Doctor rounds, medication orders & procedures', badge: 'Updated' },
      { id: 'b5', title: 'Discharge', sub: 'Summary', free: true, detail: 'Compiled from admission history & final bill', badge: '1-click' },
      { id: 'b6', title: 'Maint. · 04', sub: 'Offline', free: false, detail: 'Scheduled room upkeep', badge: 'Blocked' },
    ],
  },
  {
    key: 'bill',
    code: '04',
    label: 'Billing',
    subtitle: 'OPD Receipts, Dues & Installment Tracking',
    slots: [
      { id: 'f1', title: 'First visit', sub: '₹400', free: true, detail: 'Configured consultation tariff per specialist', badge: 'OPD fee' },
      { id: 'f2', title: 'Follow-up', sub: '₹200', free: true, detail: 'Automatic 10-day validity window applied', badge: 'Smart rule' },
      { id: 'f3', title: 'UPI / Cash', sub: 'Split pay', free: true, detail: 'Record mixed payment modes in one receipt', badge: 'Reconciled' },
      { id: 'f4', title: 'Installments', sub: 'Dues ledger', free: true, detail: 'Track partial payments across dental/ortho plans', badge: 'Auto-linked' },
      { id: 'f5', title: 'Receipt', sub: 'Print / WA', free: true, detail: 'Instant GST/clinic receipt tied to UHID', badge: 'Delivered' },
      { id: 'f6', title: 'Void lock', sub: 'Audit', free: false, detail: 'Receipt deletion restricted to admin role', badge: 'Protected' },
    ],
  },
] as const;

const DEMO_DAYS = [
  { key: 'mon', dow: 'Mon', date: '08', label: 'Monday 8 December' },
  { key: 'tue', dow: 'Tue', date: '09', label: 'Tuesday 9 December' },
  { key: 'wed', dow: 'Wed', date: '10', label: 'Wednesday 10 December' },
  { key: 'thu', dow: 'Thu', date: '11', label: 'Thursday 11 December' },
  { key: 'fri', dow: 'Fri', date: '12', label: 'Friday 12 December' },
];

const DEMO_TIMES = ['10:00 am', '11:00 am', '12:30 pm', '2:30 pm', '4:00 pm', '5:30 pm'];
const isDemoSlotFree = (dayIndex: number, slotIndex: number) => ((dayIndex * 5 + slotIndex * 3) % 7) !== 0;

const SPECIALTIES = [
  { name: 'Orthopaedics', glyph: 'bone', detail: 'Joint care & implants' },
  { name: 'Women’s Health & ANC', glyph: 'flower', detail: 'Maternity & deliveries' },
  { name: 'Dental & Implants', glyph: 'smile', detail: 'Treatment installments' },
  { name: 'Multi-Specialty OPD', glyph: 'building', detail: 'Tokens & rosters' },
  { name: 'Surgery & Daycare', glyph: 'pulse', detail: 'Pre-op to discharge' },
  { name: 'Paediatrics', glyph: 'heart', detail: 'Growth & immunization' },
  { name: 'Diagnostic Labs', glyph: 'drop', detail: 'Reports on WhatsApp' },
  { name: 'Pharmacy Inventory', glyph: 'box', detail: 'Live batch tracking' },
] as const;

const PLATFORM_BENTO = [
  {
    t: 'A calmer OPD',
    d: 'Run live token queues, register patients in seconds with UHIDs, and keep pre-consult vitals ready before every visit.',
    icon: 'calendar',
    wide: true,
    tags: ['Token queue', 'UHID intake', 'Vitals'],
  },
  {
    t: 'Autosave clinical notes',
    d: 'Keep patient vitals, history and findings saved automatically as your doctors type.',
    icon: 'save',
  },
  {
    t: 'Digital prescriptions',
    d: 'Generate clean prescriptions with reusable medicine templates aligned to your hospital letterhead.',
    icon: 'rx',
  },
  {
    t: 'Medicine inventory',
    d: 'Track clinic stock, batch quantities and dispensing alongside daily patient consultations.',
    icon: 'box',
  },
  {
    t: 'Billing & installments',
    d: 'Manage consultation fees, 10-day follow-up rules, partial payments, dues and UPI receipts.',
    icon: 'bill',
  },
  {
    t: 'Every bed, in view',
    d: 'Track inpatient admissions, live ward occupancy, daily nursing sheets and instant discharge summaries in one place.',
    icon: 'bed',
    wide: true,
    tags: ['Ward board', 'Case sheets', 'Discharge'],
  },
] as const;

const JOURNEY_STEPS = [
  {
    k: 'Register',
    t: 'Patient arrives, profile created once.',
    d: 'Reception captures details in seconds or receives a WhatsApp booking directly. Every patient gets a clean UHID that links visits, vitals, bills and history together.',
    tag: 'Token #04 · CRX-1042',
  },
  {
    k: 'Consult',
    t: 'Unhurried workspace built for the doctor.',
    d: 'No hunting across folders or sticky notes. Vitals recorded at the desk appear beside past visit history and configurable clinical templates.',
    tag: 'In Room 02 · Dr. Sharma',
  },
  {
    k: 'Prescribe',
    t: 'Clinical notes become a clear letterhead Rx.',
    d: 'Select common medicines from your clinic catalog with structured dosing. Print directly on your pre-printed stationery or deliver the PDF straight to WhatsApp.',
    tag: 'PDF Ready · WhatsApp',
  },
  {
    k: 'Overview',
    t: 'The whole clinic day, clearly in view.',
    d: 'Follow OPD wait flow, ward beds, pharmacy stock, collected receipts and pending dues in one quiet live overview — configured to your specialty.',
    tag: '+18% daily clarity',
  },
] as const;

type Prim = { x: number; y: number; w: number; h: number; r: number; bg: string; o?: number };
const MORPH: Prim[][] = [
  // 0 Register: mobile/tablet intake card with token selection
  [
    { x: 145, y: 38, w: 230, h: 404, r: 36, bg: '#FFFFFF' },
    { x: 170, y: 92, w: 180, h: 60, r: 16, bg: '#EAF4EE' },
    { x: 170, y: 166, w: 84, h: 54, r: 18, bg: '#F2F6F4' },
    { x: 266, y: 166, w: 84, h: 54, r: 18, bg: '#176E56' },
    { x: 170, y: 232, w: 84, h: 54, r: 18, bg: '#F2F6F4' },
    { x: 266, y: 232, w: 84, h: 54, r: 18, bg: '#F2F6F4' },
    { x: 170, y: 368, w: 180, h: 48, r: 24, bg: '#163D35' },
  ],
  // 1 Consult: wide clinical console with vitals, active queue & templates
  [
    { x: 38, y: 66, w: 444, h: 342, r: 32, bg: '#FFFFFF' },
    { x: 56, y: 112, w: 408, h: 224, r: 22, bg: '#DCECE3' },
    { x: 72, y: 128, w: 182, h: 192, r: 18, bg: '#FFFFFF' },
    { x: 268, y: 128, w: 180, h: 92, r: 16, bg: '#176E56' },
    { x: 268, y: 230, w: 180, h: 90, r: 16, bg: '#EAF4EE' },
    { x: 56, y: 348, w: 164, h: 42, r: 21, bg: '#EAF4EE' },
    { x: 294, y: 348, w: 170, h: 42, r: 21, bg: '#163D35' },
  ],
  // 2 Prescribe: hospital letterhead Rx document (Cortex Hospital PDF reference)
  [
    { x: 108, y: 38, w: 304, h: 404, r: 28, bg: '#FFFFFF' },
    { x: 130, y: 56, w: 164, h: 32, r: 12, bg: '#163D35' },
    { x: 130, y: 136, w: 28, h: 28, r: 14, bg: '#176E56' },
    { x: 168, y: 128, w: 222, h: 48, r: 14, bg: '#EAF4EE' },
    { x: 130, y: 196, w: 28, h: 28, r: 14, bg: '#176E56' },
    { x: 168, y: 188, w: 222, h: 48, r: 14, bg: '#EAF4EE' },
    { x: 130, y: 250, w: 260, h: 166, r: 20, bg: '#F3D3BC' },
  ],
  // 3 Overview: hospital analytics & connected KPIs (demo-video workspace reference)
  [
    { x: 56, y: 58, w: 408, h: 364, r: 36, bg: '#FFFFFF' },
    { x: 82, y: 102, w: 230, h: 82, r: 20, bg: '#EAF4EE' },
    { x: 324, y: 102, w: 114, h: 82, r: 20, bg: '#176E56' },
    { x: 82, y: 196, w: 112, h: 82, r: 18, bg: '#F2F6F4' },
    { x: 206, y: 196, w: 112, h: 82, r: 18, bg: '#F2F6F4' },
    { x: 330, y: 196, w: 108, h: 82, r: 18, bg: '#F3D3BC' },
    { x: 82, y: 292, w: 356, h: 106, r: 24, bg: '#163D35' },
  ],
];

const OUTCOME_STATS = [
  { v: 24, suffix: ' hrs', label: 'To launch your white-label clinic workspace', dec: 0 },
  { v: 65, suffix: '%', label: 'Fewer missed appointments with WhatsApp reminders', dec: 0 },
  { v: 30, suffix: ' sec', label: 'Average booking & token creation time', dec: 0 },
  { v: 100, suffix: '%', label: 'Isolated cloud database dedicated to your hospital', dec: 0 },
];

const PLANS = [
  {
    name: 'Clinic OPD',
    setup: 25000,
    monthly: 2499,
    annualMonthly: 2124,
    visit: '₹25,000 one-time setup',
    note: 'For independent clinics & single-doctor practices.',
    feats: ['Custom hospital branding & logo', 'OPD queue & digital token slips', 'Letterhead-ready prescription pad', 'OPD billing & receipts', 'Private isolated cloud database'],
    cta: 'Book walkthrough',
    featured: false,
  },
  {
    name: 'Multi-doctor',
    setup: 45000,
    monthly: 4499,
    annualMonthly: 3824,
    visit: '₹45,000 one-time setup',
    note: 'For specialty clinics, maternity homes & growing teams.',
    feats: ['Everything in Clinic OPD', 'Multi-doctor roster & tariff rules', 'Reusable clinical template library', 'Email & SMS patient updates', 'Medicine stock & installment ledger'],
    cta: 'Start with Multi-doctor',
    featured: true,
  },
  {
    name: 'Full hospital',
    setup: 75000,
    monthly: 7999,
    annualMonthly: 6799,
    visit: '₹75,000 one-time setup',
    note: 'For hospitals bringing outpatient & inpatient care into one view.',
    feats: ['Everything in Multi-doctor', 'Full IPD inpatient care suite', 'Live ward & bed occupancy board', 'Nursing sheets & discharge summaries', 'Dedicated enterprise cloud & priority support'],
    cta: 'Talk to our team',
    featured: false,
  },
] as const;

const FAQS = [
  {
    q: 'How quickly can our hospital or clinic get started?',
    a: 'Your white-label workspace can go live within 24 hours after receiving your hospital name, doctor roster, fee schedule and clinic letterhead logo.',
  },
  {
    q: 'Is patient data ever shared with other hospitals?',
    a: 'No. Every clinic and hospital receives its own strictly isolated cloud database for patient records, prescriptions, billing and inventory.',
  },
  {
    q: 'Can prescriptions print on our existing hospital letterheads?',
    a: 'Yes. Switch between a complete header print layout or align only the clinical content precisely onto your pre-printed hospital stationery.',
  },
  {
    q: 'Do we need to install local servers or buy special hardware?',
    a: 'No. Svaasth runs cleanly in any modern browser on desktop, laptop, tablet or phone. Cloud hosting, backups and updates are managed for you.',
  },
  {
    q: 'How does Svaasth Connect for WhatsApp work with the HMS?',
    a: 'Patients scan your clinic QR code or message your clinic WhatsApp number to book slots, receive live OPD token alerts and get their PDF prescriptions directly from Svaasth.',
  },
] as const;

const HERO_AVATARS = [
  { name: 'Dr. Tarun Pandey', photo: '/doctors/doctor8.jpg' },
  { name: 'Dr. Sindhuja Pandey', photo: '/doctors/doctor9.jpg' },
  { name: 'Dr. Lalit Singh', photo: '/doctors/doctor10.jpg' },
  { name: 'Dr. Vipeen Raut', photo: '/doctors/doctor4.jpg' },
];

const NAV_LINKS = [
  { label: 'Platform', id: 'sv-services' },
  { label: 'Workflow', id: 'sv-workflow' },
  { label: 'Doctors', id: 'sv-doctors' },
  { label: 'Pricing', id: 'sv-pricing' },
  { label: 'FAQ', id: 'sv-faq' },
];

/* ------------------------------------------------------------------ */
/* Inline SVG Icons                                                    */
/* ------------------------------------------------------------------ */
function Icon({ name, className = '' }: { name: string; className?: string }) {
  const p = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  let g = null;
  if (name === 'calendar') {
    g = (
      <>
        <rect {...p} x="3.5" y="5" width="17" height="15.5" rx="3" />
        <path {...p} d="M8 3.5V6.5M16 3.5V6.5M3.5 10h17" />
      </>
    );
  } else if (name === 'save') {
    g = (
      <>
        <path {...p} d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" />
        <path {...p} d="M17 21v-8H7v8M7 3v5h8" />
      </>
    );
  } else if (name === 'rx') {
    g = (
      <>
        <path {...p} d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5Z" />
        <path {...p} d="M14 3.5V8.5h5M9 13h6M9 16.5h4" />
      </>
    );
  } else if (name === 'box') {
    g = (
      <>
        <path {...p} d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
        <path {...p} d="M4 7.5 12 12l8-4.5M12 12v9" />
      </>
    );
  } else if (name === 'bill') {
    g = (
      <>
        <path {...p} d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
        <path {...p} d="M9 8.5h6M9 12.5h6M9 16h3.5" />
      </>
    );
  } else if (name === 'bed') {
    g = (
      <>
        <path {...p} d="M3 7v11M21 11v7M3 15h18M7 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM11 11h8a2 2 0 0 1 2 2v2H11v-4Z" />
      </>
    );
  } else if (name === 'check') {
    g = <path {...p} d="m5 12.5 4.5 4.5L19 7.5" />;
  } else if (name === 'arrow') {
    g = <path {...p} d="M5 12h14m-5-5 5 5-5 5" />;
  } else if (name === 'arrowUp') {
    g = <path {...p} d="M12 19V5m-6 6 6-6 6 6" />;
  } else if (name === 'plus') {
    g = <path {...p} d="M12 5v14M5 12h14" />;
  } else if (name === 'play') {
    g = <path {...p} fill="currentColor" stroke="none" d="M8 6.5v11l9.5-5.5L8 6.5Z" />;
  } else if (name === 'pause') {
    g = <path {...p} fill="currentColor" stroke="none" d="M7.5 6h3v12h-3zM13.5 6h3v12h-3z" />;
  } else if (name === 'close') {
    g = <path {...p} d="M6 6l12 12M18 6 6 18" />;
  } else if (name === 'lock') {
    g = (
      <>
        <rect {...p} x="5" y="11" width="14" height="9.5" rx="2.5" />
        <path {...p} d="M8.5 11V7.5a3.5 3.5 0 0 1 7 0V11" />
      </>
    );
  } else if (name === 'msg') {
    g = <path {...p} d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L4 20l1.2-4.2A8.5 8.5 0 1 1 21 11.5Z" />;
  }

  return (
    <svg className={`sv-ico ${className}`.trim()} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {g}
    </svg>
  );
}

function SpecialtyMark({ name, glyph, detail }: { name: string; glyph: string; detail: string }) {
  const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <span className="sv-spec" title={detail}>
      <svg viewBox="0 0 28 28" aria-hidden="true" focusable="false">
        {glyph === 'bone' && <path {...s} d="M8 9a2.5 2.5 0 1 1 3-3l6 6a2.5 2.5 0 1 1 3 3l-1 1a2.5 2.5 0 1 1-3 3l-6-6a2.5 2.5 0 1 1-3-3l1-1Z" />}
        {glyph === 'flower' && (
          <>
            <circle {...s} cx="14" cy="14" r="3" />
            <path {...s} d="M14 5c2.2 0 3 2 1.8 4M14 23c-2.2 0-3-2-1.8-4M5 14c0-2.2 2-3 4-1.8M23 14c0 2.2-2 3-4 1.8" />
          </>
        )}
        {glyph === 'smile' && (
          <>
            <circle {...s} cx="14" cy="14" r="9" />
            <path {...s} d="M10 15.5c1 1.8 2.5 2.5 4 2.5s3-.7 4-2.5" />
          </>
        )}
        {glyph === 'building' && <path {...s} d="M6 23V6l8-2 8 2v17M10 10h2M16 10h2M10 15h2M16 15h2M12 23v-4h4v4" />}
        {glyph === 'pulse' && <path {...s} d="M3 14h5l2.5-6 4 12 2.5-6h8" />}
        {glyph === 'heart' && <path {...s} d="M14 22s-7.5-4.8-7.5-10.5A4.2 4.2 0 0 1 14 8.6a4.2 4.2 0 0 1 7.5 2.9C21.5 17.2 14 22 14 22Z" />}
        {glyph === 'drop' && <path {...s} d="M14 4s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C7.5 11 14 4 14 4Z" />}
        {glyph === 'box' && (
          <>
            <path {...s} d="M14 4 5 9v10l9 5 9-5V9l-9-5Z" />
            <path {...s} d="M5 9l9 5 9-5M14 14v10" />
          </>
        )}
      </svg>
      {name}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Main Landing Page                                                   */
/* ------------------------------------------------------------------ */
export function App() {
  const rootRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const slotsRef = useRef<HTMLDivElement>(null);
  const demoDialogRef = useRef<HTMLDialogElement>(null);
  const videoDialogRef = useRef<HTMLDialogElement>(null);
  const videoElRef = useRef<HTMLVideoElement>(null);
  const cancelScrollRef = useRef<() => void>(() => { });

  const [scrolled, setScrolled] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState('sv-services');
  const [navPill, setNavPill] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  // Hero widget state
  const [widgetMode, setWidgetMode] = useState<'preview' | 'demo'>('preview');
  const [modIndex, setModIndex] = useState(0);
  const [demoDay, setDemoDay] = useState(0);
  const [slotIndex, setSlotIndex] = useState<number | null>(0);
  const [pill, setPill] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [bookingState, setBookingState] = useState<'idle' | 'busy' | 'done'>('idle');

  // Marquee, journey, chat, stats, ROI, doctors, pricing, FAQ
  const [marqueePaused, setMarqueePaused] = useState(false);
  const [step, setStep] = useState(0);
  const [chatIn, setChatIn] = useState(false);
  const [counts, setCounts] = useState<number[]>(OUTCOME_STATS.map((s) => s.v));
  const [patients, setPatients] = useState(40);
  const [ipd, setIpd] = useState(8);
  const [showAllDoctors, setShowAllDoctors] = useState(false);
  const [annual, setAnnual] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Native Walkthrough Dialog Form state
  const [preferredSlotNote, setPreferredSlotNote] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [form, setForm] = useState({
    hospital: '',
    doctor: '',
    phone: '',
    city: '',
    specialty: 'Orthopaedics',
  });

  const activeModule = MODULES[modIndex];
  const currentGridSlots =
    widgetMode === 'preview'
      ? activeModule.slots.map((s) => ({ key: s.id, title: s.title, sub: s.sub, free: s.free }))
      : DEMO_TIMES.map((time, idx) => ({
        key: time,
        title: time.replace(/ (am|pm)/, ''),
        sub: time.endsWith('am') ? 'am' : 'pm',
        free: isDemoSlotFree(demoDay, idx),
      }));

  const firstFreeSlot = currentGridSlots.findIndex((s) => s.free);
  const selectedPreviewItem =
    widgetMode === 'preview'
      ? activeModule.slots[slotIndex ?? 0] ?? activeModule.slots[0]
      : null;

  const reclaimedHours = Math.round((patients * 5 * 26 + ipd * 30 * 4) / 60);

  // Measure springing pill position inside hero slot grid
  useEffect(() => {
    const grid = slotsRef.current;
    if (!grid || slotIndex === null) {
      setPill(null);
      return;
    }
    const measure = () => {
      const btn = grid.querySelector<HTMLElement>(`[data-slot="${slotIndex}"]`);
      if (btn) {
        setPill({
          x: btn.offsetLeft,
          y: btn.offsetTop,
          w: btn.offsetWidth,
          h: btn.offsetHeight,
        });
      }
    };
    measure();
    const win = grid.ownerDocument.defaultView;
    const ro = win && 'ResizeObserver' in win ? new win.ResizeObserver(measure) : null;
    ro?.observe(grid);
    return () => ro?.disconnect();
  }, [slotIndex, modIndex, demoDay, widgetMode]);

  // Measure sliding capsule highlight inside top navbar
  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl) return;
    const measure = () => {
      const link = navEl.querySelector<HTMLElement>(`[data-nav="${activeNav}"]`);
      if (link) {
        setNavPill({
          x: link.offsetLeft,
          y: link.offsetTop,
          w: link.offsetWidth,
          h: link.offsetHeight,
        });
      }
    };
    measure();
    const win = navEl.ownerDocument.defaultView;
    const ro = win && 'ResizeObserver' in win ? new win.ResizeObserver(measure) : null;
    ro?.observe(navEl);
    return () => ro?.disconnect();
  }, [activeNav, scrolled]);

  // Reset slot to first valid option when switching module/mode/day
  useEffect(() => {
    const nextFree = currentGridSlots.findIndex((s) => s.free);
    setSlotIndex(nextFree >= 0 ? nextFree : null);
    setBookingState('idle');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modIndex, demoDay, widgetMode]);

  // Scroll sync: nav state, active journey step, cursor orb, reveals, count-up, chat trigger
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const doc = root.ownerDocument;
    const win = doc.defaultView;
    if (!win) return;
    const reduce = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.classList.add('sv-js');

    // Fix host overflow:hidden quirk on html+body that breaks position:sticky
    let restoreBody: (() => void) | null = null;
    const fixRaf = win.requestAnimationFrame(() => {
      const b = doc.body;
      const bs = win.getComputedStyle(b);
      const hs = win.getComputedStyle(doc.documentElement);
      if (hs.overflowX !== 'visible' && (bs.overflowX === 'hidden' || bs.overflowY === 'auto')) {
        const prev = [b.style.overflowX, b.style.overflowY];
        b.style.overflowX = 'clip';
        b.style.overflowY = 'visible';
        restoreBody = () => {
          b.style.overflowX = prev[0];
          b.style.overflowY = prev[1];
        };
      }
    });

    const stepEls = Array.from(root.querySelectorAll<HTMLElement>('[data-sv-step]'));
    const navSections = NAV_LINKS.map((item) => doc.getElementById(item.id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );

    let raf = 0;
    let lastScrolled = false;
    let lastShowTop = false;
    let lastStep = -1;

    const update = () => {
      raf = 0;
      const y = win.scrollY || doc.documentElement.scrollTop;
      const isScrolled = y > 16;
      if (isScrolled !== lastScrolled) {
        lastScrolled = isScrolled;
        setScrolled(isScrolled);
      }
      const shouldShowTop = y > 520;
      if (shouldShowTop !== lastShowTop) {
        lastShowTop = shouldShowTop;
        setShowTop(shouldShowTop);
      }

      const mid = win.innerHeight * 0.55;
      let bestStep = 0;
      let bestDist = Infinity;
      stepEls.forEach((el, idx) => {
        const rect = el.getBoundingClientRect();
        const dist = Math.abs(rect.top + rect.height / 2 - mid);
        if (dist < bestDist) {
          bestDist = dist;
          bestStep = idx;
        }
      });
      if (bestStep !== lastStep) {
        lastStep = bestStep;
        setStep(bestStep);
      }

      // Active nav link highlight
      const probe = win.innerHeight * 0.35;
      for (let i = navSections.length - 1; i >= 0; i--) {
        const rect = navSections[i].getBoundingClientRect();
        if (rect.top <= probe) {
          setActiveNav(navSections[i].id);
          break;
        }
      }
    };

    const onScroll = () => {
      if (!raf) raf = win.requestAnimationFrame(update);
    };
    update();
    win.addEventListener('scroll', onScroll, { passive: true });
    win.addEventListener('resize', onScroll);

    // Damped cursor-following breathing orb
    const orb = root.querySelector<HTMLElement>('.sv-orb');
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let orbRaf = 0;
    const tick = () => {
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      orb?.style.setProperty('--mx', cx.toFixed(2));
      orb?.style.setProperty('--my', cy.toFixed(2));
      orbRaf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.01 ? win.requestAnimationFrame(tick) : 0;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (reduce || e.pointerType !== 'mouse') return;
      tx = (e.clientX / win.innerWidth - 0.5) * 2;
      ty = (e.clientY / win.innerHeight - 0.5) * 2;
      if (!orbRaf) orbRaf = win.requestAnimationFrame(tick);
    };
    win.addEventListener('pointermove', onPointerMove, { passive: true });

    // Intersection reveals
    const revealIo = new win.IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            revealIo.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.14 },
    );
    root.querySelectorAll('[data-sv-rv]').forEach((el) => revealIo.observe(el));

    // Count-up outcome stats
    const statsEl = root.querySelector('.sv-stats');
    let countRaf = 0;
    let statsIo: IntersectionObserver | null = null;
    if (!reduce && statsEl) {
      setCounts(OUTCOME_STATS.map(() => 0));
      statsIo = new win.IntersectionObserver(
        (entries) => {
          if (!entries[0].isIntersecting) return;
          statsIo?.disconnect();
          const t0 = win.performance.now();
          const run = (now: number) => {
            const k = Math.min(1, (now - t0) / 1800);
            const eased = 1 - Math.pow(1 - k, 4);
            setCounts(OUTCOME_STATS.map((s) => s.v * eased));
            if (k < 1) countRaf = win.requestAnimationFrame(run);
          };
          countRaf = win.requestAnimationFrame(run);
        },
        { threshold: 0.4 },
      );
      statsIo.observe(statsEl);
    }

    // Virtual WhatsApp phone trigger
    const phoneEl = root.querySelector('.sv-phone');
    const phoneIo = new win.IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setChatIn(true);
          phoneIo.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    if (phoneEl) phoneIo.observe(phoneEl);

    return () => {
      win.cancelAnimationFrame(fixRaf);
      restoreBody?.();
      if (raf) win.cancelAnimationFrame(raf);
      if (orbRaf) win.cancelAnimationFrame(orbRaf);
      if (countRaf) win.cancelAnimationFrame(countRaf);
      win.removeEventListener('scroll', onScroll);
      win.removeEventListener('resize', onScroll);
      win.removeEventListener('pointermove', onPointerMove);
      revealIo.disconnect();
      statsIo?.disconnect();
      phoneIo.disconnect();
      root.classList.remove('sv-js');
    };
  }, []);

  // Light-dismiss fallback for <dialog closedby="any"> where unsupported
  useEffect(() => {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    const dialogs = [demoDialogRef.current, videoDialogRef.current].filter(
      (d): d is HTMLDialogElement => Boolean(d),
    );
    const cleanups = dialogs.map((dlg) => {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dlg.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) dlg.close();
      };
      dlg.addEventListener('pointerdown', onDown);
      dlg.addEventListener('pointerup', onUp);
      return () => {
        dlg.removeEventListener('pointerdown', onDown);
        dlg.removeEventListener('pointerup', onUp);
      };
    });
    return () => cleanups.forEach((fn) => fn());
  }, []);

  const openDemoDialog = (slotNote = '') => {
    setSubmitted(false);
    setSubmitError('');
    setPreferredSlotNote(slotNote);
    demoDialogRef.current?.showModal();
  };

  const openVideoDialog = () => {
    videoDialogRef.current?.showModal();
    videoElRef.current?.play().catch(() => { });
  };

  const handleVideoClose = () => {
    videoElRef.current?.pause();
  };

  const onWidgetConfirm = () => {
    if (widgetMode === 'preview') {
      smoothScrollTo('sv-workflow');
      return;
    }
    if (slotIndex === null || bookingState !== 'idle') return;
    setBookingState('busy');
    window.setTimeout(() => {
      setBookingState('done');
      window.setTimeout(() => {
        openDemoDialog(`${DEMO_DAYS[demoDay].label} at ${DEMO_TIMES[slotIndex]}`);
        setBookingState('idle');
      }, 650);
    }, 750);
  };

  const onSlotKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const freeIndices = currentGridSlots.map((s, idx) => (s.free ? idx : -1)).filter((i) => i >= 0);
    if (!freeIndices.length) return;
    const curPos = Math.max(0, freeIndices.indexOf(slotIndex ?? freeIndices[0]));
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' ? 3 : -3;
    const target = freeIndices[Math.min(freeIndices.length - 1, Math.max(0, curPos + delta))];
    setSlotIndex(target);
    setBookingState('idle');
    slotsRef.current?.querySelector<HTMLElement>(`[data-slot="${target}"]`)?.focus();
  };

  const smoothScrollTo = (targetId: string) => {
    setMenuOpen(false);
    const el = document.getElementById(targetId);
    if (!el) return;
    cancelScrollRef.current();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const targetY = Math.max(0, window.scrollY + el.getBoundingClientRect().top - (targetId === 'sv-top' ? 0 : 92));
    if (reduce) {
      window.scrollTo(0, targetY);
      return;
    }
    const startY = window.scrollY;
    const dist = Math.abs(targetY - startY);
    const stopOnUserInput = () => cancelScrollRef.current();
    window.addEventListener('wheel', stopOnUserInput, { passive: true, once: true });
    window.addEventListener('touchstart', stopOnUserInput, { passive: true, once: true });
    const controls = animate(startY, targetY, {
      duration: Math.min(1.15, Math.max(0.55, dist / 1800)),
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (val) => window.scrollTo(0, val),
      onComplete: () => {
        window.removeEventListener('wheel', stopOnUserInput);
        window.removeEventListener('touchstart', stopOnUserInput);
      },
    });
    cancelScrollRef.current = () => {
      controls.stop();
      window.removeEventListener('wheel', stopOnUserInput);
      window.removeEventListener('touchstart', stopOnUserInput);
    };
  };

  const scrollToStep = (index: number) => {
    const stepEl = rootRef.current?.querySelectorAll<HTMLElement>('[data-sv-step]')[index];
    if (!stepEl) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      stepEl.scrollIntoView({ behavior: 'auto', block: 'center' });
      return;
    }
    cancelScrollRef.current();
    const targetY = Math.max(0, window.scrollY + stepEl.getBoundingClientRect().top - window.innerHeight * 0.25);
    const controls = animate(window.scrollY, targetY, {
      duration: 0.72,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (val) => window.scrollTo(0, val),
    });
    cancelScrollRef.current = () => controls.stop();
  };

  const submitDemo = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSending(true);
    setSubmitError('');
    try {
      const response = await fetch('https://formsubmit.co/ajax/nityom@svaasth.in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: form.hospital,
          _subject: `New Svaasth demo request — ${form.hospital}`,
          _template: 'table',
          'Hospital or clinic': form.hospital,
          'Doctor or contact person': form.doctor,
          'Phone / WhatsApp': form.phone,
          City: form.city,
          Specialty: form.specialty,
          ...(preferredSlotNote ? { 'Preferred Walkthrough Slot': preferredSlotNote } : {}),
        }),
      });
      const result = await response.json();
      if (!response.ok || result.success === 'false' || result.success === false) {
        throw new Error(result.message || 'Email delivery failed');
      }
      setSubmitted(true);
    } catch {
      setSubmitError('We could not send your request just now. Please try again or reach us on WhatsApp.');
    } finally {
      setSending(false);
    }
  };

  const visibleDoctors = showAllDoctors ? doctorReviews : doctorReviews.slice(0, 4);

  return (
    <div ref={rootRef} className="sv">
      <a className="sv-skip" href="#sv-main">Skip to content</a>

      {/* 1. STICKY FLOATING CAPSULE NAV */}
      <header className={`sv-nav${scrolled ? ' is-scrolled' : ''}${menuOpen ? ' is-open' : ''}`}>
        <div className="sv-nav-in">
          <a
            href="#sv-top"
            className="sv-logo"
            aria-label="Svaasth HMS, home"
            onClick={(e) => {
              e.preventDefault();
              smoothScrollTo('sv-top');
            }}
          >
            <img className="sv-logo-wordmark" src="/svaasth.png" alt="Svaasth HMS — Hospital Management System" />
          </a>

          <nav className="sv-nav-links" ref={navRef} aria-label="Primary">
            <span
              className={`sv-nav-pill${navPill ? ' is-on' : ''}`}
              aria-hidden="true"
              style={
                navPill
                  ? ({
                    transform: `translate(${navPill.x}px, ${navPill.y}px)`,
                    width: navPill.w,
                    height: navPill.h,
                  } as CSSProperties)
                  : undefined
              }
            />
            {NAV_LINKS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                data-nav={item.id}
                className={activeNav === item.id ? 'is-active' : ''}
                onClick={(e) => {
                  e.preventDefault();
                  setActiveNav(item.id);
                  smoothScrollTo(item.id);
                }}
              >
                {item.label}
              </a>
            ))}
            <a href="/svaasth-connect" className="sv-nav-connect" title="Svaasth Connect for WhatsApp">
              <span className="sv-dot" aria-hidden="true" />
              WhatsApp
            </a>
          </nav>

          <div className="sv-nav-end">
            <a href="tel:+917796308778" className="sv-nav-phone">+91 77963 08778</a>
            <button type="button" className="sv-btn sv-btn-primary sv-btn-sm sv-btn-nav-hide" onClick={() => openDemoDialog()}>
              Book walkthrough
            </button>
            <button
              type="button"
              className="sv-burger"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen((o) => !o)}
            >
              <span />
              <span />
            </button>
          </div>
        </div>

        <div className="sv-sheet" hidden={!menuOpen}>
          {NAV_LINKS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                smoothScrollTo(item.id);
              }}
            >
              {item.label}
            </a>
          ))}
          <a href="/svaasth-connect" onClick={() => setMenuOpen(false)}>
            <span>WhatsApp Connect</span>
            <span className="sv-addon-tag">Official API</span>
          </a>
          <a href="tel:+917796308778" onClick={() => setMenuOpen(false)}>
            Call +91 77963 08778
          </a>
          <a
            href="#sv-top"
            onClick={(e) => {
              e.preventDefault();
              setMenuOpen(false);
              openDemoDialog();
            }}
          >
            <strong>Book walkthrough</strong>
            <Icon name="arrow" />
          </a>
        </div>
      </header>

      <main id="sv-main">
        {/* 2. HERO + INTERACTIVE LIVE WORKSPACE & DEMO BOOKING WIDGET */}
        <section id="sv-top" className="sv-hero" aria-labelledby="sv-hero-title">
          <div className="sv-orb" aria-hidden="true">
            <span className="sv-orb-a" />
            <span className="sv-orb-b" />
            <span className="sv-orb-c" />
          </div>

          <div className="sv-wrap sv-hero-grid">
            <div className="sv-hero-copy">
              <p className="sv-badge">
                <span className="sv-dot" aria-hidden="true" />
                100% white-label · Ready for your hospital in 24 hours
              </p>
              <h1 id="sv-hero-title" className="sv-h1">
                Less admin.<br />
                <span>More care.</span>
              </h1>
              <p className="sv-lede">
                A calm, configurable operating system for hospitals and clinics in India. Move from the first OPD token to the final bill with clearer records, less paper and hours back for your patients.
              </p>
              <div className="sv-hero-ctas">
                <button type="button" className="sv-btn sv-btn-primary" onClick={() => openDemoDialog()}>
                  Book a walkthrough <Icon name="arrow" className="sv-ico-arrow" />
                </button>
                <button type="button" className="sv-btn sv-btn-ghost" onClick={openVideoDialog}>
                  <Icon name="play" /> Watch product demo
                </button>
              </div>
              <div className="sv-hero-proof">
                <div className="sv-avatars">
                  {HERO_AVATARS.map((doc) => (
                    <img key={doc.name} src={doc.photo} alt={doc.name} title={doc.name} loading="eager" />
                  ))}
                </div>
                <ul className="sv-hero-proof-list">
                  <li><strong>15+</strong> active clinics</li>
                  <li><strong>24 h</strong> white-label launch</li>
                  <li><strong>Isolated</strong> private cloud</li>
                </ul>
              </div>
            </div>

            {/* Interactive Workspace & Walkthrough Widget */}
            <div id="sv-widget" className="sv-widget" aria-labelledby="sv-widget-title">
              <div className="sv-widget-head">
                <h2 id="sv-widget-title" className="sv-widget-title">
                  {widgetMode === 'preview' ? 'Explore workspace' : 'Schedule walkthrough'}
                </h2>
                <div className="sv-seg" role="radiogroup" aria-label="Widget mode">
                  {(['preview', 'demo'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="radio"
                      aria-checked={widgetMode === m}
                      className={widgetMode === m ? 'is-on' : ''}
                      onClick={() => setWidgetMode(m)}
                    >
                      <Icon name={m === 'preview' ? 'rx' : 'calendar'} />
                      {m === 'preview' ? 'Live HMS' : 'Book demo'}
                    </button>
                  ))}
                  <span
                    className="sv-seg-thumb"
                    style={{ transform: `translateX(${widgetMode === 'preview' ? 0 : 100}%)` }}
                    aria-hidden="true"
                  />
                </div>
              </div>

              <p className="sv-widget-where">
                {widgetMode === 'preview'
                  ? activeModule.subtitle
                  : '15-min live tailored walkthrough · Mon–Fri IST'}
              </p>

              {/* Top Selector Chips */}
              {widgetMode === 'preview' ? (
                <div className="sv-chips" role="radiogroup" aria-label="HMS Module">
                  {MODULES.map((mod, idx) => (
                    <button
                      key={mod.key}
                      type="button"
                      role="radio"
                      aria-checked={modIndex === idx}
                      className={modIndex === idx ? 'is-on' : ''}
                      onClick={() => setModIndex(idx)}
                    >
                      <small>{mod.code}</small>
                      <span>{mod.label}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="sv-chips is-five" role="radiogroup" aria-label="Walkthrough day">
                  {DEMO_DAYS.map((d, idx) => (
                    <button
                      key={d.key}
                      type="button"
                      role="radio"
                      aria-checked={demoDay === idx}
                      aria-label={d.label}
                      className={demoDay === idx ? 'is-on' : ''}
                      onClick={() => setDemoDay(idx)}
                    >
                      <small>{d.dow}</small>
                      <span>{d.date}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Springing Slot Pill Grid */}
              <div
                className="sv-slots"
                ref={slotsRef}
                role="radiogroup"
                aria-label={widgetMode === 'preview' ? `${activeModule.label} workflow states` : `Walkthrough times on ${DEMO_DAYS[demoDay].label}`}
                onKeyDown={onSlotKeyDown}
              >
                <span
                  className={`sv-slot-pill${pill ? ' is-on' : ''}`}
                  aria-hidden="true"
                  style={
                    pill
                      ? ({
                        transform: `translate(${pill.x}px, ${pill.y}px)`,
                        width: pill.w,
                        height: pill.h,
                      } as CSSProperties)
                      : undefined
                  }
                />
                {currentGridSlots.map((item, idx) => {
                  const isOn = slotIndex === idx;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      role="radio"
                      data-slot={idx}
                      aria-checked={isOn}
                      tabIndex={isOn || (slotIndex === null && idx === firstFreeSlot) ? 0 : -1}
                      disabled={!item.free}
                      className={`sv-slot${isOn ? ' is-on' : ''}`}
                      onClick={() => {
                        setSlotIndex(idx);
                        setBookingState('idle');
                      }}
                    >
                      {item.title}
                      {widgetMode === 'demo' && <small> {item.sub}</small>}
                    </button>
                  );
                })}
              </div>

              {/* Contextual Detail Strip */}
              <div className="sv-widget-who">
                {widgetMode === 'preview' ? (
                  <>
                    <span className="sv-widget-who-badge" aria-hidden="true">
                      {activeModule.code}
                    </span>
                    <p>
                      <strong>{selectedPreviewItem?.title ?? activeModule.label}</strong>
                      <span>{selectedPreviewItem?.detail}</span>
                    </p>
                    <span className="sv-widget-pill">{selectedPreviewItem?.badge}</span>
                  </>
                ) : (
                  <>
                    <img
                      className="sv-widget-who-img"
                      src="/doctors/doctor4.jpg"
                      alt="Clinical onboarding specialist"
                    />
                    <p>
                      <strong>Svaasth Onboarding Team</strong>
                      <span>Tailored walkthrough for your specialty</span>
                    </p>
                    <span className="sv-widget-pill">15 min</span>
                  </>
                )}
              </div>

              <button
                type="button"
                className={`sv-confirm is-${bookingState}`}
                onClick={onWidgetConfirm}
                disabled={widgetMode === 'demo' && slotIndex === null}
                aria-describedby="sv-widget-status"
              >
                <span className="sv-confirm-label">
                  {widgetMode === 'preview' ? (
                    <>
                      Watch workflow story <Icon name="arrow" className="sv-ico-arrow" />
                    </>
                  ) : slotIndex === null ? (
                    'No slots left, pick another day'
                  ) : (
                    `Confirm ${DEMO_DAYS[demoDay].dow}, ${DEMO_TIMES[slotIndex]}`
                  )}
                </span>
                <span className="sv-confirm-spin" aria-hidden="true" />
                <svg className="sv-confirm-check" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
              </button>

              <p id="sv-widget-status" className="sv-book-status" aria-live="polite">
                {widgetMode === 'preview'
                  ? 'Click any workflow step above or use arrow keys to explore.'
                  : bookingState === 'done'
                    ? `Slot reserved: ${DEMO_DAYS[demoDay].label} at ${DEMO_TIMES[slotIndex ?? 0]}.`
                    : 'Zero commitment · Live custom configuration walkthrough.'}
              </p>
            </div>
          </div>
        </section>

        {/* 3. SPECIALTIES MARQUEE */}
        <section id="sv-specialties" className="sv-marquee-sec" aria-labelledby="sv-marq-title">
          <div className="sv-marquee-head">
            <h2 id="sv-marq-title" className="sv-marquee-title">
              Every specialty has its own rhythm — configured around how your clinicians work
            </h2>

          </div>
          <div className={`sv-marquee${marqueePaused ? ' is-paused' : ''}`}>
            <div className="sv-marquee-track">
              {[0, 1].map((dup) => (
                <ul key={dup} className="sv-marquee-set" aria-hidden={dup === 1}>
                  {SPECIALTIES.map((sp) => (
                    <li key={sp.name}>
                      <SpecialtyMark name={sp.name} glyph={sp.glyph} detail={sp.detail} />
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </section>

        {/* 4. SERVICES / PLATFORM BENTO */}
        <section id="sv-services" className="sv-services" aria-labelledby="sv-services-title">
          <div className="sv-wrap">
            <div className="sv-head" data-sv-rv>
              <p className="sv-eyebrow">The Svaasth platform</p>
              <h2 id="sv-services-title" className="sv-h2">
                Everyday care, <span>all connected.</span>
              </h2>
            </div>

            <ul className="sv-bento">
              {PLATFORM_BENTO.map((card, i) => (
                <li
                  key={card.t}
                  className={`sv-card sv-svc${'wide' in card && card.wide ? ' is-wide' : ''}`}
                  data-sv-rv
                  style={{ '--d': `${i * 60}ms` } as CSSProperties}
                >
                  <div className="sv-svc-top">
                    <span className="sv-svc-ico">
                      <Icon name={card.icon} />
                    </span>
                    {'tags' in card && (
                      <div className="sv-svc-tags" aria-hidden="true">
                        {card.tags.map((tag) => (
                          <span key={tag} className="sv-svc-tag">{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <h3 className="sv-h3">{card.t}</h3>
                  <p className="sv-body">{card.d}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 5. STICKY CARE JOURNEY (7-PRIMITIVE MORPHING STAGE) */}
        <section id="sv-workflow" className="sv-journey" aria-labelledby="sv-journey-title">
          <div className="sv-wrap">
            <div className="sv-head" data-sv-rv>
              <p className="sv-eyebrow">The care journey, connected</p>
              <h2 id="sv-journey-title" className="sv-h2">
                Watch the work <span>flow naturally.</span>
              </h2>
            </div>

            <div className="sv-journey-grid">
              <div className="sv-stage-wrap">
                <div className="sv-stage" aria-hidden="true">
                  <div className="sv-stage-canvas">
                    {MORPH[step].map((prim, idx) => (
                      <span
                        key={idx}
                        className={`sv-prim sv-prim-${idx}`}
                        style={
                          {
                            transform: `translate(${prim.x}px, ${prim.y}px)`,
                            width: prim.w,
                            height: prim.h,
                            borderRadius: prim.r,
                            background: prim.bg,
                            opacity: prim.o ?? 1,
                          } as CSSProperties
                        }
                      />
                    ))}

                    {/* Step 0: Register Patient Intake */}
                    <div className={`sv-stage-layer${step === 0 ? ' is-on' : ''}`}>
                      <div className="sv-ui-slot" style={{ left: 170, top: 56, width: 180, height: 26 }}>
                        <div className="sv-ui-row">
                          <span className="sv-ui-brand">
                            <img src="/Svaasth_logo.png" alt="" /> Patient intake
                          </span>
                          <span className="sv-ui-k">OPD</span>
                        </div>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 184, top: 92, width: 152, height: 60 }}>
                        <span className="sv-ui-k">Patient · UHID CRX-1042</span>
                        <span className="sv-ui-v">Anaya Deshmukh</span>
                        <span className="sv-ui-sub">28 Yrs · Female · Ortho</span>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 180, top: 166, width: 64, height: 54 }}>
                        <span className="sv-ui-k">Mobile</span>
                        <span className="sv-ui-v">+91 98••</span>
                      </div>
                      <div className="sv-ui-slot sv-ui-dark" style={{ left: 276, top: 166, width: 66, height: 54 }}>
                        <span className="sv-ui-k">Token</span>
                        <span className="sv-ui-v">#04 OPD</span>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 180, top: 232, width: 64, height: 54 }}>
                        <span className="sv-ui-k">Vitals</span>
                        <span className="sv-ui-v">118/76</span>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 276, top: 232, width: 66, height: 54 }}>
                        <span className="sv-ui-k">Source</span>
                        <span className="sv-ui-v">WhatsApp</span>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 170, top: 304, width: 180, height: 46 }}>
                        <span className="sv-ui-badge">✓ Profile linked to visit</span>
                        <span className="sv-ui-sub" style={{ marginTop: 6 }}>Auto-synced to Dr. Rajesh Sharma</span>
                      </div>
                      <div className="sv-ui-slot sv-ui-dark" style={{ left: 170, top: 368, width: 180, height: 48, alignItems: 'center' }}>
                        <span className="sv-ui-v" style={{ marginTop: 0 }}>Confirm &amp; Queue #04</span>
                      </div>
                    </div>

                    {/* Step 1: Doctor Consultation Workspace */}
                    <div className={`sv-stage-layer${step === 1 ? ' is-on' : ''}`}>
                      <div className="sv-ui-slot" style={{ left: 56, top: 76, width: 408, height: 28 }}>
                        <div className="sv-ui-row">
                          <span className="sv-ui-brand">
                            <img src="/Svaasth_logo.png" alt="" /> Svaasth HMS · Room 02
                          </span>
                          <span className="sv-ui-badge">● In consultation</span>
                        </div>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 86, top: 138, width: 154, height: 172, justifyContent: 'flex-start' }}>
                        <span className="sv-ui-k">Consultation notes</span>
                        <span className="sv-ui-v">Aarav Mehta</span>
                        <span className="sv-ui-sub">SV-0248 · Knee pain</span>
                        <ul className="sv-ui-list">
                          <li><span>BP / Pulse</span><span>124/82 · 72</span></li>
                          <li><span>Temp</span><span>98.4°F</span></li>
                          <li><span>Exam</span><span>Mild tender</span></li>
                          <li><span>Follow-up</span><span>7 days</span></li>
                        </ul>
                      </div>
                      <div className="sv-ui-slot sv-ui-dark" style={{ left: 282, top: 134, width: 152, height: 80 }}>
                        <span className="sv-ui-k">Today’s queue</span>
                        <span className="sv-ui-v">Rohan Patel · 10:30</span>
                        <span className="sv-ui-sub">Isha Sharma · Vitals OK</span>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 282, top: 236, width: 152, height: 78 }}>
                        <span className="sv-ui-k">Clinical template</span>
                        <span className="sv-ui-v">Ortho Knee Plan</span>
                        <span className="sv-ui-sub">Reused with 1 click</span>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 56, top: 348, width: 164, height: 42, alignItems: 'center' }}>
                        <span className="sv-ui-sub" style={{ marginTop: 0, color: '#105A45', fontWeight: 600 }}>✓ Autosaved to chart</span>
                      </div>
                      <div className="sv-ui-slot sv-ui-dark" style={{ left: 294, top: 348, width: 170, height: 42, alignItems: 'center' }}>
                        <span className="sv-ui-v" style={{ marginTop: 0 }}>Create Rx PDF →</span>
                      </div>
                    </div>

                    {/* Step 2: Digital Prescription Letterhead */}
                    <div className={`sv-stage-layer${step === 2 ? ' is-on' : ''}`}>
                      <div className="sv-ui-slot sv-ui-dark" style={{ left: 142, top: 56, width: 142, height: 32 }}>
                        <span className="sv-ui-v" style={{ marginTop: 0, fontSize: 12 }}>Svaasth HMS · Rx</span>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 302, top: 56, width: 88, height: 32, alignItems: 'flex-end' }}>
                        <span className="sv-ui-k">CRX-0089</span>
                        <span className="sv-ui-sub" style={{ fontSize: 10 }}>12-Nov-2026</span>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 130, top: 98, width: 260, height: 22 }}>
                        <span className="sv-ui-sub" style={{ marginTop: 0 }}>
                          <b>Mr. Nityom</b> (21 Yrs, M) · Diagnosis: Joint Care
                        </span>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 130, top: 136, width: 28, height: 28 }}>
                        <span className="sv-ui-num">1</span>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 180, top: 130, width: 200, height: 44 }}>
                        <span className="sv-ui-v" style={{ marginTop: 0, fontSize: 12.5 }}>Moxikind CV 625mg Tab</span>
                        <span className="sv-ui-sub">0-0-1 · After dinner · 15 days</span>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 130, top: 196, width: 28, height: 28 }}>
                        <span className="sv-ui-num">2</span>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 180, top: 190, width: 200, height: 44 }}>
                        <span className="sv-ui-v" style={{ marginTop: 0, fontSize: 12.5 }}>Amoxicillin 500mg</span>
                        <span className="sv-ui-sub">1 capsule · 3x daily · 5 days</span>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 146, top: 260, width: 228, height: 146, justifyContent: 'flex-start' }}>
                        <span className="sv-ui-k" style={{ color: '#6E3C24' }}>Advice &amp; Investigations</span>
                        <span className="sv-ui-v" style={{ fontSize: 12, marginTop: 6 }}>Lipid Profile &amp; Serum Creatinine</span>
                        <span className="sv-ui-sub" style={{ color: '#4A382E', marginTop: 4 }}>Signed · Dr. Vipeen Raut (Ortho)</span>
                        <span className="sv-ui-white-pill">✓ Rx PDF sent on WhatsApp</span>
                      </div>
                    </div>

                    {/* Step 3: Live Clinic Analytics Overview */}
                    <div className={`sv-stage-layer${step === 3 ? ' is-on' : ''}`}>
                      <div className="sv-ui-slot" style={{ left: 82, top: 68, width: 356, height: 26 }}>
                        <div className="sv-ui-row">
                          <span className="sv-ui-brand">
                            <img src="/Svaasth_logo.png" alt="" /> Svaasth workspace · Today
                          </span>
                          <span className="sv-ui-badge">● Live overview</span>
                        </div>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 96, top: 108, width: 204, height: 70 }}>
                        <div className="sv-ui-row">
                          <div>
                            <span className="sv-ui-k">Appointments</span>
                            <div className="sv-ui-v" style={{ fontSize: 22 }}>128</div>
                          </div>
                          <div className="sv-ui-bars" aria-hidden="true">
                            <i style={{ height: 14 }} />
                            <i style={{ height: 22 }} />
                            <i style={{ height: 18 }} />
                            <i style={{ height: 30 }} />
                            <i style={{ height: 26 }} />
                            <i style={{ height: 36 }} />
                          </div>
                        </div>
                      </div>
                      <div className="sv-ui-slot sv-ui-dark" style={{ left: 336, top: 108, width: 92, height: 70 }}>
                        <span className="sv-ui-k">Collected</span>
                        <span className="sv-ui-v" style={{ fontSize: 18 }}>₹84.6K</span>
                        <span className="sv-ui-sub" style={{ fontSize: 10 }}>Reconciled</span>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 94, top: 202, width: 90, height: 70 }}>
                        <span className="sv-ui-k">Patients</span>
                        <span className="sv-ui-v" style={{ fontSize: 17 }}>64</span>
                        <span className="sv-ui-sub" style={{ color: '#176E56', fontWeight: 700 }}>↑ 18% wk</span>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 218, top: 202, width: 90, height: 70 }}>
                        <span className="sv-ui-k">Digital Rx</span>
                        <span className="sv-ui-v" style={{ fontSize: 17 }}>42</span>
                        <span className="sv-ui-sub">Sent today</span>
                      </div>
                      <div className="sv-ui-slot" style={{ left: 342, top: 202, width: 86, height: 70 }}>
                        <span className="sv-ui-k">IPD Beds</span>
                        <span className="sv-ui-v" style={{ fontSize: 17 }}>14 / 16</span>
                        <span className="sv-ui-sub">2 open</span>
                      </div>
                      <div className="sv-ui-slot sv-ui-dark" style={{ left: 100, top: 300, width: 320, height: 90 }}>
                        <div className="sv-ui-row" style={{ gap: 12 }}>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <span className="sv-ui-k">Continuity of care</span>
                            <span className="sv-ui-v" style={{ fontSize: 14 }}>OPD queue, Rx, beds &amp; dues in sync</span>
                          </div>
                          <span className="sv-ui-badge sv-ui-badge-dark" style={{ flexShrink: 0 }}>+18% clarity</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <ol className="sv-stage-rail">
                  {JOURNEY_STEPS.map((st, idx) => (
                    <li key={st.k} className={idx <= step ? 'is-on' : ''}>
                      <button type="button" onClick={() => scrollToStep(idx)}>
                        0{idx + 1} · {st.k}
                      </button>
                    </li>
                  ))}
                </ol>
              </div>

              <ol className="sv-steps">
                {JOURNEY_STEPS.map((st, idx) => (
                  <li
                    key={st.k}
                    data-sv-step
                    className={`sv-step${step === idx ? ' is-on' : ''}`}
                  >
                    <p className="sv-step-n">
                      0{idx + 1} · {st.k}
                    </p>
                    <h3 className="sv-h3 sv-step-t">{st.t}</h3>
                    <p className="sv-body">{st.d}</p>
                    {idx === JOURNEY_STEPS.length - 1 && (
                      <div className="sv-step-cta">
                        <button type="button" className="sv-btn sv-btn-primary sv-btn-sm" onClick={() => openDemoDialog()}>
                          Book a walkthrough <Icon name="arrow" className="sv-ico-arrow" />
                        </button>
                        <button type="button" className="sv-btn sv-btn-soft sv-btn-sm" onClick={openVideoDialog}>
                          <Icon name="play" /> Watch 60s video
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 6. SVAASTH CONNECT FOR WHATSAPP */}
        <section id="sv-whatsapp" className="sv-virtual" aria-labelledby="sv-virtual-title">
          <div className="sv-wrap sv-virtual-grid">
            <div data-sv-rv>
              <p className="sv-eyebrow">Svaasth Connect · Official WhatsApp API</p>
              <h2 id="sv-virtual-title" className="sv-h2">
                Turn WhatsApp into your clinic’s <span>24/7 receptionist.</span>
              </h2>
              <p className="sv-body sv-virtual-lede">
                Over 95% of patients read WhatsApp within 3 minutes. Enable 30-second self-service bookings, live OPD token updates and letterhead Rx delivery with zero app downloads.
              </p>
              <ul className="sv-ticks">
                <li><Icon name="check" /> Automated 30-second OPD slot bookings</li>
                <li><Icon name="check" /> Real-time waiting queue token alerts</li>
                <li><Icon name="check" /> Official PDF prescriptions &amp; follow-ups</li>
              </ul>
              <div className="sv-virtual-actions">
                <a href="/svaasth-connect" className="sv-btn sv-btn-primary">
                  Explore Svaasth Connect <Icon name="arrow" className="sv-ico-arrow" />
                </a>
                <a
                  href="https://wa.me/917796308778?text=Hi%20Svaasth%20team,%20I%20am%20interested%20in%20Svaasth%20Connect%20for%20WhatsApp."
                  target="_blank"
                  rel="noreferrer"
                  className="sv-btn sv-btn-ghost"
                >
                  <Icon name="msg" /> Chat on WhatsApp
                </a>
              </div>
            </div>

            <div
              className={`sv-phone${chatIn ? ' is-in' : ''}`}
              role="img"
              aria-label="Svaasth Connect WhatsApp flow: a patient books Dr. Rajesh Sharma for knee pain, chooses 11:30 AM, and immediately receives confirmed Token #04 synced to Svaasth HMS."
            >
              <div className="sv-phone-screen">
                <div className="sv-phone-top">
                  <span className="sv-phone-av" aria-hidden="true">AH</span>
                  <p>
                    <strong>
                      Apex Hospital <span className="sv-wa-tick" aria-hidden="true">✓</span>
                    </strong>
                    <span>Official clinic assistant · Synced to HMS</span>
                  </p>
                </div>

                <div className="sv-chat">
                  <p className="sv-msg sv-msg-me" style={{ '--d': '200ms' } as CSSProperties}>
                    Namaste! Book consultation with Dr. Sharma for knee pain today.
                  </p>
                  <p className="sv-typing" style={{ '--d': '850ms' } as CSSProperties}>
                    <i />
                    <i />
                    <i />
                  </p>
                  <p className="sv-msg sv-msg-dr" style={{ '--d': '2100ms' } as CSSProperties}>
                    Namaste Anaya. Dr. Rajesh Sharma (Orthopaedics) has slots open today:
                  </p>
                  <p className="sv-chip-row" style={{ '--d': '2650ms' } as CSSProperties}>
                    <span className="sv-chip is-on">11:30 AM ✓</span>
                    <span className="sv-chip">04:00 PM</span>
                  </p>
                  <div className="sv-msg sv-msg-slip" style={{ '--d': '3300ms' } as CSSProperties}>
                    <div className="sv-slip-head">
                      <Icon name="check" /> Appointment confirmed
                    </div>
                    <div className="sv-slip-meta">
                      Token: <b>#04</b> · Room 02<br />
                      UHID: <b>CRX-1042</b> · Auto-synced to OPD
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. OUTCOMES + INTERACTIVE TIME RECLAIMED CALCULATOR */}
        <section className="sv-outcomes" aria-labelledby="sv-outcomes-title">
          <div className="sv-wrap">
            <div className="sv-head sv-head-center" data-sv-rv>
              <p className="sv-eyebrow">Built for clinical clarity</p>
              <h2 id="sv-outcomes-title" className="sv-h2">
                Time reclaimed from <span>repetitive admin.</span>
              </h2>
            </div>

            <dl className="sv-stats">
              {OUTCOME_STATS.map((s, i) => (
                <div key={s.label} className="sv-stat">
                  <dt>{s.label}</dt>
                  <dd>
                    <span>{counts[i].toFixed(s.dec)}</span>
                    <span className="sv-stat-suf">{s.suffix}</span>
                  </dd>
                  <span
                    className="sv-stat-bar"
                    style={{ '--k': String(counts[i] / s.v) } as CSSProperties}
                    aria-hidden="true"
                  />
                </div>
              ))}
            </dl>

            {/* Interactive Time Reclaimed Estimator */}
            <div className="sv-roi" data-sv-rv>
              <div className="sv-roi-copy">
                <p className="sv-eyebrow">Estimate your clinic’s impact</p>
                <h3 className="sv-h3">Give your team back the good part of the day.</h3>
                <p className="sv-body">
                  Adjust your daily outpatient load and monthly admissions to estimate monthly admin hours saved.
                </p>

                <div className="sv-range">
                  <label htmlFor="sv-opd-range" className="sv-range-top">
                    <span>Daily OPD patients</span>
                    <b>{patients} / day</b>
                  </label>
                  <input
                    id="sv-opd-range"
                    type="range"
                    min="10"
                    max="150"
                    step="5"
                    value={patients}
                    onChange={(e) => setPatients(Number(e.target.value))}
                  />
                  <div className="sv-range-scale">
                    <span>10 patients</span>
                    <span>150 patients</span>
                  </div>
                </div>

                <div className="sv-range">
                  <label htmlFor="sv-ipd-range" className="sv-range-top">
                    <span>Monthly IPD admissions</span>
                    <b>{ipd} / month</b>
                  </label>
                  <input
                    id="sv-ipd-range"
                    type="range"
                    min="0"
                    max="50"
                    step="2"
                    value={ipd}
                    onChange={(e) => setIpd(Number(e.target.value))}
                  />
                  <div className="sv-range-scale">
                    <span>0 admissions</span>
                    <span>50 admissions</span>
                  </div>
                </div>
              </div>

              <div className="sv-roi-result" aria-live="polite">
                <span className="sv-roi-orb" aria-hidden="true" />
                <small>Estimated time reclaimed</small>
                <div className="sv-roi-hours">
                  {reclaimedHours}
                  <em>hrs / mo</em>
                </div>
                <p className="sv-roi-sub">
                  More calm, connected hours for patient care, faster discharges and cleaner front-desk handoffs.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 8. DOCTORS & REVIEWS */}
        <section id="sv-doctors" className="sv-clinicians" aria-labelledby="sv-doctors-title">
          <div className="sv-wrap">
            <div className="sv-head sv-head-row" data-sv-rv>
              <div>
                <p className="sv-eyebrow">Healthcare professionals</p>
                <h2 id="sv-doctors-title" className="sv-h2">
                  Trusted by <span>practicing doctors.</span>
                </h2>
              </div>
              <p className="sv-body sv-head-aside">
                Independent clinics and multi-specialty practices shape how Svaasth simplifies daily OPD, Rx templates and stock.
              </p>
            </div>

            <ul className="sv-clin-grid">
              {visibleDoctors.map((doc, idx) => (
                <li
                  key={doc.photo}
                  className={`sv-clin${idx >= 4 ? ' is-in' : ''}`}
                  {...(idx < 4 ? { 'data-sv-rv': true } : {})}
                  style={{ '--d': `${(idx % 4) * 70}ms` } as CSSProperties}
                >
                  <article className="sv-clin-card">
                    <div className="sv-clin-img">
                      <img
                        className={`sv-portrait${doc.photo.includes('doctor2') ? ' sv-portrait-blend' : ''}`}
                        src={doc.photo}
                        alt={`${doc.name}, ${doc.role}`}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <div className="sv-clin-body">
                      <h3 className="sv-clin-name">{doc.name}</h3>
                      <p className="sv-clin-role">{doc.role}</p>
                      <p className="sv-clin-quote">“{doc.review}”</p>
                      <p className="sv-clin-foot">
                        <span className="sv-dot" aria-hidden="true" />
                        Svaasth HMS clinic
                      </p>
                    </div>
                  </article>
                </li>
              ))}
            </ul>

            {doctorReviews.length > 4 && (
              <div className="sv-clin-more">
                <button
                  type="button"
                  className="sv-btn sv-btn-soft sv-btn-sm"
                  onClick={() => setShowAllDoctors((s) => !s)}
                >
                  {showAllDoctors ? 'Show featured 4 doctors' : `View all ${doctorReviews.length} doctor reviews`}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* 9. PRICING */}
        <section id="sv-pricing" className="sv-pricing" aria-labelledby="sv-pricing-title">
          <div className="sv-wrap">
            <div className="sv-head sv-head-center" data-sv-rv>
              <p className="sv-eyebrow">Clear, upfront pricing</p>
              <h2 id="sv-pricing-title" className="sv-h2">
                Find your <span>right-sized plan.</span>
              </h2>
              <div className="sv-seg sv-seg-lg" role="radiogroup" aria-label="Hosting billing period">
                <button
                  type="button"
                  role="radio"
                  aria-checked={!annual}
                  className={!annual ? 'is-on' : ''}
                  onClick={() => setAnnual(false)}
                >
                  Monthly hosting
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={annual}
                  className={annual ? 'is-on' : ''}
                  onClick={() => setAnnual(true)}
                >
                  Annual <em>save 15%</em>
                </button>
                <span
                  className="sv-seg-thumb"
                  style={{ transform: `translateX(${annual ? 100 : 0}%)` }}
                  aria-hidden="true"
                />
              </div>
            </div>

            <ul className="sv-plans" aria-live="polite">
              {PLANS.map((plan, idx) => {
                const monthlyFee = annual ? plan.annualMonthly : plan.monthly;
                return (
                  <li
                    key={plan.name}
                    className={`sv-plan${plan.featured ? ' is-featured' : ''}`}
                    data-sv-rv
                    style={{ '--d': `${idx * 80}ms` } as CSSProperties}
                  >
                    {plan.featured && <span className="sv-plan-flag">Most popular</span>}
                    <h3 className="sv-plan-name">{plan.name}</h3>
                    <p className="sv-plan-price">
                      <span className="sv-roll" key={`${plan.name}-${annual}`}>
                        ₹{monthlyFee.toLocaleString('en-IN')}
                      </span>
                      <span className="sv-plan-per">/ mo {annual ? '· billed yr' : 'hosting'}</span>
                    </p>
                    <p className="sv-plan-visit">{plan.visit}</p>
                    <p className="sv-plan-note">{plan.note}</p>
                    <ul className="sv-plan-feats">
                      {plan.feats.map((feat) => (
                        <li key={feat}>
                          <Icon name="check" />
                          {feat}
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      className={`sv-btn ${plan.featured ? 'sv-btn-primary' : 'sv-btn-soft'} sv-btn-block`}
                      onClick={() => openDemoDialog(`Plan enquiry: ${plan.name}`)}
                    >
                      {plan.cta}
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="sv-addon" data-sv-rv>
              <div>
                <div className="sv-addon-title">
                  <span className="sv-dot" aria-hidden="true" />
                  <span>Add-on: Svaasth Connect for WhatsApp</span>
                  <span className="sv-addon-tag">Official Meta Cloud API</span>
                </div>
                <p>
                  Automated patient bookings, live OPD queue alerts, letterhead Rx PDF delivery and follow-up reminders.{' '}
                  <strong>₹15,000</strong> one-time setup + <strong>₹10,000/yr</strong> cloud webhook hosting.
                </p>
              </div>
              <a href="/svaasth-connect" className="sv-btn sv-btn-primary sv-btn-sm">
                Explore WhatsApp Connect <Icon name="arrow" className="sv-ico-arrow" />
              </a>
            </div>

            <p className="sv-footnote sv-footnote-center">
              Zero per-patient commissions. Dedicated isolated cloud database included in all plans.
            </p>
          </div>
        </section>

        {/* 10. FAQ ACCORDION */}
        <section id="sv-faq" className="sv-faq" aria-labelledby="sv-faq-title">
          <div className="sv-wrap sv-faq-grid">
            <div data-sv-rv>
              <p className="sv-eyebrow">Frequently asked questions</p>
              <h2 id="sv-faq-title" className="sv-h2">Clarity before you begin.</h2>
              <p className="sv-body sv-faq-aside">
                Have a specific specialty workflow question? Message or call our team directly on{' '}
                <a href="https://wa.me/917796308778" target="_blank" rel="noreferrer">
                  WhatsApp (+91 77963 08778)
                </a>
                .
              </p>
            </div>

            <div className="sv-acc">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className={`sv-acc-item${isOpen ? ' is-open' : ''}`}>
                    <h3 className="sv-acc-h">
                      <button
                        type="button"
                        id={`sv-faq-b${idx}`}
                        aria-expanded={isOpen}
                        aria-controls={`sv-faq-p${idx}`}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                      >
                        {item.q}
                        <span className="sv-acc-ico" aria-hidden="true">
                          <Icon name="plus" />
                        </span>
                      </button>
                    </h3>
                    <div
                      id={`sv-faq-p${idx}`}
                      role="region"
                      aria-labelledby={`sv-faq-b${idx}`}
                      className="sv-acc-panel"
                      aria-hidden={!isOpen}
                    >
                      <div>
                        <p>{item.a}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 11. CLOSING EMERALD CTA BAND */}
        <section className="sv-cta" aria-labelledby="sv-cta-title">
          <div className="sv-wrap">
            <div className="sv-cta-card" data-sv-rv>
              <span className="sv-cta-orb" aria-hidden="true" />
              <div className="sv-cta-copy">
                <p className="sv-eyebrow sv-cta-eyebrow">Care, connected</p>
                <h2 id="sv-cta-title" className="sv-h2 sv-cta-title">
                  Your clinic could run calmer this week.
                </h2>
                <p className="sv-cta-sub">
                  A friendly 15-minute walkthrough configured around your doctors, rooms, letterheads and specialty workflows.
                </p>
                <div className="sv-cta-btns">
                  <button type="button" className="sv-btn sv-btn-light" onClick={() => openDemoDialog()}>
                    Book a walkthrough <Icon name="arrow" className="sv-ico-arrow" />
                  </button>
                  <button type="button" className="sv-btn sv-btn-outline-light" onClick={openVideoDialog}>
                    <Icon name="play" /> Watch product demo
                  </button>
                </div>
                <div className="sv-cta-meta">
                  <span><Icon name="check" /> 24-hour white-label launch</span>
                  <span><Icon name="check" /> Zero per-patient fee</span>
                  <span><Icon name="check" /> No commitment</span>
                </div>
              </div>

              <div className="sv-cta-visual">
                <Suspense
                  fallback={
                    <div className="logo-orbit-scene">
                      <img src="/Svaasth_logo.png" alt="" className="logo-orbit-fallback" />
                    </div>
                  }
                >
                  <LogoOrbit scale={1.32} />
                </Suspense>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 12. DEEP FOREST FOOTER */}
      <footer className="sv-foot">
        <div className="sv-wrap">
          <p className="sv-emergency">
            <strong>100% white-label · Private hospital cloud.</strong> Your hospital’s brand, templates, UHID series and records reside in an isolated database built solely for your care team.
          </p>

          <div className="sv-foot-grid">
            <div className="sv-foot-brand">
              <a
                href="#sv-top"
                className="sv-logo sv-logo-card"
                aria-label="Svaasth HMS, home"
                onClick={(e) => {
                  e.preventDefault();
                  smoothScrollTo('sv-top');
                }}
              >
                <img className="sv-logo-wordmark" src="/svaasth.png" alt="Svaasth HMS — Hospital Management System" />
              </a>
              <p>Thoughtful hospital and clinic management software built for everyday Indian healthcare teams.</p>
            </div>

            <div>
              <p className="sv-foot-h">Platform</p>
              <ul>
                <li><a href="#sv-services">OPD &amp; Reception</a></li>
                <li><a href="#sv-workflow">Care Journey</a></li>
                <li><a href="/svaasth-connect">WhatsApp Connect</a></li>
                <li><a href="#sv-pricing">Pricing</a></li>
                <li><a href="#sv-faq">FAQ</a></li>
              </ul>
            </div>

            <div>
              <p className="sv-foot-h">Solutions</p>
              <ul>
                <li><a href="/hospital-management-software">Hospital Software</a></li>
                <li><a href="/clinic-management-software">Clinic Software</a></li>
                <li><a href="/opd-management-software">OPD Queue Software</a></li>
                <li><a href="/hospital-billing-software">Hospital Billing</a></li>
                <li><a href="/digital-prescription-software">Digital Prescriptions</a></li>
              </ul>
            </div>

            <div>
              <p className="sv-foot-h">Company</p>
              <ul>
                <li><a href="/about">About Svaasth</a></li>
                <li><a href="/contact">Contact Team</a></li>
                <li><a href="/privacy">Privacy Policy</a></li>
                <li><a href="/terms">Terms of Use</a></li>
                <li><a href="/refund-policy">Refunds &amp; Cancellations</a></li>
              </ul>
            </div>

            <div>
              <p className="sv-foot-h">Direct Contact</p>
              <ul>
                <li><a href="tel:+917796308778">+91 77963 08778</a></li>
                <li><a href="mailto:nityom@svaasth.in">nityom@svaasth.in</a></li>
                <li><a href="https://wa.me/917796308778" target="_blank" rel="noreferrer">WhatsApp Support</a></li>
                <li>Pune, Maharashtra, India</li>
              </ul>
            </div>
          </div>

          <div className="sv-foot-legal">
            <span>© {new Date().getFullYear()} Svaasth HMS · Built for Indian healthcare</span>
            <span className="sv-foot-legal-links">
              <a href="/privacy">Privacy</a>
              <a href="/terms">Terms</a>
              <a href="/refund-policy">Refunds</a>
              <a href="/contact">Support</a>
            </span>
          </div>
        </div>
      </footer>

      {/* NATIVE MODAL DIALOG: BOOK WALKTHROUGH */}
      <dialog
        ref={demoDialogRef}
        className="sv-dialog"
        aria-labelledby="sv-dlg-title"
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <div className="sv-dialog-in">
          <button
            type="button"
            className="sv-dialog-close"
            aria-label="Close walkthrough form"
            onClick={() => demoDialogRef.current?.close()}
          >
            <Icon name="close" />
          </button>

          {!submitted ? (
            <>
              <p className="sv-eyebrow">Product walkthrough</p>
              <h1 id="sv-dlg-title">Let’s see what fits your clinic.</h1>
              <p className="sv-dialog-sub">
                Tell us a little about your hospital or clinic and we’ll tailor a 15-minute tour to your specialty.
              </p>

              {preferredSlotNote && (
                <div className="sv-dialog-slot-pill">
                  <span className="sv-dot" aria-hidden="true" />
                  <span>Selected: {preferredSlotNote}</span>
                </div>
              )}

              <form onSubmit={submitDemo}>
                <label>
                  Hospital or clinic name
                  <input
                    required
                    autoFocus
                    value={form.hospital}
                    placeholder="e.g. Apex Multispeciality Hospital"
                    onChange={(e) => setForm({ ...form, hospital: e.target.value })}
                  />
                </label>

                <label>
                  Doctor or contact person
                  <input
                    required
                    value={form.doctor}
                    placeholder="e.g. Dr. Rajesh Sharma"
                    onChange={(e) => setForm({ ...form, doctor: e.target.value })}
                  />
                </label>

                <div className="sv-dialog-row">
                  <label>
                    Phone / WhatsApp
                    <input
                      required
                      type="tel"
                      value={form.phone}
                      placeholder="+91 98••• •••••"
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </label>
                  <label>
                    City
                    <input
                      required
                      value={form.city}
                      placeholder="Pune / Mumbai / Delhi"
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                    />
                  </label>
                </div>

                <label>
                  Your specialty
                  <select
                    value={form.specialty}
                    onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                  >
                    <option>Orthopaedics</option>
                    <option>Obstetrics &amp; Gynecology</option>
                    <option>Dental Clinic</option>
                    <option>Multi-Specialty Hospital</option>
                    <option>General Surgery / Daycare</option>
                    <option>Other</option>
                  </select>
                </label>

                {submitError && (
                  <p className="sv-dialog-err" role="alert">
                    {submitError}{' '}
                    <a href="https://wa.me/917796308778" target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>
                      Open WhatsApp
                    </a>
                  </p>
                )}

                <button type="submit" className="sv-btn sv-btn-primary sv-btn-block" disabled={sending}>
                  {sending ? 'Sending request…' : 'Send walkthrough request'}
                  <Icon name="arrow" className="sv-ico-arrow" />
                </button>
              </form>

              <p className="sv-dialog-privacy">
                <Icon name="lock" /> Your details are only used to arrange your walkthrough.
              </p>
            </>
          ) : (
            <div className="sv-dialog-success">
              <div className="sv-dialog-success-ico">
                <Icon name="check" />
              </div>
              <h1 id="sv-dlg-title">Walkthrough request received</h1>
              <p>Thanks for reaching out. The Svaasth team will message you shortly to confirm your tailored tour.</p>
              <button
                type="button"
                className="sv-btn sv-btn-soft"
                onClick={() => demoDialogRef.current?.close()}
              >
                Done
              </button>
            </div>
          )}
        </div>
      </dialog>

      {/* NATIVE MODAL DIALOG: PRODUCT DEMO VIDEO */}
      <dialog
        ref={videoDialogRef}
        className="sv-dialog sv-dialog-video"
        aria-labelledby="sv-vid-title"
        onClose={handleVideoClose}
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <div className="sv-dialog-in">
          <button
            type="button"
            className="sv-dialog-close"
            aria-label="Close product video"
            onClick={() => videoDialogRef.current?.close()}
          >
            <Icon name="close" />
          </button>
          <p className="sv-eyebrow">See Svaasth in motion</p>
          <h1 id="sv-vid-title">One calm workflow for every busy day.</h1>
          <div className="sv-video-box">
            <video
              ref={videoElRef}
              controls
              playsInline
              preload="metadata"
              aria-label="Svaasth hospital management software product demo"
            >
              <source src="/demo-video.mp4" type="video/mp4" />
              <source src="/demo-video.mov" type="video/quicktime" />
            </video>
          </div>
        </div>
      </dialog>
      <button
        type="button"
        className={`sv-top-btn${showTop ? ' is-show' : ''}`}
        aria-label="Back to top"
        title="Back to top"
        onClick={() => smoothScrollTo('sv-top')}
      >
        <Icon name="arrowUp" />
      </button>
    </div>
  );
}

export default App;
