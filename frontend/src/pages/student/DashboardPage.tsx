import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Bell, BookOpen, CalendarDays, FilePlus2, HeartPulse, LifeBuoy, Search, Sparkles, MapPin, ShieldCheck, type LucideIcon } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { listComplaints } from '../../services/complaintService';
import { listUpcomingTimetable, listCampusLocations, listVerifiedEmergencyContacts } from '../../services/campusService';
import { listNotifications } from '../../services/notificationService';
import { useSettings } from '../../context/SettingsContext';
import { PageHeading } from '../../components/common/PageHeading';
import { PageMeta } from '../../components/common/PageMeta';
import { LoadingState, EmptyState, ErrorState } from '../../components/common/States';
import { StatusBadge } from '../../components/common/StatusBadge';
import { apiErrorMessage } from '../../utils/errors';
import { isDemoMode } from '../../config/env';

interface ActionItem { label: string; description: string; to: string; icon: LucideIcon; tone: string; }
const actions: ActionItem[] = [
  { label: 'Report an issue', description: 'Tell the campus team what needs attention.', to: '/app/complaints/new', icon: FilePlus2, tone: 'blue' },
  { label: 'Track complaints', description: 'Review current status and recorded history.', to: '/app/complaints', icon: LifeBuoy, tone: 'teal' },
  { label: 'Lost & found', description: 'Report an item or review possible matches.', to: '/app/lost-found', icon: Search, tone: 'violet' },
  { label: 'Ask Campus AI', description: 'Find campus information in your language.', to: '/app/assistant', icon: Sparkles, tone: 'amber' },
  { label: 'View timetable', description: 'See your current academic schedule.', to: '/app/timetable', icon: CalendarDays, tone: 'rose' },
  { label: 'Campus directory', description: 'Search verified campus locations.', to: '/app/campus', icon: MapPin, tone: 'slate' },
];
const weekDay = (day: number, language: string) => new Intl.DateTimeFormat(language, { weekday: 'long' }).format(new Date(2024, 0, 1 + day));

export function DashboardPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { lowBandwidth } = useSettings();
  const role = (user?.role || 'STUDENT').toUpperCase();
  if (role === 'ADMIN') return <Navigate to="/admin" replace />;
  if (role === 'DEPARTMENT_STAFF' || role === 'STAFF') return <Navigate to="/staff" replace />;
  if (role === 'FACULTY') return <Navigate to="/faculty" replace />;
  const refetchOnWindowFocus = !lowBandwidth;
  const reports = useQuery({ queryKey: ['complaints', 'dashboard', 1], queryFn: () => listComplaints(1, 5), staleTime: 20_000, retry: 1, refetchOnWindowFocus });
  const upcoming = useQuery({ queryKey: ['timetable', 'upcoming'], queryFn: listUpcomingTimetable, staleTime: 60_000, retry: 1, refetchOnWindowFocus });
  const locations = useQuery({ queryKey: ['campus-locations', 'dashboard'], queryFn: () => listCampusLocations(1), staleTime: 300_000, retry: 1 });
  const notifications = useQuery({ queryKey: ['notifications', 'dashboard'], queryFn: () => listNotifications(1), staleTime: 20_000, retry: 1, refetchOnWindowFocus });
  const emergency = useQuery({ queryKey: ['emergency', 'verified'], queryFn: listVerifiedEmergencyContacts, staleTime: 300_000, retry: 1 });
  const dateText = new Intl.DateTimeFormat(i18n.resolvedLanguage || 'en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
  const displayName = user?.profile?.display_name || user?.username || 'there';
  const visibleReports = isDemoMode ? [] : (reports.data?.items || []);
  const nextClass = upcoming.data?.[0];
  const nextLocation = nextClass ? locations.data?.items.find((item) => item.id === nextClass.location_id) : undefined;
  return <div className="app-page"><PageMeta title="Campus dashboard — CampusOne AI" description="Your campus issue reports and verified campus services." privatePage />
    <div className="dashboard-welcome-row"><PageHeading eyebrow={dateText} title={`${t('dashboard.welcome')}, ${displayName}.`} description={t('dashboard.overview')} /><Link className="button button--primary" to="/app/complaints/new"><FilePlus2 size={17} />{t('nav.report')}</Link></div>
    <section className="dashboard-top-grid"><article className="overview-card"><div className="overview-card__top"><div><p className="eyebrow">Your reports</p><h2>{t('dashboard.loadedCount')}</h2></div><span className="overview-card__symbol"><LifeBuoy size={19} /></span></div>{reports.isLoading ? <LoadingState label={t('actions.loading')} /> : reports.isError ? <ErrorState message={apiErrorMessage(reports.error, t)} onRetry={() => void reports.refetch()} /> : <><strong className="overview-card__number">{isDemoMode ? 0 : (reports.data?.pagination.total ?? 0)}</strong><p className="overview-card__note">Total reports returned by the campus service. Student status aggregates are not exposed by a separate endpoint.</p><div className="overview-card__footer"><Link className="text-link" to="/app/complaints">{t('actions.viewAll')}<ArrowRight size={15} /></Link><span className="overview-card__data-mark"><ShieldCheck size={14} />Service data</span></div></>}</article>
      <article className="next-class-card"><div className="next-class-card__art" aria-hidden="true"><CalendarDays size={27} /></div><div><p className="eyebrow">{t('dashboard.nextLecture')}</p>{upcoming.isLoading ? <LoadingState label={t('actions.loading')} /> : upcoming.isError ? <ErrorState message={apiErrorMessage(upcoming.error, t)} onRetry={() => void upcoming.refetch()} /> : nextClass ? <><h2>{nextClass.subject}</h2><p>{weekDay(nextClass.day, i18n.resolvedLanguage || 'en')} · {nextClass.start_time.slice(0, 5)}–{nextClass.end_time.slice(0, 5)}</p><p className="next-class-location"><MapPin size={14} />{nextLocation?.name || `Location #${nextClass.location_id}`}</p><Link to="/app/timetable" className="text-link">{t('nav.timetable')}<ArrowRight size={15} /></Link></> : <><h2>No upcoming lecture returned.</h2><p>The campus service has not provided an upcoming class.</p><Link to="/app/timetable" className="text-link">{t('nav.timetable')}<ArrowRight size={15} /></Link></>}</div></article>
      <article className="notices-card"><div className="notices-card__head"><span><Bell size={17} />{t('dashboard.recentNotices')}</span>{notifications.data && <span className="notice-count">{notifications.data.items.filter((item) => !item.read).length}</span>}</div>{notifications.isLoading ? <LoadingState label={t('actions.loading')} /> : notifications.isError ? <ErrorState message={apiErrorMessage(notifications.error, t)} onRetry={() => void notifications.refetch()} /> : notifications.data?.items.length ? <ul className="notice-list">{notifications.data.items.slice(0, 3).map((item) => <li key={item.id}><span className={`notice-dot${item.read ? '' : ' is-unread'}`} /><span><strong>{item.message}</strong><small>{new Intl.DateTimeFormat(i18n.resolvedLanguage || 'en', { dateStyle: 'medium' }).format(new Date(item.created_at))}</small></span></li>)}</ul> : <p className="notice-empty">No notifications returned.</p>}<Link to="/app/notifications" className="text-link">{t('nav.notifications')}<ArrowRight size={15} /></Link></article></section>

    <section className="dashboard-section"><div className="section-heading-row"><div><p className="eyebrow">Start with a task</p><h2>{t('dashboard.quickActions')}</h2></div></div><div className="quick-action-grid">{actions.map(({ label, description, to, icon: Icon, tone }) => <Link className={`quick-action quick-action--${tone}`} key={to} to={to}><span className="quick-action__icon"><Icon size={20} /></span><span className="quick-action__text"><strong>{label}</strong><small>{description}</small></span><span className="quick-action__arrow"><ArrowRight size={16} /></span></Link>)}</div></section>

    <section className="dashboard-bottom-grid"><article className="activity-card"><div className="section-heading-row"><div><p className="eyebrow">Your activity</p><h2>{t('dashboard.recent')}</h2></div><Link className="text-link" to="/app/complaints">{t('actions.viewAll')}<ArrowRight size={15} /></Link></div>
        {reports.isLoading ? <LoadingState label={t('actions.loading')} /> : reports.isError ? <ErrorState message={apiErrorMessage(reports.error, t)} onRetry={() => void reports.refetch()} /> : !visibleReports.length ? <EmptyState title={t('dashboard.emptyTitle')} body={t('dashboard.emptyBody')} action={{ label: t('nav.report'), to: '/app/complaints/new' }} /> : <div className="activity-list">{visibleReports.map((complaint) => <Link className="activity-row" to={`/app/complaints/${complaint.id}`} key={complaint.id}><span className="activity-row__icon"><LifeBuoy size={17} /></span><span className="activity-row__content"><strong>{complaint.title}</strong><small><MapPin size={13} />{complaint.location}<span>·</span>{new Intl.DateTimeFormat(i18n.resolvedLanguage || 'en', { dateStyle: 'medium' }).format(new Date(complaint.created_at))}</small></span><StatusBadge status={complaint.status} /><ArrowRight className="activity-row__arrow" size={16} /></Link>)}</div>}
      </article><aside className="dashboard-side-stack"><div className="service-tile service-tile--emergency"><span className="service-tile__icon"><HeartPulse size={20} /></span><div><h3>Emergency information</h3>{emergency.isLoading ? <p>Loading verified contacts…</p> : emergency.isError ? <p>Verified contact information could not be loaded.</p> : emergency.data?.length ? <p>{emergency.data[0].name} · {emergency.data[0].phone}</p> : <p>No verified campus contact has been supplied.</p>}<Link to="/app/emergency">View verified information<ArrowRight size={14} /></Link></div></div><div className="service-tile service-tile--resources"><span className="service-tile__icon"><BookOpen size={20} /></span><div><h3>Academic resources</h3><p>Find resources shared through the campus service.</p><Link to="/app/resources">Open resources<ArrowRight size={14} /></Link></div></div></aside></section>
    <div className="dashboard-footnote"><ShieldCheck size={15} /><span>Report totals, timetable, notifications and emergency details come from current API responses. No unverified campus facts are added.</span></div>
  </div>;
}
