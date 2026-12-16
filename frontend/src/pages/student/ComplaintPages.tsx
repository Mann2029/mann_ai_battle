import { useMemo, useRef, useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle, ArrowLeft, ArrowRight, CalendarDays, Check, CircleHelp, Clock3,
  FileImage, FileText, MapPin, MessageSquareText, QrCode, Search, ShieldAlert,
  ShieldCheck, Sparkles, Upload, Wrench, X,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { complaintSchema, feedbackSchema, type ComplaintInput, type FeedbackInput } from '../../schemas/forms';
import {
  listComplaints, getComplaint, getComplaintHistory, listComplaintComments,
  listComplaintAttachments, listDepartments, submitComplaint, makeIdempotencyKey,
  uploadComplaintAttachment, analyzeComplaintImage, postComplaintComment,
  updateComplaintStatus, assignComplaint, submitComplaintFeedback,
} from '../../services/complaintService';
import {
  extendComplaintDeadline, listComplaintEscalations, listComplaintVerifications,
  listDeadlineHistory, uploadRepairEvidence, verifyComplaintResolution,
} from '../../services/upgradeService';
import type { CampusLocation, ComplaintStatus, VerificationAction } from '../../types/api';
import { PageHeading } from '../../components/common/PageHeading';
import { PageMeta } from '../../components/common/PageMeta';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/ui/Button';
import { Panel } from '../../components/ui/Panel';
import { QrLocationResolver } from '../../components/complaints/QrLocationResolver';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { apiErrorMessage } from '../../utils/errors';
import { DemoModeBanner } from '../../components/common/DemoModeBanner';
import { availableComplaintActions } from '../../utils/workflow';
import { downloadAttachment } from '../../services/resourceService';

const statusValues: ComplaintStatus[] = [
  'SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS',
  'AWAITING_VERIFICATION', 'RESOLVED', 'CLOSED', 'REOPENED', 'REJECTED',
];

const dateLabel = (value: string, language: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

const maxImageSize = 5 * 1024 * 1024;

function ComplaintImagePicker({ file, onChange, preview }: { file: File | null; onChange: (file: File | null) => void; preview?: string }) {
  const { t } = useTranslation();
  const [error, setError] = useState('');
  return (
    <div className="file-picker">
      <label className="file-picker__label">
        <Upload size={17} />
        <span>{file ? file.name : t('complaint.addPhoto')}</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            const selected = event.currentTarget.files?.[0] || null;
            if (selected && selected.size > maxImageSize) {
              setError(t('campus.fileTooLarge'));
              event.currentTarget.value = '';
              onChange(null);
              return;
            }
            setError('');
            onChange(selected);
          }}
        />
      </label>
      {file && <button className="inline-button" type="button" onClick={() => onChange(null)}><X size={15} />{t('actions.removeFile')}</button>}
      {preview && <img className="file-preview" src={preview} alt={t('campus.uploadPreview')} />}
      {error && <span role="alert" className="field-error">{error}</span>}
      <small>{t('complaint.photoHelp')}</small>
    </div>
  );
}

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ComplaintListPage() {
  const { t, i18n } = useTranslation();
  const { lowBandwidth } = useSettings();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const query = useQuery({
    queryKey: ['complaints', 'list', page, status],
    queryFn: () => listComplaints(page, 20, status === 'ALL' ? {} : { status }),
    staleTime: 10_000,
    retry: 1,
    refetchOnWindowFocus: !lowBandwidth,
  });
  const visible = useMemo(
    () => (query.data?.items || []).filter((item) => !search || `${item.title} ${item.location} ${item.description}`.toLowerCase().includes(search.toLowerCase())),
    [query.data, search],
  );
  return (
    <div className="app-page">
      <PageMeta title={`${t('nav.complaints')} — CampusOne AI`} description={t('complaint.listDescription')} privatePage />
      <PageHeading
        eyebrow={t('complaint.issues')}
        title={t('nav.complaints')}
        description={t('complaint.listDescription')}
        actions={<Link className="button button--primary" to="/app/complaints/new"><FileText size={17} />{t('nav.report')}</Link>}
      />
      <DemoModeBanner />
      <Panel className="complaint-list-panel">
        <div className="complaint-tools">
          <label className="search-field">
            <Search size={17} />
            <span className="sr-only">{t('actions.search')}</span>
            <input placeholder={t('complaint.searchCurrentPage')} value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <label className="select-field">
            <span className="sr-only">{t('campus.filterStatus')}</span>
            <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
              <option value="ALL">{t('campus.allStatuses')}</option>
              {statusValues.map((value) => <option key={value} value={value}>{t(`status.${value}`, { defaultValue: value })}</option>)}
            </select>
          </label>
          <span className="page-total">{query.data?.pagination.total ?? '—'} {t('complaint.totalReports')}</span>
        </div>
        <p className="filter-note">{t('complaint.pageFilterNote')}</p>
        {query.isLoading ? (
          <LoadingState label={t('actions.loading')} />
        ) : query.isError ? (
          <ErrorState message={apiErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
        ) : visible.length ? (
          <div className="complaint-table-wrap">
            <table className="complaint-table">
              <thead>
                <tr>
                  <th scope="col">{t('complaint.issue')}</th>
                  <th scope="col">{t('complaint.location')}</th>
                  <th scope="col">{t('complaint.submitted')}</th>
                  <th scope="col">{t('complaint.status')}</th>
                  <th scope="col"><span className="sr-only">{t('complaint.openDetails')}</span></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <Link to={`/app/complaints/${item.id}`} className="complaint-table__title">{item.title}</Link>
                      <small>#{item.id}{(item.escalation_level ?? 0) > 0 ? ` · Escalated L${item.escalation_level}` : ''}</small>
                    </td>
                    <td><span className="table-location"><MapPin size={14} />{item.location}</span></td>
                    <td>{dateLabel(item.created_at, i18n.resolvedLanguage || 'en')}</td>
                    <td><StatusBadge status={item.status} /></td>
                    <td><Link aria-label={`${t('complaint.viewReport')} ${item.title}`} className="table-open" to={`/app/complaints/${item.id}`}><ArrowRight size={17} /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : query.data?.items.length ? (
          <EmptyState title={t('complaint.noFilterResults')} body={t('complaint.noFilterResultsBody')} />
        ) : (
          <EmptyState title={t('dashboard.emptyTitle')} body={t('dashboard.emptyBody')} action={{ label: t('nav.report'), to: '/app/complaints/new' }} />
        )}
        {query.data && (
          <div className="pagination-row">
            <span>{t('campus.pageOf', { page: query.data.pagination.page, pages: Math.max(1, query.data.pagination.total_pages) })}</span>
            <div>
              <Button variant="secondary" disabled={page <= 1 || query.isFetching} onClick={() => setPage((value) => Math.max(1, value - 1))}><ArrowLeft size={15} />{t('actions.previous')}</Button>
              <Button variant="secondary" disabled={page >= query.data.pagination.total_pages || query.isFetching} onClick={() => setPage((value) => value + 1)}>{t('actions.next')}<ArrowRight size={15} /></Button>
            </div>
          </div>
        )}
      </Panel>
      <div className="integration-note"><CircleHelp size={16} /><span>{t('complaint.filterContractNote')}</span></div>
    </div>
  );
}

export function NewComplaintPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<'details' | 'review'>('details');
  const [showQr, setShowQr] = useState(false);
  const [resolvedLocationId, setResolvedLocationId] = useState<number | undefined>(undefined);
  const [equipmentId, setEquipmentId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : undefined), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const keyRef = useRef<{ signature: string; key: string } | null>(null);
  const form = useForm<ComplaintInput>({
    resolver: zodResolver(complaintSchema),
    defaultValues: { title: '', description: '', location: '' },
    mode: 'onTouched',
  });

  const mutation = useMutation({
    mutationFn: async ({ values, key, image }: { values: ComplaintInput; key: string; image: File | null }) => {
      const item = await submitComplaint(
        {
          ...values,
          ...(resolvedLocationId ? { location_id: resolvedLocationId } : {}),
          ...(equipmentId.trim() ? { equipment_identifier: equipmentId.trim() } : {}),
        },
        key,
      );
      let attachmentWarning = '';
      if (image) {
        try {
          await uploadComplaintAttachment(item.id, image);
          try {
            await analyzeComplaintImage(item.id);
          } catch (error) {
            attachmentWarning = t('complaint.imageAnalysisFailed') + ' ' + apiErrorMessage(error, t);
          }
        } catch (error) {
          attachmentWarning = t('complaint.imageUploadFailed') + ' ' + apiErrorMessage(error, t);
        }
      }
      return { item, attachmentWarning };
    },
    onSuccess: async ({ item, attachmentWarning }) => {
      keyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ['complaints'] });
      navigate(`/app/complaints/${item.id}`, { state: { submitted: true, attachmentWarning }, replace: false });
    },
  });

  const errors = form.formState.errors;
  async function review() { if (await form.trigger()) setStep('review'); }
  async function sendReport() {
    const values = form.getValues();
    const signature = JSON.stringify({ ...values, resolvedLocationId, equipmentId });
    if (!keyRef.current || keyRef.current.signature !== signature) {
      keyRef.current = { signature, key: makeIdempotencyKey() };
    }
    mutation.mutate({ values, key: keyRef.current.key, image: file });
  }

  function handleQrResolved(loc: CampusLocation) {
    setResolvedLocationId(loc.id);
    form.setValue('location', loc.name, { shouldValidate: true });
    setShowQr(false);
  }

  return (
    <div className="app-page app-page--narrow">
      <PageMeta title={`${t('nav.report')} — CampusOne AI`} description={t('complaint.newBody')} privatePage />
      <PageHeading
        eyebrow={t('complaint.issues')}
        title={t('complaint.newTitle')}
        description={t('complaint.newBody')}
        actions={
          <div className="inline-actions">
            <Button type="button" variant="secondary" onClick={() => setShowQr((v) => !v)}>
              <QrCode size={16} />
              {showQr ? 'Hide QR scanner' : 'Scan Location QR'}
            </Button>
            <Link className="text-link" to="/app/complaints"><ArrowLeft size={15} />{t('nav.complaints')}</Link>
          </div>
        }
      />
      <DemoModeBanner />
      {showQr && <div className="mb-4"><QrLocationResolver onResolved={handleQrResolved} /></div>}

      <div className="report-stepper" aria-label={t('complaint.reportProgress')}>
        <span className={step === 'details' ? 'is-current' : 'is-complete'}><i>{step === 'review' ? <Check size={14} /> : '1'}</i><b>{t('complaint.issueDetails')}</b></span>
        <span className="report-stepper__line" />
        <span className={step === 'review' ? 'is-current' : ''}><i>2</i><b>{t('complaint.reviewAndSend')}</b></span>
      </div>

      <form onSubmit={(event) => event.preventDefault()} className="report-form" noValidate>
        {step === 'details' ? (
          <Panel className="report-form-panel">
            <div className="form-section-heading">
              <span className="form-section-icon"><FileText size={18} /></span>
              <div><h2>{t('complaint.whatNeedsAttention')}</h2><p>{t('complaint.clearDetailHelp')}</p></div>
            </div>
            <label className="field">
              <span>{t('complaint.title')} <em>*</em></span>
              <input maxLength={200} placeholder={t('complaint.titlePlaceholder')} {...form.register('title')} aria-invalid={!!errors.title} />
              {errors.title && <span className="field-error" role="alert">{errors.title.message}</span>}
            </label>
            <label className="field">
              <span>{t('complaint.description')} <em>*</em></span>
              <textarea rows={5} maxLength={5000} placeholder={t('complaint.descriptionPlaceholder')} {...form.register('description')} aria-invalid={!!errors.description} />
              <small>{t('complaint.sensitiveInfoHelp')} {form.watch('description')?.length || 0}/5000</small>
              {errors.description && <span className="field-error" role="alert">{errors.description.message}</span>}
            </label>
            <label className="field">
              <span>{t('complaint.location')} <em>*</em></span>
              <span className="field__input-wrap">
                <MapPin size={17} aria-hidden="true" />
                <input
                  maxLength={200}
                  placeholder={t('complaint.locationPlaceholder')}
                  {...form.register('location')}
                  onChange={(e) => {
                    form.setValue('location', e.target.value, { shouldValidate: true });
                    setResolvedLocationId(undefined);
                  }}
                  aria-invalid={!!errors.location}
                />
              </span>
              {resolvedLocationId && <small className="text-emerald-700 font-semibold">Verified QR Location ID #{resolvedLocationId} attached</small>}
              {errors.location && <span className="field-error" role="alert">{errors.location.message}</span>}
            </label>
            <label className="field">
              <span>Equipment identifier (optional)</span>
              <input maxLength={120} placeholder="e.g. AC-LAB204-02 or PROJECTOR-B1" value={equipmentId} onChange={(e) => setEquipmentId(e.target.value)} />
            </label>
            <ComplaintImagePicker file={file} onChange={setFile} preview={preview} />
            <div className="form-actions">
              <Link className="button button--ghost" to="/app">{t('actions.cancel')}</Link>
              <Button type="button" onClick={() => void review()}>{t('actions.continue')}<ArrowRight size={16} /></Button>
            </div>
          </Panel>
        ) : (
          <Panel className="report-form-panel">
            <div className="form-section-heading">
              <span className="form-section-icon form-section-icon--teal"><ShieldAlert size={18} /></span>
              <div><h2>{t('complaint.review')}</h2><p>{t('complaint.reviewHelp')}</p></div>
            </div>
            <div className="review-summary">
              <div><span>{t('complaint.title')}</span><strong>{form.getValues('title')}</strong></div>
              <div><span>{t('complaint.description')}</span><p>{form.getValues('description')}</p></div>
              <div><span>{t('complaint.location')}</span><strong>{form.getValues('location')}</strong></div>
              {equipmentId && <div><span>Equipment</span><strong>{equipmentId}</strong></div>}
              {file && <div><span>{t('complaint.photo')}</span><strong>{file.name} · {(file.size / 1024).toFixed(0)} KB</strong></div>}
            </div>
            <div className="review-ai-note">
              <Sparkles size={18} />
              <div><strong>{t('complaint.backendSuggestions')}</strong><p>{t('complaint.notAssessment')} {t('complaint.noInventedAI')}</p></div>
            </div>
            {mutation.isError && <ErrorState message={apiErrorMessage(mutation.error, t)} onRetry={() => void sendReport()} />}
            <div className="form-actions">
              <Button variant="secondary" type="button" onClick={() => setStep('details')}><ArrowLeft size={16} />{t('actions.edit')}</Button>
              <Button type="button" disabled={mutation.isPending} onClick={() => void sendReport()}>{mutation.isPending ? t('complaint.sending') : t('complaint.sendReport')}<ArrowRight size={16} /></Button>
            </div>
            {mutation.isPending && <div className="submission-progress" role="status"><span className="spinner" aria-hidden="true" />{file ? t('complaint.sendingWithPhoto') : t('complaint.sendingToBackend')}</div>}
          </Panel>
        )}
      </form>
      <div className="privacy-note"><ShieldAlert size={16} /><span>{t('complaint.privacyNote')}</span></div>
    </div>
  );
}

function AttachmentList({ complaintId }: { complaintId: number }) {
  const { t } = useTranslation();
  const query = useQuery({ queryKey: ['complaint', complaintId, 'attachments'], queryFn: () => listComplaintAttachments(complaintId), retry: 1 });
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState('');
  async function download(id: number) {
    setBusyId(id);
    setError('');
    try {
      downloadBlob(await downloadAttachment(id), `campusone-complaint-${complaintId}-${id}`);
    } catch (reason) {
      setError(apiErrorMessage(reason, t));
    } finally {
      setBusyId(null);
    }
  }
  if (query.isLoading) return <LoadingState label={t('actions.loading')} />;
  if (query.isError) return <ErrorState message={apiErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />;
  return (
    <>
      <ul className="attachment-list">
        {query.data?.map((file) => (
          <li key={file.id} className="flex items-center justify-between gap-2 py-1.5 border-b border-slate-100 last:border-0">
            <span className="text-sm">
              {file.purpose === 'REPAIR_EVIDENCE' ? 'Repair proof · ' : 'Original · '}
              {file.mime} · {(file.size / 1024).toFixed(0)} KB
            </span>
            <Button variant="secondary" disabled={busyId === file.id} onClick={() => void download(file.id)}>
              {busyId === file.id ? t('actions.loading') : t('campus.download')}
            </Button>
          </li>
        ))}
      </ul>
      {!query.data?.length && <p className="muted-copy">{t('complaint.noAttachments')}</p>}
      {error && <ErrorState message={error} />}
    </>
  );
}

export function ComplaintDetailPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const complaintId = Number(id);
  const validId = Number.isSafeInteger(complaintId) && complaintId > 0;

  const complaint = useQuery({ queryKey: ['complaint', complaintId], queryFn: () => getComplaint(complaintId), enabled: validId, retry: 1 });
  const history = useQuery({ queryKey: ['complaint-history', complaintId], queryFn: () => getComplaintHistory(complaintId), enabled: validId, retry: 1 });
  const comments = useQuery({ queryKey: ['complaint', complaintId, 'comments'], queryFn: () => listComplaintComments(complaintId), enabled: validId, retry: 1 });
  const departments = useQuery({ queryKey: ['departments'], queryFn: listDepartments, enabled: validId, staleTime: 300_000, retry: 1 });
  const escalations = useQuery({ queryKey: ['complaint', complaintId, 'escalations'], queryFn: () => listComplaintEscalations(complaintId), enabled: validId, retry: 1 });
  const deadlineHistory = useQuery({ queryKey: ['complaint', complaintId, 'deadline-history'], queryFn: () => listDeadlineHistory(complaintId), enabled: validId, retry: 1 });
  const verifications = useQuery({ queryKey: ['complaint', complaintId, 'verifications'], queryFn: () => listComplaintVerifications(complaintId), enabled: validId, retry: 1 });

  const submittedState = location.state as { submitted?: boolean; attachmentWarning?: string } | null;
  const [commentText, setCommentText] = useState('');
  const [rating, setRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [extendMinutes, setExtendMinutes] = useState(120);
  const [extendReason, setExtendReason] = useState('');
  const [repairFile, setRepairFile] = useState<File | null>(null);
  const [repairDesc, setRepairDesc] = useState('');
  const [repairNotes, setRepairNotes] = useState('');
  const [verifyReason, setVerifyReason] = useState('');

  const role = (user?.role || '').toUpperCase();
  const isReporter = complaint.data?.user_id === user?.id;
  const isAdmin = role === 'ADMIN';
  const isStaffOrAdmin = role === 'DEPARTMENT_STAFF' || isAdmin;
  const actions = complaint.data ? availableComplaintActions(complaint.data.status, user?.role || '', !!isReporter) : [];

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['complaint', complaintId] }),
      queryClient.invalidateQueries({ queryKey: ['complaint-history', complaintId] }),
      queryClient.invalidateQueries({ queryKey: ['complaint', complaintId, 'attachments'] }),
      queryClient.invalidateQueries({ queryKey: ['complaint', complaintId, 'escalations'] }),
      queryClient.invalidateQueries({ queryKey: ['complaint', complaintId, 'deadline-history'] }),
      queryClient.invalidateQueries({ queryKey: ['complaint', complaintId, 'verifications'] }),
      queryClient.invalidateQueries({ queryKey: ['complaints'] }),
    ]);
  };

  const update = useMutation({ mutationFn: (status: ComplaintStatus) => updateComplaintStatus(complaintId, status), onSuccess: invalidateAll });
  const assign = useMutation({ mutationFn: (departmentId: number) => assignComplaint(complaintId, departmentId), onSuccess: async () => { setSelectedDepartment(''); await invalidateAll(); } });
  const comment = useMutation({ mutationFn: (text: string) => postComplaintComment(complaintId, text), onSuccess: async () => { setCommentText(''); await queryClient.invalidateQueries({ queryKey: ['complaint', complaintId, 'comments'] }); } });
  const feedback = useMutation({ mutationFn: (input: FeedbackInput) => submitComplaintFeedback(complaintId, input.rating, input.text), onSuccess: () => setFeedbackSubmitted(true) });
  const extendMutation = useMutation({
    mutationFn: () => extendComplaintDeadline(complaintId, extendMinutes, extendReason.trim()),
    onSuccess: async () => { setExtendReason(''); await invalidateAll(); },
  });
  const repairMutation = useMutation({
    mutationFn: async () => {
      if (!repairFile) throw new Error('Select a repair image');
      await uploadRepairEvidence(complaintId, repairFile, repairDesc.trim(), repairNotes.trim());
    },
    onSuccess: async () => {
      setRepairFile(null);
      setRepairDesc('');
      setRepairNotes('');
      await invalidateAll();
    },
  });
  const verifyMutation = useMutation({
    mutationFn: (action: VerificationAction) => verifyComplaintResolution(complaintId, action, verifyReason.trim()),
    onSuccess: async () => { setVerifyReason(''); await invalidateAll(); },
  });

  if (!validId) return <div className="app-page"><ErrorState message={t('service.notFound')} /><Link className="text-link" to="/app/complaints"><ArrowLeft size={16} />{t('nav.complaints')}</Link></div>;

  const deadlineDate = complaint.data?.deadline_at ? new Date(complaint.data.deadline_at) : null;
  const isOverdue = deadlineDate ? deadlineDate.getTime() < Date.now() && !['RESOLVED', 'CLOSED', 'REJECTED'].includes(complaint.data?.status || '') : false;

  return (
    <div className="app-page">
      <PageMeta title={`${t('complaint.details')} — CampusOne AI`} description={t('complaint.detailDescription')} privatePage />
      {submittedState?.submitted && <div className="alert alert--success" role="status"><Check size={17} />{t('complaint.submitSuccess')}</div>}
      {submittedState?.attachmentWarning && <div className="alert alert--warning" role="status"><ShieldAlert size={17} />{submittedState.attachmentWarning}</div>}
      {complaint.isLoading ? (
        <LoadingState label={t('actions.loading')} />
      ) : complaint.isError ? (
        <ErrorState message={apiErrorMessage(complaint.error, t)} onRetry={() => void complaint.refetch()} />
      ) : complaint.data && (
        <>
          <PageHeading
            eyebrow={`${t('complaint.report')} #${complaint.data.id}`}
            title={complaint.data.title}
            description={complaint.data.location}
            actions={<Link className="button button--secondary" to="/app/complaints"><ArrowLeft size={16} />{t('nav.complaints')}</Link>}
          />
          <DemoModeBanner />
          <div className="detail-grid">
            <div className="detail-main-column">
              <Panel className="detail-description-card">
                <div className="detail-card-head">
                  <span><FileText size={18} />{t('complaint.reportDetails')}</span>
                  <StatusBadge status={complaint.data.status} />
                </div>
                <p className="detail-description">{complaint.data.description}</p>
                <div className="detail-meta-row">
                  <span><MapPin size={15} />{complaint.data.location}</span>
                  <span><CalendarDays size={15} />{dateLabel(complaint.data.created_at, i18n.resolvedLanguage || 'en')}</span>
                  {complaint.data.equipment_identifier && <span><Wrench size={15} />{complaint.data.equipment_identifier}</span>}
                </div>
              </Panel>

              {/* SLA Deadline & Escalation Panel */}
              <Panel>
                <div className="detail-card-head">
                  <span><Clock3 size={18} />SLA Deadline &amp; Escalation</span>
                  {isOverdue ? (
                    <span className="status-badge status--rejected"><AlertTriangle size={13} />Overdue</span>
                  ) : complaint.data.deadline_at ? (
                    <span className="status-badge status--resolved">SLA Active</span>
                  ) : null}
                </div>
                <div className="detail-meta-row">
                  <span>Deadline: <strong>{complaint.data.deadline_at ? dateLabel(complaint.data.deadline_at, i18n.resolvedLanguage || 'en') : 'Pending assignment'}</strong></span>
                  <span>Escalation level: <strong>L{complaint.data.escalation_level ?? 0}</strong></span>
                </div>
                {escalations.data && escalations.data.length > 0 && (
                  <ul className="mt-3 grid gap-2 text-sm">
                    {escalations.data.map((esc) => (
                      <li key={esc.id} className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-900">
                        <strong>Level {esc.escalation_level}</strong> · {esc.reason} · <small>{dateLabel(esc.created_at, i18n.resolvedLanguage || 'en')}</small>
                      </li>
                    ))}
                  </ul>
                )}
                {deadlineHistory.data && deadlineHistory.data.length > 0 && (
                  <div className="mt-3 text-xs text-slate-600">
                    <strong>Deadline extensions:</strong>
                    {deadlineHistory.data.map((dh) => (
                      <div key={dh.id}>Extended to {dateLabel(dh.new_deadline, i18n.resolvedLanguage || 'en')} — {dh.reason}</div>
                    ))}
                  </div>
                )}
                {isStaffOrAdmin && !['RESOLVED', 'CLOSED', 'REJECTED'].includes(complaint.data.status) && (
                  <form
                    className="mt-4 pt-3 border-t border-slate-100 grid gap-2"
                    onSubmit={(e) => { e.preventDefault(); if (extendReason.trim().length >= 10) extendMutation.mutate(); }}
                  >
                    <strong className="text-sm">Extend deadline (Staff / Admin)</strong>
                    <div className="inline-actions">
                      <select className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm" value={extendMinutes} onChange={(e) => setExtendMinutes(Number(e.target.value))}>
                        <option value={60}>+1 hour</option>
                        <option value={120}>+2 hours</option>
                        <option value={480}>+8 hours</option>
                        <option value={1440}>+24 hours</option>
                      </select>
                      <input
                        className="flex-1 border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                        placeholder="Mandatory reason (min 10 chars)…"
                        value={extendReason}
                        onChange={(e) => setExtendReason(e.target.value)}
                      />
                      <Button type="submit" variant="secondary" disabled={extendReason.trim().length < 10 || extendMutation.isPending}>
                        {extendMutation.isPending ? 'Extending…' : 'Extend'}
                      </Button>
                    </div>
                    {extendMutation.isError && <ErrorState message={apiErrorMessage(extendMutation.error, t)} />}
                  </form>
                )}
              </Panel>

              {/* Repair Evidence Upload (Staff / Admin when IN_PROGRESS) */}
              {isStaffOrAdmin && complaint.data.status === 'IN_PROGRESS' && (
                <Panel>
                  <div className="detail-card-head">
                    <span><FileImage size={18} />Submit repair evidence</span>
                    <span className="analysis-label">Staff</span>
                  </div>
                  <div className="form-stack">
                    <label className="evidence-drop cursor-pointer">
                      <Upload size={24} />
                      <strong>{repairFile ? repairFile.name : 'Choose repair evidence photo (JPG/PNG/WEBP)'}</strong>
                      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setRepairFile(e.target.files?.[0] || null)} />
                    </label>
                    <label className="field">
                      <span>Repair description (min 10 chars)</span>
                      <input value={repairDesc} onChange={(e) => setRepairDesc(e.target.value)} placeholder="Describe the completed repair…" />
                    </label>
                    <label className="field">
                      <span>Resolution notes (min 10 chars)</span>
                      <textarea rows={2} value={repairNotes} onChange={(e) => setRepairNotes(e.target.value)} placeholder="Notes for student verification…" />
                    </label>
                    {repairMutation.isError && <ErrorState message={apiErrorMessage(repairMutation.error, t)} />}
                    <div className="inline-actions">
                      <Button
                        type="button"
                        disabled={!repairFile || repairDesc.trim().length < 10 || repairNotes.trim().length < 10 || repairMutation.isPending}
                        onClick={() => repairMutation.mutate()}
                      >
                        {repairMutation.isPending ? 'Uploading…' : 'Upload repair evidence'}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={update.isPending}
                        onClick={() => update.mutate('AWAITING_VERIFICATION')}
                      >
                        Mark Awaiting Verification
                      </Button>
                    </div>
                  </div>
                </Panel>
              )}

              {/* Student / Admin Verification Panel */}
              {((isReporter && ['AWAITING_VERIFICATION', 'RESOLVED', 'CLOSED'].includes(complaint.data.status)) ||
                (isAdmin && ['AWAITING_VERIFICATION', 'RESOLVED'].includes(complaint.data.status))) && (
                <Panel>
                  <div className="detail-card-head">
                    <span><ShieldCheck size={18} />Resolution Verification</span>
                    <StatusBadge status={complaint.data.status} />
                  </div>
                  <label className="field">
                    <span>Verification / reopening reason (min 10 characters)</span>
                    <textarea
                      rows={2}
                      value={verifyReason}
                      onChange={(e) => setVerifyReason(e.target.value)}
                      placeholder="Confirm the issue is fixed or explain what still needs attention…"
                    />
                  </label>
                  {verifyMutation.isError && <ErrorState message={apiErrorMessage(verifyMutation.error, t)} />}
                  <div className="inline-actions">
                    {isReporter && complaint.data.status === 'AWAITING_VERIFICATION' && (
                      <>
                        <Button type="button" disabled={verifyReason.trim().length < 10 || verifyMutation.isPending} onClick={() => verifyMutation.mutate('CONFIRM')}>
                          <Check size={15} /> Confirm Resolution
                        </Button>
                        <Button type="button" variant="danger" disabled={verifyReason.trim().length < 10 || verifyMutation.isPending} onClick={() => verifyMutation.mutate('REJECT')}>
                          Reject &amp; Reopen
                        </Button>
                      </>
                    )}
                    {isReporter && ['RESOLVED', 'CLOSED'].includes(complaint.data.status) && (
                      <Button type="button" variant="danger" disabled={verifyReason.trim().length < 10 || verifyMutation.isPending} onClick={() => verifyMutation.mutate('REOPEN')}>
                        Reopen Complaint
                      </Button>
                    )}
                    {isAdmin && complaint.data.status === 'AWAITING_VERIFICATION' && (
                      <Button type="button" variant="secondary" disabled={verifyReason.trim().length < 10 || verifyMutation.isPending} onClick={() => verifyMutation.mutate('OVERRIDE_RESOLVE')}>
                        Admin Override Resolve
                      </Button>
                    )}
                    {isAdmin && complaint.data.status === 'RESOLVED' && (
                      <Button type="button" variant="secondary" disabled={verifyReason.trim().length < 10 || verifyMutation.isPending} onClick={() => verifyMutation.mutate('OVERRIDE_CLOSE')}>
                        Admin Override Close
                      </Button>
                    )}
                  </div>
                  {verifications.data && verifications.data.length > 0 && (
                    <ul className="mt-3 grid gap-1.5 text-xs text-slate-600">
                      {verifications.data.map((v) => (
                        <li key={v.id}><strong>{v.verification_status}</strong>: {v.verification_notes} ({dateLabel(v.created_at, i18n.resolvedLanguage || 'en')})</li>
                      ))}
                    </ul>
                  )}
                </Panel>
              )}

              {actions.length > 0 && (
                <Panel className="status-action-panel">
                  <div className="detail-card-head"><span><ShieldCheck size={17} />{t('complaint.availableActions')}</span></div>
                  <p>{t('complaint.statusActionNote')}</p>
                  <div className="inline-actions">
                    {actions.map((next) => (
                      <Button key={next} variant={next === 'REJECTED' ? 'danger' : 'secondary'} disabled={update.isPending} onClick={() => update.mutate(next)}>
                        {t(`status.${next}`, { defaultValue: next })}
                      </Button>
                    ))}
                  </div>
                  {update.isError && <ErrorState message={apiErrorMessage(update.error, t)} onRetry={() => void complaint.refetch()} />}
                </Panel>
              )}

              {isAdmin && !['CLOSED', 'REJECTED', 'RESOLVED'].includes(complaint.data.status) && (
                <Panel className="assignment-card">
                  <div className="detail-card-head"><span><ShieldCheck size={17} />{t('complaint.assignDepartment')}</span></div>
                  <div className="inline-actions">
                    <label className="field field--inline">
                      <span>{t('complaint.department')}</span>
                      <select value={selectedDepartment || complaint.data.department_id || ''} onChange={(event) => setSelectedDepartment(event.target.value)}>
                        <option value="">{t('complaint.selectDepartment')}</option>
                        {departments.data?.map((department) => <option value={department.id} key={department.id}>{department.name}</option>)}
                      </select>
                    </label>
                    <Button disabled={!selectedDepartment || assign.isPending} onClick={() => assign.mutate(Number(selectedDepartment))}>
                      {assign.isPending ? t('actions.loading') : t('complaint.assign')}
                    </Button>
                  </div>
                  {assign.isError && <ErrorState message={apiErrorMessage(assign.error, t)} />}
                </Panel>
              )}

              <Panel className="timeline-panel">
                <div className="detail-card-head">
                  <span><MessageSquareText size={18} />{t('complaint.history')}</span>
                  <span className="timeline-count">{history.data?.length ?? '—'} {t('complaint.updates')}</span>
                </div>
                {history.isLoading ? (
                  <LoadingState label={t('actions.loading')} />
                ) : history.isError ? (
                  <ErrorState message={apiErrorMessage(history.error, t)} onRetry={() => void history.refetch()} />
                ) : history.data?.length ? (
                  <ol className="status-timeline">
                    {history.data.map((entry, index) => (
                      <li key={entry.id} className={index === 0 ? 'is-first' : ''}>
                        <span className="status-timeline__node"><Check size={12} /></span>
                        <div className="status-timeline__body">
                          <strong>{t(`status.${entry.status}`, { defaultValue: entry.status })}</strong>
                          <small>{dateLabel(entry.created_at, i18n.resolvedLanguage || 'en')}</small>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <EmptyState title={t('complaint.noHistory')} body={t('complaint.noHistoryBody')} />
                )}
              </Panel>

              <Panel className="comments-panel">
                <div className="detail-card-head">
                  <span><MessageSquareText size={18} />{t('complaint.comments')}</span>
                  <span className="timeline-count">{comments.data?.pagination.total ?? 0}</span>
                </div>
                {comments.isLoading ? (
                  <LoadingState label={t('actions.loading')} />
                ) : comments.isError ? (
                  <ErrorState message={apiErrorMessage(comments.error, t)} onRetry={() => void comments.refetch()} />
                ) : comments.data?.items.length ? (
                  <ul className="comment-list">
                    {comments.data.items.map((entry) => (
                      <li key={entry.id}>
                        <span className="avatar" aria-hidden="true">{entry.user_id === user?.id ? 'Y' : 'C'}</span>
                        <div>
                          <p>{entry.text}</p>
                          <small>{entry.user_id === user?.id ? t('complaint.you') : t('complaint.campusParticipant')} · {dateLabel(entry.created_at, i18n.resolvedLanguage || 'en')}</small>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState title={t('complaint.noComments')} body={t('complaint.noCommentsBody')} />
                )}
                <form className="comment-compose" onSubmit={(event) => { event.preventDefault(); if (commentText.trim().length > 0) comment.mutate(commentText.trim()); }}>
                  <label className="sr-only" htmlFor="complaint-comment">{t('complaint.addComment')}</label>
                  <textarea id="complaint-comment" rows={2} maxLength={3000} value={commentText} onChange={(event) => setCommentText(event.target.value)} placeholder={t('complaint.commentPlaceholder')} />
                  <Button type="submit" disabled={!commentText.trim() || comment.isPending}>{comment.isPending ? t('actions.loading') : t('complaint.addComment')}</Button>
                </form>
                {comment.isError && <ErrorState message={apiErrorMessage(comment.error, t)} />}
              </Panel>
            </div>

            <aside className="detail-side-column">
              <Panel className="analysis-card">
                <div className="detail-card-head">
                  <span><Sparkles size={18} />{t('complaint.analysis')}</span>
                  <span className="analysis-label">{t('complaint.backend')}</span>
                </div>
                {complaint.data.analysis ? (
                  <>
                    <p className="analysis-summary">{complaint.data.analysis.summary || complaint.data.analysis.explanation || t('complaint.analysisReturned')}</p>
                    <dl className="analysis-fields">
                      {complaint.data.analysis.category && <div><dt>{t('complaint.suggestedCategory')}</dt><dd>{complaint.data.analysis.category}</dd></div>}
                      {complaint.data.analysis.priority && <div><dt>{t('complaint.suggestedPriority')}</dt><dd className={`priority-text priority-text--${complaint.data.analysis.priority.toLowerCase()}`}>{t(`priority.${complaint.data.analysis.priority}`, { defaultValue: complaint.data.analysis.priority })}</dd></div>}
                      {complaint.data.analysis.recommended_department_id && <div><dt>{t('complaint.suggestedDepartment')}</dt><dd>{departments.data?.find((department) => department.id === complaint.data?.analysis?.recommended_department_id)?.name || t('campus.departmentNumber', { id: complaint.data.analysis.recommended_department_id })}</dd></div>}
                      {complaint.data.analysis.possible_duplicate_id && <div><dt>{t('complaint.possibleDuplicate')}</dt><dd><Link to={`/app/complaints/${complaint.data.analysis.possible_duplicate_id}`}>{t('complaint.reviewReportNumber', { id: complaint.data.analysis.possible_duplicate_id })}</Link></dd></div>}
                      {complaint.data.analysis.source && <div><dt>{t('complaint.analysisSource')}</dt><dd>{complaint.data.analysis.source}</dd></div>}
                    </dl>
                    {complaint.data.analysis.emergency_notice && <div className="manual-review-note"><ShieldAlert size={15} />{complaint.data.analysis.emergency_notice}</div>}
                    {complaint.data.analysis.manual_review && <div className="manual-review-note"><ShieldAlert size={15} />{t('complaint.manualReview')}</div>}
                    <p className="analysis-disclaimer">{t('complaint.notAssessment')}</p>
                  </>
                ) : (
                  <div className="analysis-unavailable"><Sparkles size={20} /><p>{t('complaint.noAnalysis')}</p><span>{t('complaint.noInventedAI')}</span></div>
                )}
              </Panel>

              <Panel className="assignment-card">
                <div className="detail-card-head"><span><MapPin size={17} />{t('complaint.department')}</span></div>
                {complaint.data.department_id ? (
                  departments.isLoading ? <LoadingState label={t('actions.loading')} /> : <p>{departments.data?.find((department) => department.id === complaint.data?.department_id)?.name || t('campus.departmentNumber', { id: complaint.data.department_id })}</p>
                ) : (
                  <p>{t('complaint.noDepartment')}</p>
                )}
                {complaint.data.analysis?.recommended_department_id && <p className="muted-copy">{t('complaint.recommendationNotAssignment')}</p>}
              </Panel>

              <Panel className="attachments-panel">
                <div className="detail-card-head"><span><Upload size={17} />{t('complaint.attachments')}</span></div>
                <AttachmentList complaintId={complaintId} />
              </Panel>

              {isReporter && ['RESOLVED', 'CLOSED'].includes(complaint.data.status) && (
                <Panel className="feedback-panel">
                  <h2>{t('complaint.feedback')}</h2>
                  <p>{t('complaint.feedbackHelp')}</p>
                  {feedbackSubmitted ? (
                    <div className="alert alert--success" role="status"><Check size={16} />{t('complaint.feedbackThanks')}</div>
                  ) : (
                    <form className="form-stack" onSubmit={(event) => { event.preventDefault(); const result = feedbackSchema.safeParse({ rating, text: feedbackText }); if (result.success) feedback.mutate(result.data); }}>
                      <label className="field">
                        <span>{t('complaint.rating')}</span>
                        <select value={rating} onChange={(event) => setRating(Number(event.target.value))}>
                          {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} / 5</option>)}
                        </select>
                      </label>
                      <label className="field">
                        <span>{t('complaint.feedbackComment')}</span>
                        <textarea rows={3} maxLength={3000} value={feedbackText} onChange={(event) => setFeedbackText(event.target.value)} />
                      </label>
                      {feedback.isError && <><ErrorState message={apiErrorMessage(feedback.error, t)} /><p className="muted-copy">{t('complaint.feedbackReadLimitation')}</p></>}
                      <Button type="submit" disabled={!feedbackText.trim() || feedback.isPending}>{feedback.isPending ? t('actions.loading') : t('complaint.sendFeedback')}</Button>
                    </form>
                  )}
                </Panel>
              )}

              <div className="detail-help"><CircleHelp size={18} /><div><strong>{t('complaint.needHelp')}</strong><p>{t('complaint.backendAuthorityNote')}</p></div></div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
