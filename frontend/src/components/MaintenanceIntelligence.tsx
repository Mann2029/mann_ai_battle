import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle, ArrowRight, Clock3, Download, Printer, QrCode, RefreshCw, ScanLine,
  ShieldCheck, Sliders, Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTranslation } from 'react-i18next';
import { Button } from './ui/Button';
import { Panel } from './ui/Panel';
import { EmptyState, ErrorState, LoadingState } from './common/States';
import { StatusBadge } from './common/StatusBadge';
import { QrLocationResolver } from './complaints/QrLocationResolver';
import { listCampusLocations } from '../services/campusService';
import { listDepartments } from '../services/complaintService';
import {
  createLocationQr, listAllEscalations, listMaintenanceRecommendations,
  listPendingVerifications, listRecurringIssues, listSlaPolicies,
  updateLocationQr, updateSlaPolicy,
} from '../services/upgradeService';
import { apiErrorMessage } from '../utils/errors';

type ModuleKey = 'qr' | 'escalation' | 'verification' | 'recurring';

const tabs: Array<{ key: ModuleKey; label: string; icon: typeof ScanLine }> = [
  { key: 'qr', label: 'QR management', icon: QrCode },
  { key: 'escalation', label: 'SLA & escalations', icon: Clock3 },
  { key: 'verification', label: 'Pending verification', icon: ShieldCheck },
  { key: 'recurring', label: 'Recurring intelligence', icon: RefreshCw },
];

function QRManagementModule() {
  const { t } = useTranslation();
  const locations = useQuery({ queryKey: ['campus-locations', 'qr-admin'], queryFn: () => listCampusLocations(1), retry: 1 });
  const [issuedToken, setIssuedToken] = useState<{ locationId: number; token: string } | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [actionMessage, setActionMessage] = useState('');

  useEffect(() => {
    if (!issuedToken?.token) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(issuedToken.token, { width: 240, margin: 2, color: { dark: '#0F172A', light: '#FFFFFF' } })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [issuedToken]);

  const issuedLocation = locations.data?.items.find((l) => l.id === issuedToken?.locationId);

  function downloadQrPng() {
    if (!qrDataUrl || !issuedToken) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `campusone-qr-location-${issuedToken.locationId}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function printQrLabel() {
    if (!qrDataUrl || !issuedToken) return;
    const win = window.open('', '_blank', 'width=480,height=600');
    if (!win) return;
    const title = issuedLocation ? `${issuedLocation.name} (${issuedLocation.building})` : `Location #${issuedToken.locationId}`;
    win.document.write(
      `<!doctype html><html><head><title>CampusOne QR Label</title><style>body{font-family:Inter,system-ui,sans-serif;display:grid;place-items:center;min-height:90vh;margin:0;text-align:center}div{border:2px solid #cbd5e1;border-radius:16px;padding:28px;max-width:340px}h2{margin:0 0 6px;font-size:18px}p{margin:0 0 14px;color:#475569;font-size:13px}img{width:220px;height:220px}small{display:block;margin-top:12px;color:#64748b;font-size:11px}</style></head><body><div><h2>${title}</h2><p>Scan with CampusOne AI to report an issue</p><img src="${qrDataUrl}" alt="CampusOne QR Code" /><small>CampusOne AI · Verified Location #${issuedToken.locationId}</small></div><script>window.onload=()=>{window.print();}</script></body></html>`,
    );
    win.document.close();
  }

  const createQr = useMutation({
    mutationFn: (locationId: number) => createLocationQr(locationId),
    onSuccess: (res) => {
      setIssuedToken({ locationId: res.location_id, token: res.token });
      setActionMessage(`QR token generated for location #${res.location_id}. Download or print now—token is shown once.`);
    },
  });

  const toggleQr = useMutation({
    mutationFn: ({ locationId, active }: { locationId: number; active: boolean }) => updateLocationQr(locationId, active),
    onSuccess: (res, vars) => {
      if ('token' in res) {
        setIssuedToken({ locationId: vars.locationId, token: res.token });
        setActionMessage(`QR token regenerated for location #${vars.locationId}.`);
      } else {
        setIssuedToken(null);
        setActionMessage(`Revoked ${res.revoked} QR record(s) for location #${vars.locationId}.`);
      }
    },
  });

  return (
    <div className="module-grid">
      <Panel>
        <div className="detail-card-head">
          <span><QrCode size={18} /> Campus QR Token Management</span>
          <span className="analysis-label">Admin</span>
        </div>
        <p className="muted-copy mb-3">
          Generate, preview, download PNG, print labels, regenerate, or revoke hashed QR tokens for verified locations.
        </p>
        {issuedToken && (
          <div className="alert alert--success" role="status">
            <div className="w-full grid gap-3">
              <div>
                <strong>{issuedLocation ? `${issuedLocation.name} · ${issuedLocation.building}` : `Location #${issuedToken.locationId}`} (shown once):</strong>
                <code className="block mt-1 px-2 py-1 rounded bg-white border border-emerald-200 text-xs break-all">
                  {issuedToken.token}
                </code>
              </div>
              {qrDataUrl && (
                <div className="flex flex-wrap items-center gap-4">
                  <img src={qrDataUrl} alt="Generated location QR code" className="w-32 h-32 rounded-xl border border-emerald-200 bg-white p-1" />
                  <div className="grid gap-2">
                    <Button type="button" variant="secondary" onClick={downloadQrPng}>
                      <Download size={15} /> Download PNG
                    </Button>
                    <Button type="button" variant="secondary" onClick={printQrLabel}>
                      <Printer size={15} /> Print QR Label
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        {actionMessage && !issuedToken && <div className="alert alert--success" role="status">{actionMessage}</div>}
        {(createQr.isError || toggleQr.isError) && (
          <ErrorState message={apiErrorMessage(createQr.error || toggleQr.error, t)} />
        )}
        {locations.isLoading ? (
          <LoadingState label={t('actions.loading')} />
        ) : locations.isError ? (
          <ErrorState message={apiErrorMessage(locations.error, t)} onRetry={() => void locations.refetch()} />
        ) : locations.data?.items.length ? (
          <div className="grid gap-2.5">
            {locations.data.items.filter((loc) => loc.verified).map((loc) => (
              <div key={loc.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong className="block text-sm">{loc.name}</strong>
                  <small className="text-slate-500">{loc.building} · {loc.kind}</small>
                </div>
                <div className="inline-actions">
                  <Button type="button" variant="secondary" disabled={createQr.isPending} onClick={() => createQr.mutate(loc.id)}>
                    Generate QR
                  </Button>
                  <Button type="button" variant="ghost" disabled={toggleQr.isPending} onClick={() => toggleQr.mutate({ locationId: loc.id, active: true })}>
                    Regenerate
                  </Button>
                  <Button type="button" variant="danger" disabled={toggleQr.isPending} onClick={() => toggleQr.mutate({ locationId: loc.id, active: false })}>
                    Revoke
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="No verified locations" body="Add verified campus locations before issuing QR tokens." />
        )}
      </Panel>

      <QrLocationResolver onResolved={() => {}} />
    </div>
  );
}

function EscalationModule() {
  const { t, i18n } = useTranslation();
  const client = useQueryClient();
  const policies = useQuery({ queryKey: ['admin', 'sla-policies'], queryFn: listSlaPolicies, retry: 1 });
  const escalations = useQuery({ queryKey: ['admin', 'escalations'], queryFn: () => listAllEscalations(1, 20), retry: 1 });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [resMinutes, setResMinutes] = useState(480);
  const [escMinutes, setEscMinutes] = useState(120);

  const updatePolicy = useMutation({
    mutationFn: (policyId: number) => updateSlaPolicy(policyId, resMinutes, escMinutes),
    onSuccess: async () => {
      setEditingId(null);
      await client.invalidateQueries({ queryKey: ['admin', 'sla-policies'] });
    },
  });

  return (
    <div className="grid gap-4">
      <div className="module-metrics">
        <div><span>Active SLA policies</span><strong>{policies.data?.filter((p) => p.is_active).length ?? '—'}</strong><small>Versioned on backend</small></div>
        <div><span>Recorded escalations</span><strong>{escalations.data?.pagination.total ?? '—'}</strong><small>From escalation job</small></div>
        <div><span>Authority</span><strong>Backend</strong><small>Server-side scheduler</small></div>
      </div>

      <div className="module-grid">
        <Panel>
          <div className="detail-card-head">
            <span><Sliders size={18} /> SLA Policies</span>
            <span className="analysis-label">Versioned</span>
          </div>
          {policies.isLoading ? (
            <LoadingState label={t('actions.loading')} />
          ) : policies.isError ? (
            <ErrorState message={apiErrorMessage(policies.error, t)} onRetry={() => void policies.refetch()} />
          ) : policies.data?.length ? (
            <div className="grid gap-2.5">
              {policies.data.filter((p) => p.is_active).map((policy) => (
                <div key={policy.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <strong className="text-sm">{policy.priority} Priority · v{policy.policy_version}</strong>
                      <small className="block text-slate-500">
                        Resolution: {policy.resolution_minutes} min · Escalate every {policy.escalation_interval_minutes} min
                      </small>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setEditingId(policy.id);
                        setResMinutes(policy.resolution_minutes);
                        setEscMinutes(policy.escalation_interval_minutes);
                      }}
                    >
                      Edit
                    </Button>
                  </div>
                  {editingId === policy.id && (
                    <form
                      className="mt-3 pt-3 border-t border-slate-200 grid gap-2"
                      onSubmit={(e) => { e.preventDefault(); updatePolicy.mutate(policy.id); }}
                    >
                      <div className="inline-actions">
                        <label className="text-xs font-semibold">
                          Resolution (min)
                          <input type="number" min={1} className="ml-2 w-24 border border-slate-300 rounded px-2 py-1" value={resMinutes} onChange={(e) => setResMinutes(Number(e.target.value))} />
                        </label>
                        <label className="text-xs font-semibold">
                          Escalation interval (min)
                          <input type="number" min={1} className="ml-2 w-24 border border-slate-300 rounded px-2 py-1" value={escMinutes} onChange={(e) => setEscMinutes(Number(e.target.value))} />
                        </label>
                        <Button type="submit" disabled={updatePolicy.isPending}>Save</Button>
                        <Button type="button" variant="ghost" onClick={() => setEditingId(null)}>Cancel</Button>
                      </div>
                      {updatePolicy.isError && <ErrorState message={apiErrorMessage(updatePolicy.error, t)} />}
                    </form>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="No SLA policies" body="Default SLA policies will appear once seeded." />
          )}
        </Panel>

        <Panel>
          <div className="detail-card-head">
            <span><Clock3 size={18} /> Escalation Log</span>
            <span className="analysis-label">Live</span>
          </div>
          {escalations.isLoading ? (
            <LoadingState label={t('actions.loading')} />
          ) : escalations.isError ? (
            <ErrorState message={apiErrorMessage(escalations.error, t)} onRetry={() => void escalations.refetch()} />
          ) : escalations.data?.items.length ? (
            <div className="escalation-list">
              {escalations.data.items.map((esc) => (
                <article key={esc.id} className="escalation-item">
                  <div>
                    <span className="staff-report-id">Complaint #{esc.complaint_id} · Level {esc.escalation_level}</span>
                    <h3>{esc.reason}</h3>
                    <span className="muted-copy">
                      {new Intl.DateTimeFormat(i18n.resolvedLanguage || 'en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(esc.created_at))}
                    </span>
                  </div>
                  <Link className="text-link" to={`/app/complaints/${esc.complaint_id}`}>
                    Open <ArrowRight size={14} />
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState title="No escalations recorded" body="Overdue complaints escalated by the backend job will appear here." />
          )}
        </Panel>
      </div>
    </div>
  );
}

function VerificationQueueModule() {
  const { t, i18n } = useTranslation();
  const pending = useQuery({ queryKey: ['admin', 'verifications', 'pending'], queryFn: listPendingVerifications, retry: 1 });

  return (
    <Panel>
      <div className="detail-card-head">
        <span><ShieldCheck size={18} /> Complaints Awaiting Verification</span>
        <span className="analysis-label">{pending.data?.length ?? 0} pending</span>
      </div>
      {pending.isLoading ? (
        <LoadingState label={t('actions.loading')} />
      ) : pending.isError ? (
        <ErrorState message={apiErrorMessage(pending.error, t)} onRetry={() => void pending.refetch()} />
      ) : pending.data?.length ? (
        <div className="escalation-list">
          {pending.data.map((item) => (
            <article key={item.id} className="escalation-item">
              <div>
                <span className="staff-report-id">#{item.id} · {item.location}</span>
                <h3>{item.title}</h3>
                <span className="muted-copy">
                  {new Intl.DateTimeFormat(i18n.resolvedLanguage || 'en', { dateStyle: 'medium' }).format(new Date(item.created_at))}
                </span>
              </div>
              <div className="escalation-item__side">
                <StatusBadge status={item.status} />
                <Link className="text-link" to={`/app/complaints/${item.id}`}>
                  Review &amp; Override <ArrowRight size={14} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title="No complaints awaiting verification" body="Complaints submitted with repair evidence by staff will appear here." />
      )}
    </Panel>
  );
}

function RecurringModule() {
  const { t } = useTranslation();
  const [departmentId, setDepartmentId] = useState<number | undefined>(undefined);
  const departments = useQuery({ queryKey: ['departments'], queryFn: listDepartments, staleTime: 300_000, retry: 1 });
  const groups = useQuery({
    queryKey: ['analytics', 'recurring-issues', departmentId],
    queryFn: () => listRecurringIssues({ departmentId, page: 1, pageSize: 20 }),
    retry: 1,
  });
  const recommendations = useQuery({
    queryKey: ['analytics', 'maintenance-recommendations', departmentId],
    queryFn: () => listMaintenanceRecommendations({ departmentId, page: 1, pageSize: 20 }),
    retry: 1,
  });

  const chartData = (groups.data?.items || []).map((g) => ({
    label: `${g.category}${g.equipment_identifier ? ` (${g.equipment_identifier})` : ''}`,
    incidents: g.incident_count,
  }));

  return (
    <>
      <div className="module-toolbar mb-4">
        <div>
          <p className="eyebrow">Campus maintenance intelligence</p>
          <h2>Recurring issue signals</h2>
          <p className="muted-copy">Historical patterns and preventive recommendations returned by FastAPI.</p>
        </div>
        <div className="filter-row">
          <label className="select-field">
            <span>Department</span>
            <select
              value={departmentId ?? ''}
              onChange={(e) => setDepartmentId(e.target.value ? Number(e.target.value) : undefined)}
            >
              <option value="">All departments</option>
              {departments.data?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className="recurring-summary-grid">
        <div><AlertTriangle size={18} /><span>Recurring groups</span><strong>{groups.data?.pagination.total ?? '—'}</strong><small>Backend detected</small></div>
        <div><Wrench size={18} /><span>Recommendations</span><strong>{recommendations.data?.pagination.total ?? '—'}</strong><small>Preventive actions</small></div>
        <div><RefreshCw size={18} /><span>Total incidents</span><strong>{groups.data?.items.reduce((acc, g) => acc + g.incident_count, 0) ?? '—'}</strong><small>Current page</small></div>
      </div>

      <div className="module-grid">
        <Panel>
          <div className="detail-card-head"><span>Recurrence incident counts</span></div>
          {groups.isLoading ? (
            <LoadingState label={t('actions.loading')} />
          ) : groups.isError ? (
            <ErrorState message={apiErrorMessage(groups.error, t)} onRetry={() => void groups.refetch()} />
          ) : chartData.length ? (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={chartData} margin={{ top: 10, right: 12, bottom: 20, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="incidents" fill="#2563EB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No recurring groups detected" body="Run the recurrence analysis job on the backend or adjust filters." />
          )}
        </Panel>

        <Panel>
          <div className="detail-card-head"><span><Wrench size={18} /> Preventive Maintenance Recommendations</span></div>
          {recommendations.isLoading ? (
            <LoadingState label={t('actions.loading')} />
          ) : recommendations.isError ? (
            <ErrorState message={apiErrorMessage(recommendations.error, t)} onRetry={() => void recommendations.refetch()} />
          ) : recommendations.data?.items.length ? (
            <div className="grid gap-2.5">
              {recommendations.data.items.map((rec) => (
                <article key={rec.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-bold text-violet-700">Group #{rec.recurring_issue_id} · {rec.recommendation_source}</span>
                    <span className="status-badge status--submitted">{rec.status}</span>
                  </div>
                  <p className="text-sm text-slate-800 m-0">{rec.recommendation}</p>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState title="No recommendations loaded" body="Recommendations appear when recurring patterns are detected." />
          )}
        </Panel>
      </div>
    </>
  );
}

export function MaintenanceIntelligence() {
  const [active, setActive] = useState<ModuleKey>('qr');
  const queryClient = useQueryClient();
  const Content =
    active === 'qr'
      ? QRManagementModule
      : active === 'escalation'
      ? EscalationModule
      : active === 'verification'
      ? VerificationQueueModule
      : RecurringModule;

  return (
    <div className="app-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">CampusOne AI · Maintenance Intelligence</p>
          <h1>Maintenance intelligence</h1>
          <p>Live QR management, SLA escalation monitoring, repair verification queue, and recurring problem intelligence.</p>
        </div>
        <div className="page-heading__actions">
          <Button variant="secondary" onClick={() => void queryClient.invalidateQueries()}>
            <RefreshCw size={16} /> Refresh service data
          </Button>
        </div>
      </div>

      <nav className="module-tabs" aria-label="Maintenance intelligence modules">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button key={key} className={active === key ? 'is-active' : ''} type="button" onClick={() => setActive(key)}>
            <Icon size={17} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <Content />
    </div>
  );
}
