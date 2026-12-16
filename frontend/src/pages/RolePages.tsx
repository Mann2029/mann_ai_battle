import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, ArrowRight, BarChart3, BookOpen, CalendarDays, Check, ClipboardList, FileText, LifeBuoy, ShieldCheck, Users, Wrench } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageHeading } from '../components/common/PageHeading';
import { PageMeta } from '../components/common/PageMeta';
import { DemoModeBanner } from '../components/common/DemoModeBanner';
import { EmptyState, ErrorState, LoadingState } from '../components/common/States';
import { StatusBadge } from '../components/common/StatusBadge';
import { Button } from '../components/ui/Button';
import { Panel } from '../components/ui/Panel';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { apiErrorMessage } from '../utils/errors';
import { availableComplaintActions } from '../utils/workflow';
import type { Complaint, ComplaintStatus } from '../types/api';
import { getAdminOverview, getComplaintAnalytics, getDepartmentAnalytics } from '../services/analyticsService';
import { listComplaints, updateComplaintStatus } from '../services/complaintService';
import { listResources } from '../services/resourceService';
import { listUpcomingTimetable } from '../services/campusService';
import { listAuditLogs } from '../services/adminService';

const chartColors = ['#4263eb', '#10a39a', '#8b5cf6', '#f0a12e', '#e25d7a', '#64748b', '#27a36a', '#7455d8'];
const titleize = (value: string) => value.toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export function FacultyDashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { lowBandwidth } = useSettings();
  const upcoming = useQuery({ queryKey: ['timetable', 'upcoming'], queryFn: listUpcomingTimetable, retry: 1, staleTime: 30_000, refetchOnWindowFocus: !lowBandwidth });
  const resources = useQuery({ queryKey: ['resources', 'faculty-dashboard'], queryFn: () => listResources(1), retry: 1, staleTime: 30_000 });
  const reports = useQuery({ queryKey: ['complaints', 'faculty-dashboard'], queryFn: () => listComplaints(1, 5), retry: 1, staleTime: 20_000 });
  return <div className="app-page"><PageMeta title={`${t('nav.faculty')} — CampusOne AI`} description={t('roles.facultyDescription')} privatePage /><PageHeading eyebrow={t('roles.workspace')} title={t('roles.facultyTitle')} description={t('roles.facultyDescription')} /><DemoModeBanner />
    <div className="role-welcome"><span className="role-welcome__icon"><Users size={23} /></span><div><p>{t('roles.signedInAs')}</p><h2>{user?.profile?.display_name || user?.username}</h2><span>{t('roles.facultyScope')}</span></div></div>
    <div className="role-summary-grid"><Panel className="role-summary-card"><span className="role-summary-card__icon role-summary-card__icon--blue"><CalendarDays size={19} /></span><div><small>{t('dashboard.nextLecture')}</small><strong>{upcoming.data?.[0]?.subject || (upcoming.isLoading ? t('actions.loading') : t('roles.noneReturned'))}</strong><span>{upcoming.data?.[0] ? `${upcoming.data[0].start_time.slice(0, 5)}–${upcoming.data[0].end_time.slice(0, 5)}` : ''}</span></div></Panel><Panel className="role-summary-card"><span className="role-summary-card__icon role-summary-card__icon--teal"><BookOpen size={19} /></span><div><small>{t('nav.resources')}</small><strong>{resources.data?.pagination.total ?? (resources.isLoading ? '—' : '0')}</strong><span>{t('roles.resourcesCount')}</span></div></Panel><Panel className="role-summary-card"><span className="role-summary-card__icon role-summary-card__icon--violet"><LifeBuoy size={19} /></span><div><small>{t('roles.ownReports')}</small><strong>{reports.data?.pagination.total ?? (reports.isLoading ? '—' : '0')}</strong><span>{t('roles.ownReportsOnly')}</span></div></Panel></div>
    <div className="role-work-grid"><Panel><div className="section-heading-row"><div><p className="eyebrow">{t('roles.schedule')}</p><h2>{t('dashboard.nextLecture')}</h2></div><Link className="text-link" to="/app/timetable">{t('actions.viewAll')}<ArrowRight size={15} /></Link></div>{upcoming.isLoading ? <LoadingState label={t('actions.loading')} /> : upcoming.isError ? <ErrorState message={apiErrorMessage(upcoming.error, t)} onRetry={() => void upcoming.refetch()} /> : upcoming.data?.length ? <ul className="compact-entry-list">{upcoming.data.slice(0, 5).map((entry) => <li key={entry.id}><CalendarDays size={16} /><span><strong>{entry.subject}</strong><small>{t('campus.semesterNumber', { number: entry.semester })} · {entry.start_time.slice(0, 5)}–{entry.end_time.slice(0, 5)}</small></span></li>)}</ul> : <EmptyState title={t('roles.noSchedule')} body={t('roles.noScheduleBody')} />}</Panel><Panel><div className="section-heading-row"><div><p className="eyebrow">{t('roles.sharedMaterials')}</p><h2>{t('nav.resources')}</h2></div><Link className="text-link" to="/app/resources">{t('actions.viewAll')}<ArrowRight size={15} /></Link></div>{resources.isLoading ? <LoadingState label={t('actions.loading')} /> : resources.isError ? <ErrorState message={apiErrorMessage(resources.error, t)} onRetry={() => void resources.refetch()} /> : resources.data?.items.length ? <ul className="compact-entry-list">{resources.data.items.slice(0, 5).map((resource) => <li key={resource.id}><BookOpen size={16} /><span><strong>{resource.title}</strong><small>{resource.subject} · {t('campus.semesterNumber', { number: resource.semester })}</small></span></li>)}</ul> : <EmptyState title={t('campus.noResources')} body={t('campus.noResourcesBody')} />}</Panel></div>
    <div className="integration-note"><ShieldCheck size={16} /><span>{t('roles.scopeNote')}</span></div>
  </div>;
}

function StaffComplaintRow({ complaint, role, userId, onStatus }: { complaint: Complaint; role: string; userId: number; onStatus: (id: number, status: ComplaintStatus) => void }) {
  const { t } = useTranslation();
  const actions = availableComplaintActions(complaint.status, role, complaint.user_id === userId);
  return <article className="staff-complaint-row"><div className="staff-complaint-row__main"><div className="staff-complaint-row__top"><span className="staff-report-id">#{complaint.id}</span><StatusBadge status={complaint.status} /><small>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(complaint.created_at))}</small></div><h3><Link to={`/app/complaints/${complaint.id}`}>{complaint.title}</Link></h3><p>{complaint.location}</p></div><div className="staff-complaint-row__actions"><Link className="text-link" to={`/app/complaints/${complaint.id}`}>{t('roles.openReport')}<ArrowRight size={14} /></Link>{actions.length > 0 && <label className="compact-status-select"><span>{t('roles.nextStatus')}</span><select defaultValue="" onChange={(event) => { if (event.target.value) onStatus(complaint.id, event.target.value as ComplaintStatus); }}><option value="" disabled>{t('roles.changeStatus')}</option>{actions.map((next) => <option key={next} value={next}>{t(`status.${next}`, { defaultValue: titleize(next) })}</option>)}</select></label>}</div></article>;
}

export function DepartmentStaffDashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { lowBandwidth } = useSettings();
  const client = useQueryClient();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const query = useQuery({ queryKey: ['complaints', 'staff', page, status], queryFn: () => listComplaints(page, 20, status ? { status } : {}), retry: 1, staleTime: 10_000, refetchOnWindowFocus: !lowBandwidth });
  const update = useMutation({ mutationFn: ({ id, next }: { id: number; next: ComplaintStatus }) => updateComplaintStatus(id, next), onSuccess: async (updated) => { await client.invalidateQueries({ queryKey: ['complaints'] }); await client.invalidateQueries({ queryKey: ['complaint', updated.id] }); } });
  const role = user?.role || 'DEPARTMENT_STAFF';
  return <div className="app-page"><PageMeta title={`${t('nav.staff')} — CampusOne AI`} description={t('roles.staffDescription')} privatePage /><PageHeading eyebrow={t('roles.workspace')} title={t('roles.staffTitle')} description={t('roles.staffDescription')} /><DemoModeBanner />
    <div className="staff-scope-banner"><ShieldCheck size={18} /><span>{t('roles.staffScope')}</span></div>
     <Panel className="staff-work-panel"><div className="staff-toolbar"><div><p className="eyebrow">{t('roles.serverScopedQueue')}</p><h2>{t('roles.complaintQueue')}</h2><p>{t('roles.queueCount', { count: query.data?.pagination.total ?? 0 })}</p></div><label className="select-field"><span>{t('campus.filterStatus')}</span><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">{t('campus.allStatuses')}</option>{['SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'AWAITING_VERIFICATION', 'RESOLVED', 'CLOSED', 'REOPENED', 'REJECTED'].map((value) => <option key={value} value={value}>{t(`status.${value}`, { defaultValue: titleize(value) })}</option>)}</select></label></div>
      {query.isLoading ? <LoadingState label={t('actions.loading')} /> : query.isError ? <ErrorState message={apiErrorMessage(query.error, t)} onRetry={() => void query.refetch()} /> : query.data?.items.length ? <div className="staff-complaint-list">{query.data.items.map((item) => <StaffComplaintRow key={item.id} complaint={item} role={role} userId={user?.id || -1} onStatus={(id, next) => update.mutate({ id, next })} />)}</div> : <EmptyState title={t('roles.noQueue')} body={t('roles.noQueueBody')} />}
      {update.isError && <ErrorState message={apiErrorMessage(update.error, t)} onRetry={() => void client.invalidateQueries({ queryKey: ['complaints', 'staff'] })} />}
      {query.data && <div className="pagination-row"><span>{t('campus.pageOf', { page: query.data.pagination.page, pages: Math.max(1, query.data.pagination.total_pages) })}</span><div><Button variant="secondary" disabled={page <= 1 || query.isFetching} onClick={() => setPage((p) => p - 1)}>{t('actions.previous')}</Button><Button variant="secondary" disabled={page >= query.data.pagination.total_pages || query.isFetching} onClick={() => setPage((p) => p + 1)}>{t('actions.next')}</Button></div></div>}
    </Panel><div className="integration-note"><AlertTriangle size={16} /><span>{t('roles.statusAuthorityNote')}</span></div>
  </div>;
}

function MetricCard({ label, value, note, icon: Icon, tone }: { label: string; value: string | number; note?: string; icon: typeof BarChart3; tone: string }) {
  return <Panel className="metric-card"><span className={`metric-card__icon metric-card__icon--${tone}`}><Icon size={19} /></span><div><small>{label}</small><strong>{value}</strong>{note && <span>{note}</span>}</div></Panel>;
}

export function AdminDashboardPage() {
  const { t } = useTranslation();
  const overview = useQuery({ queryKey: ['admin', 'overview'], queryFn: getAdminOverview, retry: 1, staleTime: 30_000 });
  const complaints = useQuery({ queryKey: ['admin', 'complaint-analytics'], queryFn: getComplaintAnalytics, retry: 1, staleTime: 30_000 });
  const departments = useQuery({ queryKey: ['admin', 'department-analytics'], queryFn: getDepartmentAnalytics, retry: 1, staleTime: 30_000 });
  const statusData = Object.entries(overview.data?.complaints_by_status || {}).map(([name, value]) => ({ name: titleize(name), value: Number(value) || 0 })).filter((item) => item.value > 0);
  const categoryData = Object.entries(complaints.data?.category || {}).map(([name, value]) => ({ name, value: Number(value) || 0 })).sort((a, b) => b.value - a.value).slice(0, 8);
  const priorityData = Object.entries(complaints.data?.priority || {}).map(([name, value]) => ({ name: titleize(name), value: Number(value) || 0 }));
  const average = complaints.data?.average_resolution_seconds;
  const averageText = typeof average === 'number' ? `${(average / 3600).toFixed(1)} ${t('roles.hours')}` : t('roles.notReported');
  return <div className="app-page"><PageMeta title={`${t('nav.admin')} — CampusOne AI`} description={t('roles.adminDescription')} privatePage /><PageHeading eyebrow={t('roles.platformAdministration')} title={t('roles.adminTitle')} description={t('roles.adminDescription')} actions={<div className="page-heading__actions"><Link className="button button--primary" to="/admin/intelligence"><Wrench size={16} />Maintenance intelligence</Link><Link className="button button--secondary" to="/admin/audit"><ClipboardList size={16} />{t('roles.auditLogs')}</Link></div>} /><DemoModeBanner />
    <div className="admin-source-note"><ShieldCheck size={17} /><span>{t('roles.realAnalyticsNote')}</span></div>
    {overview.isError && <ErrorState message={apiErrorMessage(overview.error, t)} onRetry={() => void overview.refetch()} />}
    <div className="admin-metrics">{overview.isLoading ? <LoadingState label={t('actions.loading')} /> : overview.data && <><MetricCard label={t('roles.totalComplaints')} value={overview.data.total_complaints} note={t('roles.backendReported')} icon={LifeBuoy} tone="blue" /><MetricCard label={t('roles.openComplaints')} value={overview.data.open_complaints} note={t('roles.backendReported')} icon={AlertTriangle} tone="amber" /><MetricCard label={t('roles.resolvedComplaints')} value={overview.data.resolved_complaints} note={t('roles.backendReported')} icon={Check} tone="teal" /><MetricCard label={t('roles.activeUsers')} value={overview.data.active_users} note={t('roles.backendReported')} icon={Users} tone="violet" /><MetricCard label={t('roles.returnedItems')} value={`${overview.data.items_returned} / ${overview.data.lost_found_total}`} note={t('roles.lostFoundReturned')} icon={BookOpen} tone="rose" /><MetricCard label={t('roles.chatMessages')} value={overview.data.chat_messages} note={t('roles.backendReported')} icon={FileText} tone="slate" /></>}</div>
    <div className="analytics-grid"><Panel className="analytics-panel"><div className="analytics-panel__head"><div><p className="eyebrow">{t('roles.distribution')}</p><h2>{t('roles.complaintsByStatus')}</h2></div><span className="analytics-icon"><BarChart3 size={18} /></span></div>{overview.isLoading ? <LoadingState label={t('actions.loading')} /> : overview.isError ? <ErrorState message={apiErrorMessage(overview.error, t)} /> : statusData.length ? <div className="chart-box"><ResponsiveContainer width="100%" height={270}><PieChart><Pie data={statusData} dataKey="value" nameKey="name" innerRadius={64} outerRadius={95} paddingAngle={3}>{statusData.map((entry, index) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></div> : <EmptyState title={t('roles.noAnalytics')} body={t('roles.noAnalyticsBody')} />}</Panel>
      <Panel className="analytics-panel"><div className="analytics-panel__head"><div><p className="eyebrow">{t('roles.serviceWorkload')}</p><h2>{t('roles.byDepartment')}</h2></div><span className="analytics-icon"><Users size={18} /></span></div>{departments.isLoading ? <LoadingState label={t('actions.loading')} /> : departments.isError ? <ErrorState message={apiErrorMessage(departments.error, t)} onRetry={() => void departments.refetch()} /> : departments.data?.length ? <div className="chart-box chart-box--wide"><ResponsiveContainer width="100%" height={270}><BarChart data={departments.data} margin={{ top: 8, right: 8, bottom: 25, left: 8 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" angle={-15} textAnchor="end" interval={0} height={60} tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="complaints" name={t('roles.complaints')} fill="#4263eb" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div> : <EmptyState title={t('roles.noDepartmentData')} body={t('roles.noAnalyticsBody')} />}</Panel>
      <Panel className="analytics-panel"><div className="analytics-panel__head"><div><p className="eyebrow">{t('roles.aiClassification')}</p><h2>{t('roles.topCategories')}</h2></div><span className="analytics-icon"><BarChart3 size={18} /></span></div>{complaints.isLoading ? <LoadingState label={t('actions.loading')} /> : complaints.isError ? <ErrorState message={apiErrorMessage(complaints.error, t)} onRetry={() => void complaints.refetch()} /> : categoryData.length ? <div className="chart-box chart-box--wide"><ResponsiveContainer width="100%" height={270}><BarChart data={categoryData} layout="vertical" margin={{ top: 8, right: 12, bottom: 8, left: 90 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="value" name={t('roles.complaints')} fill="#10a39a" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></div> : <EmptyState title={t('roles.noAnalytics')} body={t('roles.noAnalyticsBody')} />}</Panel>
      <Panel className="analytics-panel"><div className="analytics-panel__head"><div><p className="eyebrow">{t('roles.responseTime')}</p><h2>{t('roles.averageResolution')}</h2></div><span className="analytics-icon"><CalendarDays size={18} /></span></div>{complaints.isLoading ? <LoadingState label={t('actions.loading')} /> : complaints.isError ? <ErrorState message={apiErrorMessage(complaints.error, t)} /> : <div className="resolution-metric"><strong>{averageText}</strong><p>{t('roles.averageResolutionDisclaimer')}</p><div className="priority-legend">{priorityData.map((entry, index) => <span key={entry.name}><i style={{ backgroundColor: chartColors[index % chartColors.length] }} />{entry.name}: {entry.value}</span>)}</div></div>}</Panel>
    </div>
    <div className="integration-note"><ShieldCheck size={16} /><span>{t('roles.analyticsCaveat')}</span></div>
  </div>;
}

export function AuditLogsPage() {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(1);
  const query = useQuery({ queryKey: ['admin', 'audit', page], queryFn: () => listAuditLogs(page), retry: 1 });
  return <div className="app-page"><PageMeta title={`${t('roles.auditLogs')} — CampusOne AI`} description={t('roles.auditDescription')} privatePage /><PageHeading eyebrow={t('roles.platformAdministration')} title={t('roles.auditLogs')} description={t('roles.auditDescription')} actions={<Link className="text-link" to="/admin"><ArrowRight size={15} />{t('nav.admin')}</Link>} /><DemoModeBanner /><Panel className="module-list-panel">{query.isLoading ? <LoadingState label={t('actions.loading')} /> : query.isError ? <ErrorState message={apiErrorMessage(query.error, t)} onRetry={() => void query.refetch()} /> : query.data?.items.length ? <div className="audit-table-wrap"><table className="audit-table"><thead><tr><th>{t('roles.timestamp')}</th><th>{t('roles.actor')}</th><th>{t('roles.action')}</th><th>{t('roles.target')}</th></tr></thead><tbody>{query.data.items.map((entry) => <tr key={entry.id}><td>{new Intl.DateTimeFormat(i18n.resolvedLanguage || 'en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(entry.created_at))}</td><td>{entry.actor_id}</td><td>{entry.action}</td><td>{entry.target_type} · {entry.target_id}</td></tr>)}</tbody></table></div> : <EmptyState title={t('roles.noAuditEntries')} body={t('roles.noAuditEntriesBody')} />}{query.data && <div className="pagination-row"><span>{t('campus.pageOf', { page: query.data.pagination.page, pages: Math.max(1, query.data.pagination.total_pages) })}</span><div><Button variant="secondary" disabled={page <= 1 || query.isFetching} onClick={() => setPage((p) => p - 1)}>{t('actions.previous')}</Button><Button variant="secondary" disabled={page >= query.data.pagination.total_pages || query.isFetching} onClick={() => setPage((p) => p + 1)}>{t('actions.next')}</Button></div></div>}</Panel></div>;
}
