import {
  ArrowRight, BookOpenCheck, CircleHelp,
  Globe2, LifeBuoy, QrCode, ShieldCheck, Sparkles, Users, Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageMeta } from '../../components/common/PageMeta';
import { PageHeading } from '../../components/common/PageHeading';

const featureDetails = [
  { icon: LifeBuoy, title: 'Smart complaint reporting', text: 'Submit campus issues with photos, automatic AI categorization, priority suggestions, and live status tracking.' },
  { icon: QrCode, title: 'QR smart reporting', text: 'Scan verified classroom and laboratory QR labels to prefill building and room details instantly.' },
  { icon: Wrench, title: 'Repair verification & SLA', text: 'Monitor resolution deadlines, automatic escalations, repair evidence photos, and student confirmation.' },
  { icon: Sparkles, title: 'AI campus assistant', text: 'Ask questions about campus facilities, schedules, and reporting in English, Hindi, or Gujarati.' },
  { icon: BookOpenCheck, title: 'Timetable & resources', text: 'View daily and weekly lecture schedules and download faculty-shared study materials.' },
  { icon: Globe2, title: 'Multilingual & accessible', text: 'Full support for English, Hindi, and Gujarati with font scaling, high-contrast, and low-bandwidth modes.' },
];

export function AboutPage() {
  return (
    <div className="content-page">
      <PageMeta title="About — CampusOne AI" description="Learn about CampusOne AI and how it connects students, faculty, and maintenance teams." />
      <PageHeading
        eyebrow="About CampusOne AI"
        title="One clearer way to run campus life."
        description="CampusOne AI brings issue reporting, maintenance accountability, and everyday campus services into one clean, accessible platform."
      />
      <section className="content-feature-panel">
        <div className="content-feature-panel__icon"><Users size={25} /></div>
        <div>
          <p className="eyebrow">Connected campus operations</p>
          <h2>Report Smarter. Resolve Faster. Build a Better Campus.</h2>
          <p>Students, faculty, maintenance staff, and administrators share one transparent workflow—from QR-based reporting and AI routing to verified repairs and preventive maintenance.</p>
        </div>
      </section>
      <div className="content-two-col">
        <article>
          <span className="content-number">01</span>
          <h2>Accountable maintenance</h2>
          <p>Every complaint receives a clear timeline, SLA deadline, and department owner—with automatic escalation and photo-verified repairs.</p>
        </article>
        <article>
          <span className="content-number">02</span>
          <h2>Designed for every user</h2>
          <p>Built with light-first clarity, multilingual support in English, Hindi, and Gujarati, and accessibility controls for every device.</p>
        </article>
      </div>
    </div>
  );
}

export function FeaturesPage() {
  return (
    <div className="content-page">
      <PageMeta title="Features — CampusOne AI" description="Explore QR reporting, AI analysis, SLA escalation, repair verification, and campus services." />
      <PageHeading
        eyebrow="Platform capabilities"
        title="Designed around real campus needs."
        description="From instant QR reporting to recurring problem intelligence, every tool works together seamlessly."
      />
      <div className="feature-detail-grid">
        {featureDetails.map(({ icon: Icon, title, text }) => (
          <article className="feature-detail-card" key={title}>
            <Icon size={22} />
            <h2>{title}</h2>
            <p>{text}</p>
          </article>
        ))}
      </div>
      <div className="callout callout--soft">
        <ShieldCheck size={18} />
        <p>AI suggestions assist with routing and prioritization while authorized campus staff remain in control of every decision.</p>
      </div>
    </div>
  );
}

const faqs = [
  ['Who can create an account?', 'Students can register directly from the Get Started page. Faculty, maintenance staff, and administrator accounts are managed by the institution.'],
  ['How does a campus issue get handled?', 'Submit a report with details and an optional photo. AI suggests a category and priority, an administrator assigns a department, and you can track every update until repair verification.'],
  ['How do I use QR Smart Reporting?', 'Click Scan Location QR on the report page to scan a classroom or lab QR code using your camera or by uploading a QR image.'],
  ['Can I reopen a complaint if the repair is incomplete?', 'Yes. When a complaint is awaiting verification or resolved, you can confirm the fix or reopen it with a reason.'],
  ['Can I switch to Hindi or Gujarati?', 'Yes. Use the language selector in the top navigation bar at any time to switch between English, हिन्दी, and ગુજરાતી.'],
];

export function HelpPage() {
  return (
    <div className="content-page">
      <PageMeta title="Help Centre — CampusOne AI" description="Answers about accounts, QR reporting, repair verification, and campus services." />
      <PageHeading
        eyebrow="Help centre"
        title="Clear answers when you need them."
        description="Everything you need to know about reporting issues, scanning QR codes, and using CampusOne AI."
      />
      <div className="help-layout">
        <aside className="help-aside">
          <CircleHelp size={25} />
          <h2>Need help with an issue?</h2>
          <p>Sign in to submit a report, track progress, or ask the AI Campus Assistant. For urgent safety matters, check verified Emergency Contacts.</p>
          <Link className="button button--secondary" to="/login">Go to sign in <ArrowRight size={15} /></Link>
        </aside>
        <div className="faq-list faq-list--page">
          {faqs.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PolicyPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const privacy = kind === 'privacy';
  const title = privacy ? 'Privacy Policy — CampusOne AI' : 'Terms of Use — CampusOne AI';
  return (
    <div className="content-page">
      <PageMeta title={title} description={privacy ? 'How CampusOne AI handles your data.' : 'Terms for using CampusOne AI.'} />
      <PageHeading
        eyebrow="CampusOne AI"
        title={privacy ? 'Privacy Policy' : 'Terms of Use'}
        description={privacy ? 'How CampusOne AI collects, protects, and uses campus information.' : 'Guidelines for using the CampusOne AI platform.'}
      />
      <div className="policy-copy">
        <h2>{privacy ? 'Information we collect' : 'Using CampusOne AI'}</h2>
        <p>{privacy ? 'CampusOne AI stores only the account details, complaint reports, attachments, and campus records needed to resolve issues and provide academic services.' : 'Use CampusOne AI responsibly to report genuine campus maintenance issues, locate lost items, and access academic resources.'}</p>
        <h2>{privacy ? 'AI-assisted features' : 'AI recommendations'}</h2>
        <p>{privacy ? 'Uploaded complaint descriptions and photos may be analyzed to suggest categories, priorities, and duplicate matches.' : 'AI-generated suggestions are advisory and reviewed by authorized campus personnel.'}</p>
        <h2>{privacy ? 'Security & access control' : 'Account security'}</h2>
        <p>{privacy ? 'Access to reports, private lost-and-found claims, and administrative analytics is protected by role-based permissions.' : 'Keep your login credentials private and report any unauthorized account activity to your campus administrator.'}</p>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="not-found-page">
      <PageMeta title="Page not found — CampusOne AI" description="The requested page could not be found." privatePage />
      <div className="not-found-code">404</div>
      <p className="eyebrow">Page not found</p>
      <h1>Let’s get you back on track.</h1>
      <p>The page you’re looking for doesn’t exist or has been moved.</p>
      <Link className="button button--primary" to="/">Return to home <ArrowRight size={16} /></Link>
    </div>
  );
}
