import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpenCheck, CircleHelp, Database, FileCode2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BackendPending } from './States';
import { PageHeading } from './PageHeading';
import { PageMeta } from './PageMeta';

export function BackendPendingPage({ title, description, route, icon }: { title: string; description: string; route: string; icon?: 'book' | 'help' | 'database' }) {
  const { t } = useTranslation();
  const Icon = icon === 'book' ? BookOpenCheck : icon === 'help' ? CircleHelp : Database;
  return <div className="app-page"><PageMeta title={`${title} — CampusOne AI`} description={description} privatePage />
    <PageHeading eyebrow="CampusOne workspace" title={title} description={description} />
    <section className="module-preview-card"><div className="module-preview-card__icon"><Icon size={23} /></div><span className="module-preview-card__tag"><FileCode2 size={14} /> Frontend route ready</span><h2>A useful next step is waiting on the campus service.</h2><p>This page is prepared for the intended workflow, but no real campus records or successful actions can be shown until the FastAPI endpoint and response schema are available.</p><BackendPending compact /><div className="module-preview-card__actions"><Link className="button button--secondary" to="/app"><ArrowLeft size={16} />Back to dashboard</Link><Link className="text-link" to="/help">{t('nav.help')}<ArrowRight size={15} /></Link></div></section>
    <div className="integration-note"><strong>Integration note</strong><span>Ask the backend team to publish this module's API contract, role permissions and empty/error states; see the frontend handover docs.</span><code>{route}</code></div>
  </div>;
}
