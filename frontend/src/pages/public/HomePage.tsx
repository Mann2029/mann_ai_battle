import { Suspense, lazy, useMemo, useState } from 'react';
import {
  ArrowDown, ArrowRight, BookOpenCheck, Check,
  Compass, LifeBuoy, ShieldCheck, Users, Wifi,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PageMeta } from '../../components/common/PageMeta';
import { useSettings } from '../../context/SettingsContext';
import { Campus3DFallback, CONCEPTUAL_ZONES, type CampusZone } from '../../components/campus3d/Campus3DFallback';
import { BentoGridShowcase } from '../../components/home/BentoGridShowcase';
import { ComplaintLifecycleShowcase } from '../../components/home/ComplaintLifecycleShowcase';
import { FadeIn } from '../../components/motion/MotionPrimitives';

const Campus3DHero = lazy(() => import('../../components/campus3d/Campus3DHero'));

function hasWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
  } catch {
    return false;
  }
}

const roles = [
  { title: 'Students', icon: Users, text: 'Scan QR codes, report issues, verify repairs, and track every update.' },
  { title: 'Faculty', icon: BookOpenCheck, text: 'Access daily timetables, share academic resources, and report classroom issues.' },
  { title: 'Maintenance Staff', icon: LifeBuoy, text: 'Manage assigned queues, monitor deadlines, and submit repair evidence.' },
  { title: 'Administrators', icon: ShieldCheck, text: 'Oversee campus analytics, SLA policies, QR labels, and recurring issues.' },
];

export function HomePage() {
  const { t } = useTranslation();
  const { reducedMotion, lowBandwidth } = useSettings();
  const [selectedZone, setSelectedZone] = useState<CampusZone>(CONCEPTUAL_ZONES[0]);
  const webglReady = useMemo(() => hasWebGLSupport(), []);
  const use3D = webglReady && !reducedMotion && !lowBandwidth;

  return (
    <>
      <PageMeta
        title="CampusOne AI — Your Campus. Connected. Intelligent."
        description="Report Smarter. Resolve Faster. Build a Better Campus."
      />

      <section className="hero-section">
        <div className="hero-grid-bg" aria-hidden="true" />
        <div className="hero-content">
          <FadeIn className="hero-copy">
            <div className="eyebrow eyebrow--pill">
              <span className="eyebrow-dot" />
              <span>CampusOne AI</span>
            </div>
            <h1>
              Your Campus.
              <span className="hero-title-gradient">Connected. Intelligent.</span>
            </h1>
            <p className="hero-description">
              Report problems, track resolutions and prevent recurring infrastructure failures through one intelligent campus platform.
            </p>
            <div className="hero-actions">
              <Link className="button button--primary button--large" to="/register">
                {t('home.primary')}
                <ArrowRight size={18} />
              </Link>
              <Link className="button button--secondary button--large" to="/features">
                {t('home.secondary')}
                <ArrowDown size={16} />
              </Link>
            </div>
            <div className="hero-proof">
              <span className="proof-item"><Check size={15} />QR &amp; AI Smart Reporting</span>
              <span className="proof-item"><Wifi size={15} />English · हिन्दी · ગુજરાતી</span>
            </div>
          </FadeIn>

          <FadeIn delay={0.08}>
            {use3D ? (
              <Suspense
                fallback={
                  <Campus3DFallback
                    selected={selectedZone}
                    onSelect={setSelectedZone}
                    reason="Loading 3D view"
                  />
                }
              >
                <Campus3DHero selected={selectedZone} onSelect={setSelectedZone} />
              </Suspense>
            ) : (
              <Campus3DFallback
                selected={selectedZone}
                onSelect={setSelectedZone}
                reason={lowBandwidth ? 'Low-bandwidth mode' : reducedMotion ? 'Reduced motion' : 'Campus view'}
              />
            )}
          </FadeIn>
        </div>
        <a className="hero-scroll" href="#campus-friction">
          <span>Explore the platform</span>
          <ArrowDown size={15} />
        </a>
      </section>

      <section id="campus-friction" className="section">
        <FadeIn className="section-intro">
          <p className="eyebrow">Why CampusOne</p>
          <h2>{t('home.problemTitle')}</h2>
          <p>{t('home.problemBody')}</p>
        </FadeIn>
        <div className="friction-grid">
          <article>
            <span className="friction-number">01</span>
            <h3>Scattered issue reports</h3>
            <p>Messages in chat groups lack building and room context, photos, and clear ownership.</p>
          </article>
          <article>
            <span className="friction-number">02</span>
            <h3>Zero deadline accountability</h3>
            <p>Without SLA tracking and escalation, urgent classroom and lab issues stay unresolved.</p>
          </article>
          <article>
            <span className="friction-number">03</span>
            <h3>Repeated infrastructure failures</h3>
            <p>Without recurrence detection, the same equipment breaks down month after month.</p>
          </article>
        </div>
      </section>

      <section className="section section--tinted">
        <FadeIn className="section-intro section-intro--center">
          <p className="eyebrow">How it works</p>
          <h2>{t('home.workflowTitle')}</h2>
          <p>Every step from QR scan to student-verified resolution and preventive maintenance is tracked clearly.</p>
        </FadeIn>
        <ComplaintLifecycleShowcase />
      </section>

      <section className="section">
        <FadeIn className="section-intro">
          <p className="eyebrow">All-in-one platform</p>
          <h2>Twelve connected capabilities for your campus.</h2>
          <p>Everything students, faculty, maintenance teams, and administrators need in one place.</p>
        </FadeIn>
        <BentoGridShowcase />
      </section>

      <section className="section section--tinted">
        <div className="roles-heading">
          <div>
            <p className="eyebrow">Built for everyone on campus</p>
            <h2>{t('home.rolesTitle')}</h2>
          </div>
          <p>Dedicated workspaces for students, faculty, maintenance staff, and administrators.</p>
        </div>
        <div className="roles-grid">
          {roles.map(({ title, text, icon: Icon }) => (
            <article key={title}>
              <Icon size={22} />
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section section--faq">
        <div className="section-intro">
          <p className="eyebrow">Questions</p>
          <h2>{t('home.faqTitle')}</h2>
          <p>Quick answers about how CampusOne AI works.</p>
          <Link className="text-link" to="/help">
            Browse help centre <ArrowRight size={15} />
          </Link>
        </div>
        <div className="faq-list">
          <details>
            <summary>How does AI help with complaint reporting?</summary>
            <p>CampusOne AI analyzes your description and photo to suggest the category, priority, and responsible department, while campus staff confirm assignment and resolution.</p>
          </details>
          <details>
            <summary>How does QR Smart Reporting work?</summary>
            <p>Scan a classroom or lab QR label to automatically identify the verified building and room and prefill your report.</p>
          </details>
          <details>
            <summary>How does repair verification work?</summary>
            <p>Maintenance staff upload repair photos and notes. You can then confirm the fix or reopen the complaint if the issue persists.</p>
          </details>
        </div>
      </section>

      <section className="closing-cta">
        <div className="closing-cta__ornament" aria-hidden="true"><Compass size={120} /></div>
        <div>
          <p className="eyebrow eyebrow--light">Report Smarter. Resolve Faster. Build a Better Campus.</p>
          <h2>Ready to get started with CampusOne AI?</h2>
          <p>Sign in or create a student account to report issues, scan QR labels, and track verified resolutions.</p>
        </div>
        <Link className="button button--white button--large" to="/register">
          {t('home.primary')}
          <ArrowRight size={17} />
        </Link>
      </section>
    </>
  );
}
