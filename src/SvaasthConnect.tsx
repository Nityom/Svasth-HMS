import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { animate } from 'framer-motion';
import './svaasth-landing.css';

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */
type BridgeAction = 'book' | 'queue' | 'rx' | 'remind';

const BRIDGE_SCENES: Record<
  BridgeAction,
  {
    label: string;
    patientMsg: string;
    botReply: string;
    activeTokenIndex: number;
    syncStatus: string;
  }
> = {
  book: {
    label: 'Book Dr. Sharma',
    patientMsg: 'Namaste! Book Dr. Rajesh Sharma for knee pain today.',
    botReply: 'Slot confirmed for Today 11:30 AM. Token #04 · Room 02 synced to your chart.',
    activeTokenIndex: 2,
    syncStatus: 'New booking pushed to Svaasth HMS · Token #04 created',
  },
  queue: {
    label: 'Queue status',
    patientMsg: 'How many patients are ahead for Token #04?',
    botReply: 'Dr. Sharma is currently consulting Token #02. You are 2nd in queue (~15 min).',
    activeTokenIndex: 0,
    syncStatus: 'Live OPD room progress read directly from doctor console',
  },
  rx: {
    label: 'Get Rx PDF',
    patientMsg: 'Send my digital prescription PDF',
    botReply: 'Signed letterhead PDF Rx_Anaya_Deshmukh.pdf delivered securely to this chat.',
    activeTokenIndex: 2,
    syncStatus: 'Prescription signed in Svaasth HMS · PDF pushed via API',
  },
  remind: {
    label: 'Follow-up alert',
    patientMsg: 'Confirm follow-up on Wed, 4 Nov',
    botReply: 'Follow-up confirmed for Wednesday, 4 Nov at 11:00 AM with Dr. Sharma.',
    activeTokenIndex: 1,
    syncStatus: '7-day follow-up marked confirmed on receptionist schedule',
  },
};

const HMS_BOARD_ROWS = [
  { token: '#02', name: 'Ramesh Kulkarni', uhid: 'CRX-0982 · 11:10 AM', status: 'In Room 02' },
  { token: '#03', name: 'Priya Patil', uhid: 'CRX-1015 · 11:20 AM', status: 'Waiting Lobby' },
  { token: '#04', name: 'Anaya Deshmukh', uhid: 'CRX-1042 · WhatsApp', status: 'Auto-Synced' },
];

const CONNECT_CAPABILITIES = [
  {
    icon: 'calendar',
    title: '24/7 self-service booking',
    desc: 'Patients book, reschedule or inspect open clinic slots at any hour without calling reception.',
  },
  {
    icon: 'msg',
    title: 'Live OPD queue alerts',
    desc: 'Automatic token progression notices prevent crowded lobbies and calm anxious waiting rooms.',
  },
  {
    icon: 'rx',
    title: 'Letterhead Rx PDF delivery',
    desc: 'Every finalized consultation automatically sends the clinic’s signed PDF prescription and receipt.',
  },
  {
    icon: 'save',
    title: '65% fewer missed visits',
    desc: 'Timed 24-hour and 2-hour follow-up reminders with one-tap confirmation or rescheduling.',
  },
  {
    icon: 'lock',
    title: 'Official Meta Business tick',
    desc: 'Operate cleanly on your own verified clinic number through official Meta WhatsApp Cloud API.',
  },
  {
    icon: 'bill',
    title: 'Two-way HMS synchronization',
    desc: 'Zero copy-pasting — UHIDs, OPD tokens, payments and prescriptions stay in continuous lockstep.',
  },
] as const;

const WORKFLOW_STEPS = [
  {
    num: '01',
    role: 'Patient outreach',
    title: 'Instant QR & Google Maps entry',
    desc: 'Patients scan a front-desk standee or tap your clinic WhatsApp link. No mobile app installs or logins.',
  },
  {
    num: '02',
    role: 'Slot triage',
    title: '30-second doctor & slot picker',
    desc: 'Guided replies display real-time doctor availability and lock a confirmed slot straight inside chat.',
  },
  {
    num: '03',
    role: 'Reception automation',
    title: 'UHID creation & Token #04 sync',
    desc: 'New bookings appear on Svaasth HMS within 0.4s with a verified UHID and digital slip pushed back.',
  },
  {
    num: '04',
    role: 'Lobby calm',
    title: 'Automated OPD delay & turn pings',
    desc: 'Patients step in right when their turn nears instead of overcrowding your clinic waiting area.',
  },
  {
    num: '05',
    role: 'Clinical handover',
    title: 'Official PDF Rx & lab reports',
    desc: 'Doctor-signed prescriptions and diagnostic test PDFs land directly in the patient’s WhatsApp thread.',
  },
  {
    num: '06',
    role: 'Retention',
    title: 'Smart medication & return follow-ups',
    desc: 'Automated schedule check-ins boost repeat adherence and cut clinic no-shows by up to 65%.',
  },
] as const;

const CONNECT_FAQS = [
  {
    q: 'Can we use our existing clinic phone number for Svaasth Connect?',
    a: 'Yes. You can use an existing landline or mobile number provided it is not registered on a standard personal WhatsApp app. We handle onboarding or assign a dedicated clinic business line.',
  },
  {
    q: 'Do patients need to download a separate clinic app?',
    a: 'No. Everything operates natively inside standard WhatsApp that your patients already open every day.',
  },
  {
    q: 'How does Svaasth Connect connect with our hospital HMS?',
    a: 'It integrates natively over two-way real-time webhooks with Svaasth HMS — every token, patient UHID, PDF Rx and receipt syncs automatically.',
  },
  {
    q: 'What is included in the ₹15,000 one-time setup?',
    a: 'Meta WhatsApp Business Cloud API account onboarding, green tick guidance, webhook setup, custom clinic conversation tree and staff training.',
  },
  {
    q: 'What does the ₹10,000 annual fee cover?',
    a: 'Dedicated webhook cloud hosting, 99.9% uptime SLA, ongoing Meta API upgrades, doctor roster edits and priority technical support.',
  },
  {
    q: 'Are Meta conversation fees included?',
    a: 'Meta bills standard per-conversation fees (a few paise per chat in India) directly to your Meta billing account with zero Svaasth markup.',
  },
] as const;

const CONNECT_NAV = [
  { label: 'Full platform', href: '/' },
  { label: 'Capabilities', id: 'svc-capabilities' },
  { label: 'Workflow', id: 'svc-workflow' },
  { label: 'Flows', id: 'svc-flows' },
  { label: 'Pricing', id: 'svc-pricing' },
  { label: 'FAQ', id: 'svc-faq' },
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
  } else if (name === 'rx') {
    g = (
      <>
        <path {...p} d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5Z" />
        <path {...p} d="M14 3.5V8.5h5M9 13h6M9 16.5h4" />
      </>
    );
  } else if (name === 'save') {
    g = (
      <>
        <path {...p} d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" />
        <path {...p} d="M17 21v-8H7v8M7 3v5h8" />
      </>
    );
  } else if (name === 'bill') {
    g = (
      <>
        <path {...p} d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
        <path {...p} d="M9 8.5h6M9 12.5h6M9 16h3.5" />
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

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function SvaasthConnect() {
  const rootRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const flowsRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelScrollRef = useRef<() => void>(() => {});

  const [scrolled, setScrolled] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState('svc-capabilities');
  const [navPill, setNavPill] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  const [bridgeAction, setBridgeAction] = useState<BridgeAction>('book');
  const [activeWfStep, setActiveWfStep] = useState(0);
  const [activeScenario, setActiveScenario] = useState<'booking' | 'queue' | 'prescription' | 'reminder'>('booking');
  const [flowProgress, setFlowProgress] = useState(0.25);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [form, setForm] = useState({
    hospital: '',
    doctor: '',
    phone: '',
    city: '',
    specialty: 'Multispecialty Hospital',
  });

  const scene = BRIDGE_SCENES[bridgeAction];

  // Sliding navbar pill highlight
  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl) return;
    const measure = () => {
      const link = navEl.querySelector<HTMLElement>(`[data-nav="${activeNav}"]`);
      if (link) setNavPill({ x: link.offsetLeft, y: link.offsetTop, w: link.offsetWidth, h: link.offsetHeight });
    };
    measure();
    const win = navEl.ownerDocument.defaultView;
    const ro = win && 'ResizeObserver' in win ? new win.ResizeObserver(measure) : null;
    ro?.observe(navEl);
    return () => ro?.disconnect();
  }, [activeNav, scrolled]);

  // Scroll sync + cursor breathing orb + intersection reveals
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

    const navIds = ['svc-capabilities', 'svc-workflow', 'svc-flows', 'svc-pricing', 'svc-faq'];
    const navSections = navIds.map((id) => doc.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));
    const wfCards = Array.from(root.querySelectorAll<HTMLElement>('[data-wf-step]'));
    const scenarios: Array<'booking' | 'queue' | 'prescription' | 'reminder'> = ['booking', 'queue', 'prescription', 'reminder'];

    let raf = 0;
    let lastScrolled = false;
    let lastShowTop = false;
    let lastWf = -1;
    let lastScenIdx = -1;

    const update = () => {
      raf = 0;
      const y = win.scrollY || doc.documentElement.scrollTop;
      const isS = y > 16;
      if (isS !== lastScrolled) {
        lastScrolled = isS;
        setScrolled(isS);
      }
      const shTop = y > 520;
      if (shTop !== lastShowTop) {
        lastShowTop = shTop;
        setShowTop(shTop);
      }

      const probe = win.innerHeight * 0.35;
      for (let i = navSections.length - 1; i >= 0; i--) {
        if (navSections[i].getBoundingClientRect().top <= probe) {
          setActiveNav(navSections[i].id);
          break;
        }
      }

      // Auto-highlight Continuous Workflow step closest to viewport center
      if (wfCards.length) {
        const mid = win.innerHeight * 0.5;
        let bestWf = 0;
        let bestDist = Infinity;
        wfCards.forEach((el, idx) => {
          const rect = el.getBoundingClientRect();
          const dist = Math.abs(rect.top + rect.height / 2 - mid);
          if (dist < bestDist) {
            bestDist = dist;
            bestWf = idx;
          }
        });
        if (bestWf !== lastWf) {
          lastWf = bestWf;
          setActiveWfStep(bestWf);
        }
      }

      // Auto-advance Interactive Preview patient conversation scenario on scroll
      const runway = flowsRef.current;
      if (runway && win.innerWidth > 960) {
        const rect = runway.getBoundingClientRect();
        const span = Math.max(1, runway.offsetHeight - win.innerHeight);
        const rawProg = Math.min(0.999, Math.max(0, -rect.top / span));
        const idx = Math.min(3, Math.floor(rawProg * 4));
        setFlowProgress(Math.max(0.25, (idx + 1) * 0.25));
        if (idx !== lastScenIdx) {
          lastScenIdx = idx;
          setActiveScenario(scenarios[idx]);
        }
      }
    };
    const onScroll = () => {
      if (!raf) raf = win.requestAnimationFrame(update);
    };
    update();
    win.addEventListener('scroll', onScroll, { passive: true });
    win.addEventListener('resize', onScroll);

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
    const onMove = (e: PointerEvent) => {
      if (reduce || e.pointerType !== 'mouse') return;
      tx = (e.clientX / win.innerWidth - 0.5) * 2;
      ty = (e.clientY / win.innerHeight - 0.5) * 2;
      if (!orbRaf) orbRaf = win.requestAnimationFrame(tick);
    };
    win.addEventListener('pointermove', onMove, { passive: true });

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

    return () => {
      win.cancelAnimationFrame(fixRaf);
      restoreBody?.();
      if (raf) win.cancelAnimationFrame(raf);
      if (orbRaf) win.cancelAnimationFrame(orbRaf);
      win.removeEventListener('scroll', onScroll);
      win.removeEventListener('resize', onScroll);
      win.removeEventListener('pointermove', onMove);
      revealIo.disconnect();
      root.classList.remove('sv-js');
    };
  }, []);

  // Light-dismiss fallback for native <dialog>
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg || 'closedBy' in HTMLDialogElement.prototype) return;
    let pressedOutside = false;
    const outside = (e: PointerEvent) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) dlg.close();
    };
    dlg.addEventListener('pointerdown', onDown);
    dlg.addEventListener('pointerup', onUp);
    return () => {
      dlg.removeEventListener('pointerdown', onDown);
      dlg.removeEventListener('pointerup', onUp);
    };
  }, []);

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
    const stop = () => cancelScrollRef.current();
    window.addEventListener('wheel', stop, { passive: true, once: true });
    window.addEventListener('touchstart', stop, { passive: true, once: true });
    const controls = animate(startY, targetY, {
      duration: Math.min(1.15, Math.max(0.55, dist / 1800)),
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (val) => window.scrollTo(0, val),
      onComplete: () => {
        window.removeEventListener('wheel', stop);
        window.removeEventListener('touchstart', stop);
      },
    });
    cancelScrollRef.current = () => {
      controls.stop();
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
    };
  };

  const selectFlowScenario = (id: 'booking' | 'queue' | 'prescription' | 'reminder', idx: number) => {
    setActiveScenario(id);
    setFlowProgress((idx + 1) * 0.25);
    const runway = flowsRef.current;
    if (!runway || window.innerWidth <= 960) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const runwayTop = window.scrollY + runway.getBoundingClientRect().top;
    const span = Math.max(0, runway.offsetHeight - window.innerHeight);
    const targetY = runwayTop + span * (idx * 0.25 + 0.06);
    if (reduce) {
      window.scrollTo(0, targetY);
      return;
    }
    cancelScrollRef.current();
    const controls = animate(window.scrollY, targetY, {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (val) => window.scrollTo(0, val),
    });
    cancelScrollRef.current = () => controls.stop();
  };

  const scrollToWfStep = (idx: number) => {
    const el = rootRef.current?.querySelectorAll<HTMLElement>('[data-wf-step]')[idx];
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      el.scrollIntoView({ behavior: 'auto', block: 'center' });
      return;
    }
    cancelScrollRef.current();
    const targetY = Math.max(0, window.scrollY + el.getBoundingClientRect().top - window.innerHeight * 0.38);
    const controls = animate(window.scrollY, targetY, {
      duration: 0.62,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (val) => window.scrollTo(0, val),
    });
    cancelScrollRef.current = () => controls.stop();
  };

  const openDemo = () => {
    setSubmitted(false);
    setSubmitError('');
    dialogRef.current?.showModal();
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
          _subject: `New Svaasth Connect Demo Request — ${form.hospital}`,
          _template: 'table',
          Product: 'Svaasth Connect for WhatsApp',
          'Hospital or clinic': form.hospital,
          'Doctor or contact person': form.doctor,
          'Phone / WhatsApp': form.phone,
          City: form.city,
          Specialty: form.specialty,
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

  return (
    <div ref={rootRef} className="sv">
      <a className="sv-skip" href="#sv-main">Skip to content</a>

      {/* FLOATING CAPSULE NAVBAR */}
      <header className={`sv-nav${scrolled ? ' is-scrolled' : ''}${menuOpen ? ' is-open' : ''}`}>
        <div className="sv-nav-in">
          <a href="/" className="sv-logo" aria-label="Svaasth HMS, home">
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
            {CONNECT_NAV.map((item) =>
              item.href ? (
                <a key={item.label} href={item.href}>
                  {item.label}
                </a>
              ) : (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  data-nav={item.id}
                  className={activeNav === item.id ? 'is-active' : ''}
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveNav(item.id!);
                    smoothScrollTo(item.id!);
                  }}
                >
                  {item.label}
                </a>
              ),
            )}
          </nav>

          <div className="sv-nav-end">
            <a href="tel:+917796308778" className="sv-nav-phone">+91 77963 08778</a>
            <button type="button" className="sv-btn sv-btn-primary sv-btn-sm sv-btn-nav-hide" onClick={openDemo}>
              Get WhatsApp setup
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
          {CONNECT_NAV.map((item) =>
            item.href ? (
              <a key={item.label} href={item.href} onClick={() => setMenuOpen(false)}>
                {item.label}
              </a>
            ) : (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  smoothScrollTo(item.id!);
                }}
              >
                {item.label}
              </a>
            ),
          )}
          <a href="tel:+917796308778" onClick={() => setMenuOpen(false)}>
            Call +91 77963 08778
          </a>
          <a
            href="#svc-top"
            onClick={(e) => {
              e.preventDefault();
              setMenuOpen(false);
              openDemo();
            }}
          >
            <strong>Get WhatsApp setup</strong>
            <Icon name="arrow" />
          </a>
        </div>
      </header>

      <main id="sv-main">
        {/* CENTERED HERO + WIDE DUAL-BRIDGE WHATSAPP <-> HMS STAGE */}
        <section id="svc-top" className="svc-hero" aria-labelledby="svc-hero-title">
          <div className="sv-orb" aria-hidden="true">
            <span className="sv-orb-a" />
            <span className="sv-orb-b" />
            <span className="sv-orb-c" />
          </div>

          <div className="sv-wrap">
            <div className="svc-hero-center">
              <p className="sv-badge">
                <span className="sv-dot" aria-hidden="true" />
                Official Meta WhatsApp Business Cloud API · Built for Svaasth HMS
              </p>
              <h1 id="svc-hero-title" className="sv-h1">
                Your front desk, inside <span>WhatsApp.</span>
              </h1>
              <p className="sv-lede">
                Patients book consultations in 30 seconds, track live OPD queue tokens and receive letterhead prescriptions directly in WhatsApp — zero app installs, zero manual entry.
              </p>
              <div className="sv-hero-ctas">
                <button type="button" className="sv-btn sv-btn-primary" onClick={openDemo}>
                  Request WhatsApp setup <Icon name="arrow" className="sv-ico-arrow" />
                </button>
                <a
                  href="https://wa.me/917796308778?text=Hi%20Svaasth%20team,%20I%20am%20interested%20in%20Svaasth%20Connect%20for%20WhatsApp."
                  target="_blank"
                  rel="noreferrer"
                  className="sv-btn sv-btn-ghost"
                >
                  <Icon name="msg" /> Chat with our team
                </a>
              </div>
            </div>

            {/* Distinct Dual-Bridge Interactive Stage */}
            <div className="svc-bridge" aria-label="Live two-way sync between WhatsApp and Svaasth HMS reception queue">
              {/* Left: Live Clinic WhatsApp Assistant */}
              <div className="svc-bridge-wa">
                <div className="svc-wa-head">
                  <div className="svc-wa-head-l">
                    <span className="svc-wa-av" aria-hidden="true">AH</span>
                    <div>
                      <b>Apex Hospital <span className="sv-wa-tick" aria-hidden="true">✓</span></b>
                      <small>Official clinic assistant</small>
                    </div>
                  </div>
                  <small>10:14 AM</small>
                </div>

                <div className="svc-wa-body">
                  <p className="sv-msg sv-msg-me" style={{ fontSize: 14 }}>{scene.patientMsg}</p>
                  <div className="sv-msg sv-msg-slip" style={{ width: '100%' }}>
                    <div className="sv-slip-head">
                      <Icon name="check" /> Clinic assistant reply
                    </div>
                    <div className="sv-slip-meta">{scene.botReply}</div>
                  </div>
                </div>

                <div className="svc-wa-actions" role="radiogroup" aria-label="Try patient command">
                  {(Object.keys(BRIDGE_SCENES) as BridgeAction[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={bridgeAction === key}
                      className={`svc-wa-act${bridgeAction === key ? ' is-on' : ''}`}
                      onClick={() => setBridgeAction(key)}
                    >
                      {BRIDGE_SCENES[key].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Right: Live Svaasth HMS OPD Roster */}
              <div className="svc-bridge-hms">
                <div className="svc-hms-head">
                  <b><span className="sv-dot" aria-hidden="true" /> Svaasth HMS · Live OPD Queue</b>
                  <span className="svc-hms-sync">Latency 0.4s</span>
                </div>

                <div className="svc-hms-list">
                  {HMS_BOARD_ROWS.map((row, idx) => (
                    <div key={row.token} className={`svc-hms-row${scene.activeTokenIndex === idx ? ' is-active' : ''}`}>
                      <div className="svc-hms-row-l">
                        <span className="svc-hms-num">{row.token}</span>
                        <div>
                          <b>{row.name}</b>
                          <small>{row.uhid}</small>
                        </div>
                      </div>
                      <span className="svc-hms-pill">{row.status}</span>
                    </div>
                  ))}
                </div>

                <div className="svc-hms-foot">
                  <span>{scene.syncStatus}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HAIRLINE METRIC RIBBON */}
        <section className="svc-ribbon" aria-label="Svaasth Connect key metrics">
          <div className="sv-wrap">
            <div className="svc-ribbon-grid">
              <div className="svc-ribbon-item">
                <strong>500M+</strong>
                <span>WhatsApp users in India</span>
              </div>
              <div className="svc-ribbon-item">
                <strong>-65%</strong>
                <span>Clinic no-show drop</span>
              </div>
              <div className="svc-ribbon-item">
                <strong>&lt; 30s</strong>
                <span>Average slot booking time</span>
              </div>
              <div className="svc-ribbon-item">
                <strong>99.9%</strong>
                <span>Webhook uptime guarantee</span>
              </div>
            </div>
          </div>
        </section>

        {/* 3x2 CLEAN ARCHITECTURAL CAPABILITIES GRID */}
        <section id="svc-capabilities" className="sv-services" aria-labelledby="svc-cap-h">
          <div className="sv-wrap">
            <div className="sv-head" data-sv-rv>
              <p className="sv-eyebrow">Capabilities</p>
              <h2 id="svc-cap-h" className="sv-h2">
                Built for everyday <span>Indian clinical practice.</span>
              </h2>
            </div>

            <div className="svc-grid3">
              {CONNECT_CAPABILITIES.map((cap, idx) => (
                <article
                  key={cap.title}
                  className="svc-cap-card"
                  data-sv-rv
                  style={{ '--d': `${(idx % 3) * 70}ms` } as CSSProperties}
                >
                  <span className="sv-svc-ico">
                    <Icon name={cap.icon} />
                  </span>
                  <h3>{cap.title}</h3>
                  <p>{cap.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* TWO-COLUMN STICKY INTRO + 6-STEP SCROLL-DRIVEN TIMELINE */}
        <section id="svc-workflow" className="svc-timeline-sec" aria-labelledby="svc-wf-h">
          <div className="sv-wrap svc-timeline-layout">
            <div className="svc-timeline-sticky" data-sv-rv>
              <p className="sv-eyebrow">Continuous workflow</p>
              <h2 id="svc-wf-h" className="sv-h2">
                How the WhatsApp loop operates.
              </h2>
              <p className="sv-body">
                Six automated touchpoints connect patient convenience directly with your front desk, doctor console and pharmacy.
              </p>

              <div className="svc-wf-rail" aria-hidden="true">
                {WORKFLOW_STEPS.map((st, idx) => (
                  <button
                    key={st.num}
                    type="button"
                    aria-label={`Jump to step ${st.num}: ${st.title}`}
                    className={`svc-wf-pip${idx <= activeWfStep ? ' is-on' : ''}`}
                    onClick={() => scrollToWfStep(idx)}
                  />
                ))}
              </div>
              <p className="svc-wf-live" aria-live="polite">
                {WORKFLOW_STEPS[activeWfStep].num} / 06 · {WORKFLOW_STEPS[activeWfStep].title}
              </p>

              <div className="sv-step-cta">
                <button type="button" className="sv-btn sv-btn-primary sv-btn-sm" onClick={openDemo}>
                  Book WhatsApp demo <Icon name="arrow" className="sv-ico-arrow" />
                </button>
              </div>
            </div>

            <ol className="svc-steps-list">
              {WORKFLOW_STEPS.map((st, idx) => (
                <li
                  key={st.num}
                  data-wf-step
                  className={`svc-step-card${activeWfStep === idx ? ' is-active' : ''}`}
                  onClick={() => scrollToWfStep(idx)}
                >
                  <span className="svc-step-badge">{st.num}</span>
                  <div>
                    <small>{st.role}</small>
                    <h3>{st.title}</h3>
                    <p>{st.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* DEEP FOREST STICKY SCROLL-SCRUBBED SPOTLIGHT */}
        <section id="svc-flows" ref={flowsRef} className="sv-wrap svc-flows-runway" aria-labelledby="svc-flow-h">
          <div className="svc-spotlight">
            <div className="sv-wrap sv-virtual-grid">
              <div>
                <p className="sv-eyebrow">Interactive preview</p>
                <h2 id="svc-flow-h" className="sv-h2">
                  Patient conversations across every visit stage.
                </h2>
                <p className="sv-body">
                  Scroll through this section — or select a pill below — to watch patients move from booking to queue updates, digital Rx PDFs and follow-ups.
                </p>

                <div className="sv-scenario-tabs" role="radiogroup" aria-label="Conversation scenario">
                  {(
                    [
                      { id: 'booking', label: '1. Booking' },
                      { id: 'queue', label: '2. Live Queue' },
                      { id: 'prescription', label: '3. Digital Rx' },
                      { id: 'reminder', label: '4. Follow-up' },
                    ] as const
                  ).map((tab, idx) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="radio"
                      aria-checked={activeScenario === tab.id}
                      className={`svc-scenario-btn${activeScenario === tab.id ? ' is-on' : ''}`}
                      onClick={() => selectFlowScenario(tab.id, idx)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="svc-flow-track" aria-hidden="true">
                  <div className="svc-flow-fill" style={{ width: `${flowProgress * 100}%` }} />
                </div>
                <p className="svc-flow-hint">Keep scrolling to advance through all 4 stages</p>
              </div>

              <div className="sv-phone is-in" role="img" aria-label={`WhatsApp scenario ${activeScenario}`}>
                <div className="sv-phone-screen">
                  <div className="sv-phone-top">
                    <span className="sv-phone-av" aria-hidden="true">AH</span>
                    <p>
                      <strong>
                        Apex Hospital <span className="sv-wa-tick" aria-hidden="true">✓</span>
                      </strong>
                      <span>Official clinic assistant</span>
                    </p>
                  </div>

                  <div className="sv-chat" key={activeScenario}>
                    {activeScenario === 'booking' && (
                      <>
                        <p className="sv-msg sv-msg-me" style={{ '--d': '0ms' } as CSSProperties}>
                          I would like to book an appointment with Dr. Sharma
                        </p>
                        <p className="sv-msg sv-msg-dr" style={{ '--d': '120ms' } as CSSProperties}>
                          Welcome to Apex Hospital. Select an open slot with Dr. Rajesh Sharma:
                        </p>
                        <p className="sv-chip-row" style={{ '--d': '200ms' } as CSSProperties}>
                          <span className="sv-chip is-on">11:30 AM · #04 ✓</span>
                          <span className="sv-chip">4:30 PM · #12</span>
                        </p>
                        <div className="sv-msg sv-msg-slip" style={{ '--d': '280ms' } as CSSProperties}>
                          <div className="sv-slip-head">
                            <Icon name="check" /> Booking confirmed
                          </div>
                          <div className="sv-slip-meta">
                            Token <b>#04</b> · Room 02 · UHID <b>CRX-1042</b>
                          </div>
                        </div>
                      </>
                    )}

                    {activeScenario === 'queue' && (
                      <>
                        <div className="sv-msg sv-msg-slip" style={{ '--d': '0ms' } as CSSProperties}>
                          <div className="sv-slip-head">Live OPD queue update</div>
                          <div className="sv-slip-meta">
                            Dr. Sharma is on <b>Token #02</b>. 1 patient ahead (~15 min).
                          </div>
                        </div>
                        <p className="sv-msg sv-msg-me" style={{ '--d': '180ms' } as CSSProperties}>
                          Thank you. Arrived outside Room 02.
                        </p>
                      </>
                    )}

                    {activeScenario === 'prescription' && (
                      <>
                        <p className="sv-msg sv-msg-dr" style={{ '--d': '0ms' } as CSSProperties}>
                          Dr. Rajesh Sharma has issued your signed digital prescription:
                        </p>
                        <div className="sv-msg sv-msg-slip" style={{ '--d': '140ms' } as CSSProperties}>
                          <div className="sv-phone-pdf" style={{ marginTop: 0 }}>
                            <span className="sv-phone-pdf-tag">PDF</span>
                            <div className="sv-phone-pdf-meta">
                              <b>Rx_Anaya_Deshmukh.pdf</b>
                              <small>2 pages · 142 KB</small>
                            </div>
                          </div>
                        </div>
                      </>
                    )}

                    {activeScenario === 'reminder' && (
                      <>
                        <p className="sv-msg sv-msg-dr" style={{ '--d': '0ms' } as CSSProperties}>
                          Namaste Anaya ji. Follow-up reminder with Dr. Sharma on <b>Wed, 4 Nov at 11:00 AM</b>.
                        </p>
                        <p className="sv-chip-row" style={{ '--d': '140ms' } as CSSProperties}>
                          <span className="sv-chip is-on">Confirm ✓</span>
                          <span className="sv-chip">Reschedule</span>
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CONSOLIDATED TURNKEY PRICING CARD */}
        <section id="svc-pricing" className="sv-pricing" aria-labelledby="svc-price-h">
          <div className="sv-wrap">
            <div className="sv-head sv-head-center" data-sv-rv>
              <p className="sv-eyebrow">Simple &amp; transparent pricing</p>
              <h2 id="svc-price-h" className="sv-h2">
                Turnkey Meta onboarding &amp; <span>webhook hosting.</span>
              </h2>
            </div>

            <div className="svc-price-card" data-sv-rv>
              <div className="svc-price-top">
                <div>
                  <p className="sv-eyebrow">Healthcare integration</p>
                  <h3 className="sv-h3" style={{ fontSize: 24, marginTop: 6 }}>Svaasth Connect for WhatsApp</h3>
                </div>
                <span className="sv-addon-tag">Official Meta Cloud API</span>
              </div>

              <div className="svc-price-figs">
                <div>
                  <span className="sv-ui-k">One-time onboarding &amp; setup</span>
                  <div className="svc-price-num">₹15,000</div>
                  <p className="sv-body" style={{ fontSize: 14, marginTop: 6 }}>Full onboarding, verification &amp; two-way HMS sync</p>
                </div>
                <div>
                  <span className="sv-ui-k">Annual webhook cloud maintenance</span>
                  <div className="svc-price-num">₹10,000 <small>/ year</small></div>
                  <p className="sv-body" style={{ fontSize: 14, marginTop: 6 }}>Dedicated hosting, 99.9% SLA &amp; API compliance updates</p>
                </div>
              </div>

              <div className="svc-price-lists">
                <div>
                  <h4>Setup includes</h4>
                  <ul>
                    <li><Icon name="check" /> Meta Business Cloud API verification &amp; onboarding</li>
                    <li><Icon name="check" /> Clinic phone number migration &amp; registration</li>
                    <li><Icon name="check" /> Custom clinic flow &amp; approved message templates</li>
                    <li><Icon name="check" /> Bidirectional real-time sync with Svaasth HMS</li>
                  </ul>
                </div>
                <div>
                  <h4>Annual charge covers</h4>
                  <ul>
                    <li><Icon name="check" /> Dedicated webhook cloud server &amp; 99.9% uptime SLA</li>
                    <li><Icon name="check" /> Meta Cloud API version upgrades &amp; compliance</li>
                    <li><Icon name="check" /> Doctor roster, timings &amp; template modifications</li>
                    <li><Icon name="check" /> Priority phone &amp; WhatsApp support</li>
                  </ul>
                </div>
              </div>

              <div className="svc-meta-note">
                <strong>Conversation charges:</strong> Meta bills standard per-conversation fees (a few paise per conversation in India) directly to your Meta account — zero markup added by Svaasth.
              </div>

              <div className="sv-step-cta" style={{ marginTop: 0 }}>
                <button type="button" className="sv-btn sv-btn-primary" style={{ flex: 1 }} onClick={openDemo}>
                  Get started with Svaasth Connect <Icon name="arrow" className="sv-ico-arrow" />
                </button>
                <a
                  href="https://wa.me/917796308778?text=Hello,%20I%20would%20like%20to%20know%20more%20about%20Svaasth%20Connect."
                  target="_blank"
                  rel="noreferrer"
                  className="sv-btn sv-btn-ghost"
                >
                  <Icon name="msg" /> Talk on WhatsApp
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ ACCORDION */}
        <section id="svc-faq" className="sv-faq" aria-labelledby="svc-faq-h">
          <div className="sv-wrap sv-faq-grid">
            <div data-sv-rv>
              <p className="sv-eyebrow">Common questions</p>
              <h2 id="svc-faq-h" className="sv-h2">Frequently asked questions.</h2>
              <p className="sv-body sv-faq-aside">
                Want to use your clinic’s existing reception number? Reach our engineering team on{' '}
                <a href="https://wa.me/917796308778" target="_blank" rel="noreferrer">
                  WhatsApp (+91 77963 08778)
                </a>
                .
              </p>
            </div>

            <div className="sv-acc">
              {CONNECT_FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className={`sv-acc-item${isOpen ? ' is-open' : ''}`}>
                    <h3 className="sv-acc-h">
                      <button
                        type="button"
                        id={`svc-faq-b${idx}`}
                        aria-expanded={isOpen}
                        aria-controls={`svc-faq-p${idx}`}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                      >
                        {item.q}
                        <span className="sv-acc-ico" aria-hidden="true">
                          <Icon name="plus" />
                        </span>
                      </button>
                    </h3>
                    <div
                      id={`svc-faq-p${idx}`}
                      role="region"
                      aria-labelledby={`svc-faq-b${idx}`}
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
      </main>

      {/* DEEP FOREST FOOTER */}
      <footer className="sv-foot">
        <div className="sv-wrap">
          <p className="sv-emergency">
            <strong>Official Meta WhatsApp Business Cloud API.</strong> Encrypted hospital messaging connected straight to your isolated Svaasth HMS workspace.
          </p>

          <div className="sv-foot-grid">
            <div className="sv-foot-brand">
              <a href="/" className="sv-logo sv-logo-card" aria-label="Svaasth HMS, home">
                <img className="sv-logo-wordmark" src="/svaasth.png" alt="Svaasth HMS — Hospital Management System" />
              </a>
              <p>Svaasth Connect for WhatsApp — 24/7 bookings, live OPD queues and letterhead Rx delivery.</p>
            </div>

            <div>
              <p className="sv-foot-h">Svaasth Connect</p>
              <ul>
                <li><a href="#svc-capabilities" onClick={(e) => { e.preventDefault(); smoothScrollTo('svc-capabilities'); }}>Capabilities</a></li>
                <li><a href="#svc-workflow" onClick={(e) => { e.preventDefault(); smoothScrollTo('svc-workflow'); }}>Workflow</a></li>
                <li><a href="#svc-flows" onClick={(e) => { e.preventDefault(); smoothScrollTo('svc-flows'); }}>Flows</a></li>
                <li><a href="#svc-pricing" onClick={(e) => { e.preventDefault(); smoothScrollTo('svc-pricing'); }}>Pricing</a></li>
                <li><a href="#svc-faq" onClick={(e) => { e.preventDefault(); smoothScrollTo('svc-faq'); }}>FAQ</a></li>
              </ul>
            </div>

            <div>
              <p className="sv-foot-h">Full Platform</p>
              <ul>
                <li><a href="/">Svaasth HMS Home</a></li>
                <li><a href="/hospital-management-software">Hospital Software</a></li>
                <li><a href="/clinic-management-software">Clinic Software</a></li>
                <li><a href="/opd-management-software">OPD Queue Software</a></li>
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

      {/* NATIVE WALKTHROUGH DIALOG */}
      <dialog
        ref={dialogRef}
        className="sv-dialog"
        aria-labelledby="svc-dlg-title"
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <div className="sv-dialog-in">
          <button
            type="button"
            className="sv-dialog-close"
            aria-label="Close walkthrough form"
            onClick={() => dialogRef.current?.close()}
          >
            <Icon name="close" />
          </button>

          {!submitted ? (
            <>
              <p className="sv-eyebrow">Clinic walkthrough</p>
              <h1 id="svc-dlg-title">Get Svaasth Connect.</h1>
              <p className="sv-dialog-sub">
                Provide your clinic details to coordinate an automated WhatsApp workflow walkthrough.
              </p>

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
                    placeholder="e.g. Dr. Ramesh Patil"
                    onChange={(e) => setForm({ ...form, doctor: e.target.value })}
                  />
                </label>

                <div className="sv-dialog-row">
                  <label>
                    WhatsApp phone number
                    <input
                      required
                      type="tel"
                      value={form.phone}
                      placeholder="+91 98765 43210"
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </label>
                  <label>
                    City
                    <input
                      required
                      value={form.city}
                      placeholder="Pune / Mumbai"
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                    />
                  </label>
                </div>

                <label>
                  Specialty or clinic type
                  <select
                    value={form.specialty}
                    onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                  >
                    <option>Multispecialty Hospital</option>
                    <option>Orthopaedics</option>
                    <option>Obstetrics &amp; Gynecology</option>
                    <option>Dental Clinic</option>
                    <option>General Surgery / Daycare</option>
                    <option>Single-Doctor Clinic</option>
                    <option>Diagnostic &amp; Pathology Lab</option>
                    <option>Other</option>
                  </select>
                </label>

                {submitError && (
                  <p className="sv-dialog-err" role="alert">
                    {submitError}
                  </p>
                )}

                <button type="submit" className="sv-btn sv-btn-primary sv-btn-block" disabled={sending}>
                  {sending ? 'Sending request…' : 'Schedule WhatsApp walkthrough'}
                  <Icon name="arrow" className="sv-ico-arrow" />
                </button>
              </form>

              <p className="sv-dialog-privacy">
                <Icon name="lock" /> Your contact details are used exclusively for arranging your demo.
              </p>
            </>
          ) : (
            <div className="sv-dialog-success">
              <div className="sv-dialog-success-ico">
                <Icon name="check" />
              </div>
              <h1 id="svc-dlg-title">Walkthrough requested</h1>
              <p>Our team will message you shortly on WhatsApp to coordinate your Svaasth Connect setup.</p>
              <button type="button" className="sv-btn sv-btn-soft" onClick={() => dialogRef.current?.close()}>
                Done
              </button>
            </div>
          )}
        </div>
      </dialog>

      <button
        type="button"
        className={`sv-top-btn${showTop ? ' is-show' : ''}`}
        aria-label="Back to top"
        title="Back to top"
        onClick={() => smoothScrollTo('svc-top')}
      >
        <Icon name="arrowUp" />
      </button>
    </div>
  );
}
