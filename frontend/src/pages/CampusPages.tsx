import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowDownToLine, ArrowLeft, ArrowRight, Bell, BookOpen, CalendarDays, Check, CircleHelp, HeartPulse, MapPin, MessageCircle, Plus, Search, Send, ShieldCheck, Sparkles, Upload, UserRound, X } from 'lucide-react';
import { PageHeading } from '../components/common/PageHeading';
import { PageMeta } from '../components/common/PageMeta';
import { LoadingState, EmptyState, ErrorState } from '../components/common/States';
import { DemoModeBanner } from '../components/common/DemoModeBanner';
import { Button } from '../components/ui/Button';
import { Panel } from '../components/ui/Panel';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { apiErrorMessage } from '../utils/errors';
import { lostFoundSchema, profileSchema, passwordChangeSchema, resourceSchema, type LostFoundInput, type ProfileInput, type PasswordChangeInput, type ResourceInput } from '../schemas/forms';
import { analyzeMatches, confirmReturn, createLostFoundItem, decideClaim, getLostFoundItem, listClaims, listItemAttachments, listLostFound, listMatches, submitClaim, uploadItemAttachment } from '../services/lostFoundService';
import { createChatSession, listChatMessages, listChatSessions, sendChatMessage } from '../services/chatService';
import { listCampusLocations, listTimetable, listUpcomingTimetable, listVerifiedEmergencyContacts } from '../services/campusService';
import { createResource, downloadAttachment, downloadResourceAttachment, listResourceAttachments, listResources, uploadResourceAttachment } from '../services/resourceService';
import { listNotifications, markNotificationRead } from '../services/notificationService';
import { changeMyPassword, updateMyProfile } from '../services/userService';

const dateLabel = (value: string, language: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};
const dayLabel = (day: number, language: string) => new Intl.DateTimeFormat(language, { weekday: 'long' }).format(new Date(2024, 0, day + 1));
const shortTime = (value: string) => value.slice(0, 5);
const uploadLimit = 5 * 1024 * 1024;

function FilePicker({ accept, label, file, onPick, preview }: { accept: string; label: string; file: File | null; onPick: (file: File | null) => void; preview?: string }) {
  const { t } = useTranslation();
  const [error, setError] = useState('');
  return <div className="file-picker"><label className="file-picker__label"><Upload size={17} /><span>{label}</span><input type="file" accept={accept} onChange={(event) => {
    const selected = event.currentTarget.files?.[0] || null;
    if (selected && selected.size > uploadLimit) { setError(t('campus.fileTooLarge')); event.currentTarget.value = ''; onPick(null); return; }
    setError(''); onPick(selected);
  }} /></label>{file && <div className="file-picker__chosen"><span>{file.name} · {(file.size / 1024).toFixed(0)} KB</span><button type="button" aria-label={t('actions.removeFile')} onClick={() => { onPick(null); setError(''); }}> <X size={16} /></button></div>}{preview && <img className="file-preview" src={preview} alt={t('campus.uploadPreview')} />}{error && <span className="field-error" role="alert">{error}</span>}<small>{t('campus.fileLimit')}</small></div>;
}

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = name; anchor.rel = 'noopener';
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function AttachmentDownload({ id, title }: { id: number; title: string }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function download() {
    setBusy(true); setError('');
    try { saveBlob(await downloadAttachment(id), title); }
    catch (reason) { setError(apiErrorMessage(reason, t)); }
    finally { setBusy(false); }
  }
  return <span className="attachment-download"><Button variant="secondary" type="button" disabled={busy} onClick={() => void download()}><ArrowDownToLine size={15} />{busy ? t('actions.loading') : t('campus.download')}</Button>{error && <span role="alert" className="field-error">{error}</span>}</span>;
}

function MatchCard({ matchId, candidateId, score, explanation, source }: { matchId: number; candidateId: number; score: number; explanation: string; source: string }) {
  const { t } = useTranslation();
  const candidate = useQuery({ queryKey: ['lost-found', 'candidate', candidateId], queryFn: () => getLostFoundItem(candidateId), retry: 1 });
  return <article className="match-card" data-match={matchId}><div className="match-card__top"><span className="match-score">{Math.round(score * 100)}% {t('campus.similarity')}</span><span className="data-source">{source}</span></div><h3>{candidate.data ? `${candidate.data.kind === 'LOST' ? t('campus.lost') : t('campus.found')}: ${candidate.data.category}` : `${t('campus.item')} #${candidateId}`}</h3>{candidate.data && <p>{candidate.data.location} · {candidate.data.color || t('campus.noColor')}</p>}<p>{explanation}</p><small>{t('campus.matchDisclaimer')}</small></article>;
}

function ClaimList({ itemId, canDecide, currentUserId }: { itemId: number; canDecide: boolean; currentUserId: number }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const claims = useQuery({ queryKey: ['lost-found', itemId, 'claims'], queryFn: () => listClaims(itemId), retry: 1 });
  const decision = useMutation({ mutationFn: ({ claimId, status }: { claimId: number; status: 'APPROVED' | 'REJECTED' }) => decideClaim(claimId, status), onSuccess: () => client.invalidateQueries({ queryKey: ['lost-found', itemId, 'claims'] }) });
  const returned = useMutation({ mutationFn: (claimId: number) => confirmReturn(claimId), onSuccess: () => { void client.invalidateQueries({ queryKey: ['lost-found', itemId] }); void client.invalidateQueries({ queryKey: ['lost-found', itemId, 'claims'] }); } });
  if (claims.isLoading) return <LoadingState label={t('actions.loading')} />;
  if (claims.isError) return <ErrorState message={apiErrorMessage(claims.error, t)} onRetry={() => void claims.refetch()} />;
  if (!claims.data?.length) return <p className="muted-copy">{t('campus.noClaims')}</p>;
  return <div className="claim-list">{claims.data.map((claim) => <article className="claim-card" key={claim.id}><div className="claim-card__top"><strong>{t('campus.claim')} #{claim.id}</strong><span className={`claim-status claim-status--${claim.status.toLowerCase()}`}>{t(`campus.claimStatus.${claim.status}`, { defaultValue: claim.status })}</span></div><p>{claim.evidence}</p><small>{t('campus.claimantNumber', { id: claim.user_id })}</small><div className="inline-actions">{canDecide && claim.status === 'PENDING' && <><Button variant="secondary" disabled={decision.isPending} onClick={() => decision.mutate({ claimId: claim.id, status: 'APPROVED' })}>{t('campus.approve')}</Button><Button variant="danger" disabled={decision.isPending} onClick={() => decision.mutate({ claimId: claim.id, status: 'REJECTED' })}>{t('campus.reject')}</Button></>}{claim.status === 'APPROVED' && (canDecide || claim.user_id === currentUserId) && <Button disabled={returned.isPending} onClick={() => returned.mutate(claim.id)}><Check size={15} />{t('campus.confirmReturn')}</Button>}</div>{decision.isError && <p className="field-error" role="alert">{apiErrorMessage(decision.error, t)}</p>}{returned.isError && <p className="field-error" role="alert">{apiErrorMessage(returned.error, t)}</p>}</article>)}</div>;
}

export function LostFoundPage() {
  const { t, i18n } = useTranslation();
  const { lowBandwidth } = useSettings();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [kind, setKind] = useState('');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const preview = useMemo(() => file ? URL.createObjectURL(file) : undefined, [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const query = useQuery({ queryKey: ['lost-found', 1, kind, search], queryFn: () => listLostFound(1, { kind: kind || undefined, q: search || undefined }), retry: 1, refetchOnWindowFocus: !lowBandwidth });
  const form = useForm<LostFoundInput>({ resolver: zodResolver(lostFoundSchema), defaultValues: { kind: 'LOST', category: '', description: '', color: '', location: '', occurred_at: new Date().toISOString().slice(0, 16), private_details: '' } });
  const create = useMutation({ mutationFn: async (values: LostFoundInput) => {
    const item = await createLostFoundItem({ ...values, occurred_at: new Date(values.occurred_at).toISOString() });
    let uploadWarning = '';
    if (file) { try { await uploadItemAttachment(item.id, file); } catch (reason) { uploadWarning = apiErrorMessage(reason, t); } }
    return { item, uploadWarning };
  }, onSuccess: async ({ item, uploadWarning }) => { await client.invalidateQueries({ queryKey: ['lost-found'] }); navigate(`/app/lost-found/${item.id}`, { state: { uploadWarning } }); } });
  const errors = form.formState.errors;
  return <div className="app-page"><PageMeta title={`${t('nav.lostFound')} — CampusOne AI`} description={t('campus.lostFoundDescription')} privatePage /><PageHeading eyebrow={t('campus.campusServices')} title={t('nav.lostFound')} description={t('campus.lostFoundDescription')} actions={<Button onClick={() => setShowForm((value) => !value)}><Plus size={17} />{showForm ? t('actions.close') : t('campus.reportItem')}</Button>} /><DemoModeBanner />
    {showForm && <Panel className="module-form-panel"><div className="form-section-heading"><span className="form-section-icon form-section-icon--teal"><Search size={18} /></span><div><h2>{t('campus.reportItem')}</h2><p>{t('campus.privateDetailsHelp')}</p></div></div><form className="module-form-grid" onSubmit={form.handleSubmit((values) => create.mutate(values))} noValidate>
      <label className="field"><span>{t('campus.itemType')}</span><select {...form.register('kind')}><option value="LOST">{t('campus.lost')}</option><option value="FOUND">{t('campus.found')}</option></select></label>
      <label className="field"><span>{t('campus.category')}</span><input maxLength={80} {...form.register('category')} aria-invalid={!!errors.category} />{errors.category && <small className="field-error">{errors.category.message}</small>}</label>
      <label className="field"><span>{t('campus.color')}</span><input maxLength={80} {...form.register('color')} /></label>
      <label className="field"><span>{t('campus.location')}</span><input maxLength={200} {...form.register('location')} aria-invalid={!!errors.location} />{errors.location && <small className="field-error">{errors.location.message}</small>}</label>
      <label className="field"><span>{t('campus.when')}</span><input type="datetime-local" {...form.register('occurred_at')} aria-invalid={!!errors.occurred_at} />{errors.occurred_at && <small className="field-error">{errors.occurred_at.message}</small>}</label>
      <label className="field module-form-grid__wide"><span>{t('campus.description')}</span><textarea rows={3} maxLength={3000} {...form.register('description')} aria-invalid={!!errors.description} />{errors.description && <small className="field-error">{errors.description.message}</small>}</label>
      <label className="field module-form-grid__wide"><span>{t('campus.privateDetails')}</span><textarea rows={2} maxLength={2000} {...form.register('private_details')} /><small>{t('campus.privateDetailsHelp')}</small></label>
      <div className="module-form-grid__wide"><FilePicker accept="image/jpeg,image/png,image/webp" label={t('campus.itemPhoto')} file={file} onPick={setFile} preview={preview} /></div>
      {create.isError && <div className="module-form-grid__wide"><ErrorState message={apiErrorMessage(create.error, t)} /></div>}
      <div className="module-form-grid__wide form-actions"><Button type="button" variant="secondary" onClick={() => setShowForm(false)}>{t('actions.cancel')}</Button><Button type="submit" disabled={create.isPending}>{create.isPending ? t('actions.loading') : t('campus.publishItem')}</Button></div>
    </form></Panel>}
    <Panel className="module-list-panel"><div className="module-toolbar"><label className="search-field"><Search size={17} /><span className="sr-only">{t('actions.search')}</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('campus.searchItems')} /></label><label className="select-field"><span className="sr-only">{t('campus.itemType')}</span><select value={kind} onChange={(event) => setKind(event.target.value)}><option value="">{t('campus.allItems')}</option><option value="LOST">{t('campus.lost')}</option><option value="FOUND">{t('campus.found')}</option></select></label></div>
      {query.isLoading ? <LoadingState label={t('actions.loading')} /> : query.isError ? <ErrorState message={apiErrorMessage(query.error, t)} onRetry={() => void query.refetch()} /> : query.data?.items.length ? <div className="module-card-grid">{query.data.items.map((item) => <article className="item-card" key={item.id}><div className={`item-card__kind item-card__kind--${item.kind.toLowerCase()}`}>{item.kind === 'LOST' ? t('campus.lost') : t('campus.found')} · {item.category}</div><h2><Link to={`/app/lost-found/${item.id}`}>{item.category}</Link></h2><p>{item.description}</p><div className="item-card__meta"><span><MapPin size={14} />{item.location}</span><span>{item.color || t('campus.noColor')}</span></div><div className="item-card__footer"><small>{dateLabel(item.occurred_at, i18n.resolvedLanguage || 'en')}</small><Link className="text-link" to={`/app/lost-found/${item.id}`}>{t('actions.learnMore')}<ArrowRight size={15} /></Link></div></article>)}</div> : <EmptyState title={t('campus.noItems')} body={t('campus.noItemsBody')} action={{ label: t('campus.reportItem'), to: '/app/lost-found' }} />}
      {query.data && <div className="pagination-row"><span>{t('campus.pageOf', { page: query.data.pagination.page, pages: Math.max(1, query.data.pagination.total_pages) })} · {query.data.pagination.total} {t('campus.items')}</span><div><Button variant="secondary" disabled={query.data.pagination.page <= 1} onClick={() => { void client.invalidateQueries({ queryKey: ['lost-found'] }); }} type="button">{t('actions.retry')}</Button></div></div>}
    </Panel>
  </div>;
}

export function LostFoundDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const client = useQueryClient();
  const [evidence, setEvidence] = useState('');
  const itemId = Number(id);
  const valid = Number.isSafeInteger(itemId) && itemId > 0;
  const item = useQuery({ queryKey: ['lost-found', itemId], queryFn: () => getLostFoundItem(itemId), enabled: valid, retry: 1 });
  const isAdmin = user?.role.toUpperCase() === 'ADMIN';
  const isOwner = !!item.data && item.data.user_id === user?.id;
  const matches = useQuery({ queryKey: ['lost-found', itemId, 'matches'], queryFn: () => listMatches(itemId), enabled: !!item.data && (isOwner || isAdmin), retry: 1 });
  const attachments = useQuery({ queryKey: ['lost-found', itemId, 'attachments'], queryFn: () => listItemAttachments(itemId), enabled: !!item.data, retry: 1 });
  const analyze = useMutation({ mutationFn: () => analyzeMatches(itemId), onSuccess: () => client.invalidateQueries({ queryKey: ['lost-found', itemId, 'matches'] }) });
  const claim = useMutation({ mutationFn: () => submitClaim(itemId, evidence), onSuccess: async () => { setEvidence(''); await client.invalidateQueries({ queryKey: ['lost-found', itemId, 'claims'] }); } });
  const submittedState = location.state as { uploadWarning?: string } | null;
  if (!valid) return <div className="app-page"><ErrorState message={t('service.notFound')} /><Link className="text-link" to="/app/lost-found"><ArrowLeft size={16} />{t('nav.lostFound')}</Link></div>;
  return <div className="app-page"><PageMeta title={t('campus.itemDetails')} description={t('campus.lostFoundDescription')} privatePage />{item.isLoading ? <LoadingState label={t('actions.loading')} /> : item.isError ? <ErrorState message={apiErrorMessage(item.error, t)} onRetry={() => void item.refetch()} /> : item.data && <>
    <PageHeading eyebrow={`${t('campus.item')} #${item.data.id}`} title={item.data.category} description={item.data.location} actions={<Link className="button button--secondary" to="/app/lost-found"><ArrowLeft size={16} />{t('nav.lostFound')}</Link>} /><DemoModeBanner />
    {submittedState?.uploadWarning && <div className="alert alert--warning" role="status"><AlertTriangle size={17} />{t('campus.itemCreatedImageFailed')} {submittedState.uploadWarning}</div>}
    <div className="detail-grid"><div className="detail-main-column"><Panel><div className="detail-card-head"><span><Search size={18} />{item.data.kind === 'LOST' ? t('campus.lostItem') : t('campus.foundItem')}</span><span className="claim-status">{t(`campus.itemStatus.${item.data.status}`, { defaultValue: item.data.status })}</span></div><p className="detail-description">{item.data.description}</p><div className="detail-meta-row"><span><MapPin size={15} />{item.data.location}</span><span>{item.data.color || t('campus.noColor')}</span><span>{dateLabel(item.data.occurred_at, 'en')}</span></div>{item.data.private_details && <div className="private-details"><strong>{t('campus.privateDetails')}</strong><p>{item.data.private_details}</p></div>}
      <h3>{t('campus.attachments')}</h3>{attachments.isLoading ? <LoadingState label={t('actions.loading')} /> : attachments.isError ? <ErrorState message={apiErrorMessage(attachments.error, t)} onRetry={() => void attachments.refetch()} /> : attachments.data?.length ? <ul className="attachment-list">{attachments.data.map((file) => <li key={file.id}><span>{file.mime} · {(file.size / 1024).toFixed(0)} KB</span><AttachmentDownload id={file.id} title={`campus-item-${itemId}-${file.id}`} /></li>)}</ul> : <p className="muted-copy">{t('campus.noAttachments')}</p>}
    </Panel>
    {item.data.kind === 'FOUND' && item.data.status === 'OPEN' && !isOwner && <Panel className="claim-form-panel"><h2>{t('campus.claimItem')}</h2><p>{t('campus.claimHelp')}</p><label className="field"><span>{t('campus.claimEvidence')}</span><textarea rows={3} minLength={10} maxLength={2000} value={evidence} onChange={(event) => setEvidence(event.target.value)} /></label>{claim.isError && <ErrorState message={apiErrorMessage(claim.error, t)} />}{claim.isSuccess && <div className="alert alert--success" role="status"><Check size={16} />{t('campus.claimSubmitted')}</div>}<Button disabled={evidence.trim().length < 10 || claim.isPending} onClick={() => claim.mutate()}>{claim.isPending ? t('actions.loading') : t('campus.submitClaim')}</Button></Panel>}
    {(item.data.kind === 'LOST' || isAdmin || isOwner) && <Panel><div className="detail-card-head"><span><Sparkles size={18} />{t('campus.suggestedMatches')}</span><Button variant="secondary" disabled={analyze.isPending} onClick={() => analyze.mutate()}>{analyze.isPending ? t('actions.loading') : t('campus.refreshMatches')}</Button></div><p className="muted-copy">{t('campus.matchDisclaimer')}</p>{analyze.isError && <ErrorState message={apiErrorMessage(analyze.error, t)} />}{matches.isLoading ? <LoadingState label={t('actions.loading')} /> : matches.isError ? <ErrorState message={apiErrorMessage(matches.error, t)} onRetry={() => void matches.refetch()} /> : matches.data?.length ? <div className="match-list">{matches.data.map((match) => <MatchCard key={match.id} matchId={match.id} candidateId={match.candidate_id} score={match.score} explanation={match.explanation} source={match.source} />)}</div> : <EmptyState title={t('campus.noMatches')} body={t('campus.noMatchesBody')} />}</Panel>}
    <Panel><div className="detail-card-head"><span><ShieldCheck size={18} />{t('campus.claims')}</span></div><ClaimList itemId={itemId} canDecide={isAdmin} currentUserId={user?.id || 0} />{isOwner && !isAdmin && <p className="muted-copy">{t('campus.claimPrivacyNote')}</p>}</Panel>
    </div><aside className="detail-side-column"><Panel className="fact-panel"><h2>{t('campus.important')}</h2><p>{t('campus.matchDisclaimer')}</p><p>{t('campus.claimApprovalNote')}</p></Panel></aside></div>
  </>}</div>;
}

export function AssistantPage() {
  const { t, i18n } = useTranslation();
  const { lowBandwidth } = useSettings();
  const client = useQueryClient();
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const sessions = useQuery({ queryKey: ['chat', 'sessions'], queryFn: () => listChatSessions(1), retry: 1, refetchOnWindowFocus: !lowBandwidth });
  useEffect(() => { if (sessionId === null && sessions.data?.items[0]) setSessionId(sessions.data.items[0].id); }, [sessionId, sessions.data]);
  const messages = useQuery({ queryKey: ['chat', 'messages', sessionId], queryFn: () => listChatMessages(sessionId!, 1), enabled: sessionId !== null, retry: 1 });
  const create = useMutation({ mutationFn: createChatSession, onSuccess: async (session) => { await client.invalidateQueries({ queryKey: ['chat', 'sessions'] }); setSessionId(session.id); } });
  const send = useMutation({ mutationFn: () => sendChatMessage(sessionId!, message.trim(), (i18n.resolvedLanguage || 'en').split('-')[0]), onSuccess: async () => { setMessage(''); await client.invalidateQueries({ queryKey: ['chat', 'messages', sessionId] }); } });
  const prompts = [t('campus.promptLocation'), t('campus.promptTimetable'), t('campus.promptResources'), t('campus.promptEmergency')];
  return <div className="app-page"><PageMeta title={`${t('nav.assistant')} — CampusOne AI`} description={t('campus.assistantDescription')} privatePage /><PageHeading eyebrow={t('campus.groundedAssistant')} title={t('nav.assistant')} description={t('campus.assistantDescription')} actions={<Button variant="secondary" disabled={create.isPending} onClick={() => create.mutate()}><Plus size={16} />{t('campus.newConversation')}</Button>} /><DemoModeBanner />
    <div className="chat-shell"><aside className="chat-sessions"><h2>{t('campus.conversations')}</h2>{sessions.isLoading ? <LoadingState label={t('actions.loading')} /> : sessions.isError ? <ErrorState message={apiErrorMessage(sessions.error, t)} onRetry={() => void sessions.refetch()} /> : sessions.data?.items.length ? sessions.data.items.map((session) => <button className={`chat-session${session.id === sessionId ? ' is-active' : ''}`} key={session.id} onClick={() => setSessionId(session.id)}><MessageCircle size={16} />{t('campus.conversationNumber', { id: session.id })}</button>) : <p className="muted-copy">{t('campus.noConversations')}</p>}</aside>
      <section className="chat-panel" aria-label={t('campus.conversation')}><div className="chat-panel__header"><span><Sparkles size={18} />{t('campus.groundedAssistant')}</span><span className="data-source">{(i18n.resolvedLanguage || 'en').toUpperCase()}</span></div>
        <div className="chat-messages" aria-live="polite">{sessionId === null ? <EmptyState title={t('campus.startConversation')} body={t('campus.startConversationHelp')} action={{ label: t('campus.newConversation'), to: '/app/assistant' }} /> : messages.isLoading ? <LoadingState label={t('actions.loading')} /> : messages.isError ? <ErrorState message={apiErrorMessage(messages.error, t)} onRetry={() => void messages.refetch()} /> : messages.data?.items.length ? messages.data.items.map((entry) => <article className={`chat-message chat-message--${entry.role}`} key={entry.id}><span className="chat-message__role">{entry.role === 'user' ? t('campus.you') : t('campus.assistant')}</span><div className="chat-message__body">{entry.role === 'assistant' ? <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>{entry.text}</ReactMarkdown> : <p>{entry.text}</p>}</div><small>{entry.source === 'fallback' ? t('campus.fallbackSource') : entry.role === 'assistant' ? t('campus.backendAssistant') : ''}</small></article>) : <div className="chat-welcome"><span className="chat-welcome__icon"><Sparkles size={22} /></span><h2>{t('campus.askAboutCampus')}</h2><p>{t('campus.groundedOnly')}</p><div className="prompt-list">{prompts.map((prompt) => <button key={prompt} type="button" onClick={() => setMessage(prompt)}>{prompt}<ArrowRight size={14} /></button>)}</div></div>}</div>
        {send.isError && <ErrorState message={apiErrorMessage(send.error, t)} onRetry={() => send.mutate()} />}
        <form className="chat-compose" onSubmit={(event) => { event.preventDefault(); if (message.trim() && sessionId !== null) send.mutate(); }}><label className="sr-only" htmlFor="chat-message">{t('campus.message')}</label><textarea id="chat-message" rows={2} maxLength={3000} value={message} onChange={(event) => setMessage(event.target.value)} placeholder={t('campus.askPlaceholder')} disabled={sessionId === null || send.isPending} /><Button type="submit" disabled={!message.trim() || sessionId === null || send.isPending} aria-label={t('campus.sendMessage')}>{send.isPending ? t('actions.loading') : <><Send size={16} />{t('campus.sendMessage')}</>}</Button></form><p className="chat-disclaimer"><CircleHelp size={14} />{t('campus.groundedDisclaimer')}</p>
      </section>
    </div>
  </div>;
}

export function TimetablePage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const client = useQueryClient();
  const [day, setDay] = useState<number | undefined>(undefined);
  const query = useQuery({ queryKey: ['timetable', day], queryFn: () => listTimetable(1, day), retry: 1 });
  const upcoming = useQuery({ queryKey: ['timetable', 'upcoming'], queryFn: listUpcomingTimetable, retry: 1, staleTime: 30_000 });
  const locations = useQuery({ queryKey: ['campus-locations', 'timetable'], queryFn: () => listCampusLocations(1), retry: 1, staleTime: 300_000 });
  const isFaculty = user?.role.toUpperCase() === 'FACULTY';
  const isAdmin = user?.role.toUpperCase() === 'ADMIN';
  const entries = useMemo(() => [...(query.data?.items || [])].sort((a, b) => a.day - b.day || a.start_time.localeCompare(b.start_time)), [query.data]);
  return <div className="app-page"><PageMeta title={`${t('nav.timetable')} — CampusOne AI`} description={t('campus.timetableDescription')} privatePage /><PageHeading eyebrow={isFaculty ? t('campus.facultySchedule') : t('campus.academicSchedule')} title={t('nav.timetable')} description={t('campus.timetableDescription')} /><DemoModeBanner />
    <Panel className="module-list-panel"><div className="module-toolbar"><label className="select-field"><span>{t('campus.filterDay')}</span><select value={day ?? ''} onChange={(event) => setDay(event.target.value === '' ? undefined : Number(event.target.value))}><option value="">{t('campus.allDays')}</option>{Array.from({ length: 7 }, (_, index) => <option value={index} key={index}>{dayLabel(index, i18n.resolvedLanguage || 'en')}</option>)}</select></label><span className="data-source"><CalendarDays size={14} />{isFaculty ? t('campus.facultyOnly') : t('campus.semesterScoped')}</span></div>
      {upcoming.isLoading ? <LoadingState label={t('actions.loading')} /> : upcoming.isError ? <ErrorState message={apiErrorMessage(upcoming.error, t)} onRetry={() => void upcoming.refetch()} /> : upcoming.data?.length ? <div className="upcoming-strip"><span className="upcoming-strip__icon"><CalendarDays size={21} /></span><div><small>{t('campus.upcomingFromService')}</small><strong>{upcoming.data[0].subject}</strong><span>{dayLabel(upcoming.data[0].day, i18n.resolvedLanguage || 'en')} · {shortTime(upcoming.data[0].start_time)}–{shortTime(upcoming.data[0].end_time)}</span></div></div> : <div className="notice notice--quiet">{t('campus.noUpcoming')}</div>}
      {query.isLoading ? <LoadingState label={t('actions.loading')} /> : query.isError ? <ErrorState message={apiErrorMessage(query.error, t)} onRetry={() => void query.refetch()} /> : entries.length ? <div className="timetable-list">{entries.map((entry) => <article className="timetable-card" key={entry.id}><div className="timetable-card__time"><strong>{shortTime(entry.start_time)}</strong><span>{shortTime(entry.end_time)}</span></div><div className="timetable-card__main"><small>{dayLabel(entry.day, i18n.resolvedLanguage || 'en')} · {t('campus.semesterNumber', { number: entry.semester })}</small><h2>{entry.subject}</h2><p><UserRound size={14} />{t('campus.facultyNumber', { id: entry.faculty_id })}<span>·</span><MapPin size={14} />{locations.data?.items.find((location) => location.id === entry.location_id)?.name || t('campus.locationNumber', { id: entry.location_id })}</p></div></article>)}</div> : <EmptyState title={t('campus.noSchedule')} body={t('campus.noScheduleBody')} />}
      {query.data && query.data.pagination.total_pages > 1 && <div className="pagination-row"><span>{t('campus.pageOf', { page: query.data.pagination.page, pages: query.data.pagination.total_pages })}</span><div><Button variant="secondary" disabled={query.data.pagination.page <= 1} onClick={() => void client.invalidateQueries({ queryKey: ['timetable'] })}>{t('actions.retry')}</Button></div></div>}
      {isAdmin && <div className="integration-note"><ShieldCheck size={16} /><span>{t('campus.adminScheduleNote')}</span></div>}
    </Panel>
  </div>;
}

function ResourceCard({ id, title, description, subject, semester }: { id: number; title: string; description: string; subject: string; semester: number }) {
  const { t } = useTranslation();
  const files = useQuery({ queryKey: ['resources', id, 'attachments'], queryFn: () => listResourceAttachments(id), retry: 1 });
  const [downloadError, setDownloadError] = useState('');
  const [busy, setBusy] = useState(false);
  async function download(fileId: number, fileName: string) {
    setBusy(true); setDownloadError('');
    try { saveBlob(await downloadResourceAttachment(fileId), fileName); }
    catch (error) { setDownloadError(apiErrorMessage(error, t)); }
    finally { setBusy(false); }
  }
  return <article className="resource-card"><span className="resource-card__icon"><BookOpen size={20} /></span><div className="resource-card__content"><div className="resource-card__meta"><span>{subject}</span><span>{t('campus.semesterNumber', { number: semester })}</span></div><h2>{title}</h2><p>{description || t('campus.noResourceDescription')}</p>{files.isLoading ? <small>{t('actions.loading')}</small> : files.isError ? <small className="field-error">{apiErrorMessage(files.error, t)}</small> : files.data?.length ? <div className="resource-files">{files.data.map((file) => <Button key={file.id} variant="secondary" disabled={busy} onClick={() => void download(file.id, `${title}-${file.id}`)}><ArrowDownToLine size={15} />{busy ? t('actions.loading') : t('campus.downloadFile')} ({file.mime})</Button>)}</div> : <small>{t('campus.noResourceFile')}</small>}{downloadError && <p className="field-error" role="alert">{downloadError}</p>}</div></article>;
}

export function ResourcesPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { lowBandwidth } = useSettings();
  const client = useQueryClient();
  const [subject, setSubject] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [uploadWarning, setUploadWarning] = useState('');
  const canUpload = ['FACULTY', 'ADMIN'].includes(user?.role.toUpperCase() || '');
  const query = useQuery({ queryKey: ['resources', 1, subject, semesterFilter], queryFn: () => listResources(1, { subject: subject || undefined, semester: semesterFilter ? Number(semesterFilter) : undefined }), retry: 1, refetchOnWindowFocus: !lowBandwidth });
  const form = useForm<ResourceInput>({ resolver: zodResolver(resourceSchema), defaultValues: { title: '', description: '', subject: '', semester: user?.profile?.semester || 1 } });
  const create = useMutation({ mutationFn: async (values: ResourceInput) => { const resource = await createResource(values); let warning = ''; if (file) { try { await uploadResourceAttachment(resource.id, file); } catch (error) { warning = apiErrorMessage(error, t); } } return { resource, warning }; }, onSuccess: async ({ warning }) => { setUploadWarning(warning); form.reset(); setFile(null); setShowForm(false); await client.invalidateQueries({ queryKey: ['resources'] }); } });
  const errors = form.formState.errors;
  return <div className="app-page"><PageMeta title={`${t('nav.resources')} — CampusOne AI`} description={t('campus.resourcesDescription')} privatePage /><PageHeading eyebrow={t('campus.academicSupport')} title={t('nav.resources')} description={t('campus.resourcesDescription')} actions={canUpload ? <Button onClick={() => setShowForm((value) => !value)}><Plus size={16} />{showForm ? t('actions.close') : t('campus.shareResource')}</Button> : undefined} /><DemoModeBanner />
    {uploadWarning && <div className="alert alert--warning" role="status"><AlertTriangle size={16} />{t('campus.resourceSavedUploadFailed')} {uploadWarning}</div>}
    {showForm && canUpload && <Panel className="module-form-panel"><h2>{t('campus.shareResource')}</h2><p>{t('campus.resourceUploadPermission')}</p><form className="module-form-grid" onSubmit={form.handleSubmit((values) => create.mutate(values))} noValidate><label className="field"><span>{t('campus.resourceTitle')}</span><input maxLength={200} {...form.register('title')} />{errors.title && <small className="field-error">{errors.title.message}</small>}</label><label className="field"><span>{t('campus.subject')}</span><input maxLength={150} {...form.register('subject')} />{errors.subject && <small className="field-error">{errors.subject.message}</small>}</label><label className="field"><span>{t('campus.semester')}</span><select {...form.register('semester')}><option value="">{t('campus.selectSemester')}</option>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}</select>{errors.semester && <small className="field-error">{errors.semester.message}</small>}</label><label className="field module-form-grid__wide"><span>{t('campus.description')}</span><textarea rows={3} maxLength={3000} {...form.register('description')} /></label><div className="module-form-grid__wide"><FilePicker accept=".pdf,image/jpeg,image/png,image/webp" label={t('campus.resourceFile')} file={file} onPick={setFile} /></div>{create.isError && <div className="module-form-grid__wide"><ErrorState message={apiErrorMessage(create.error, t)} /></div>}<div className="module-form-grid__wide form-actions"><Button type="button" variant="secondary" onClick={() => setShowForm(false)}>{t('actions.cancel')}</Button><Button type="submit" disabled={create.isPending}>{create.isPending ? t('actions.loading') : t('campus.publishResource')}</Button></div></form></Panel>}
    <Panel className="module-list-panel"><div className="module-toolbar"><label className="search-field"><Search size={17} /><span className="sr-only">{t('campus.subject')}</span><input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder={t('campus.filterSubject')} /></label><label className="select-field"><span>{t('campus.semester')}</span><select value={semesterFilter} onChange={(event) => setSemesterFilter(event.target.value)}><option value="">{t('campus.allSemesters')}</option>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}</select></label></div>
      {query.isLoading ? <LoadingState label={t('actions.loading')} /> : query.isError ? <ErrorState message={apiErrorMessage(query.error, t)} onRetry={() => void query.refetch()} /> : query.data?.items.length ? <div className="resource-list">{query.data.items.map((resource) => <ResourceCard key={resource.id} id={resource.id} title={resource.title} description={resource.description} subject={resource.subject} semester={resource.semester} />)}</div> : <EmptyState title={t('campus.noResources')} body={t('campus.noResourcesBody')} />}
    </Panel>
  </div>;
}

export function CampusDirectoryPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const locations = useQuery({ queryKey: ['campus-locations', search, kind], queryFn: () => listCampusLocations(1, search, kind), retry: 1 });
  const isAdmin = user?.role.toUpperCase() === 'ADMIN';
  return <div className="app-page"><PageMeta title={`${t('nav.campus')} — CampusOne AI`} description={t('campus.directoryDescription')} privatePage /><PageHeading eyebrow={t('campus.verifiedDirectory')} title={t('nav.campus')} description={t('campus.directoryDescription')} actions={isAdmin ? <Button onClick={() => setShowAdd((value) => !value)}><Plus size={16} />{t('campus.addLocation')}</Button> : undefined} /><DemoModeBanner />{showAdd && isAdmin && <AddLocationForm onClose={() => setShowAdd(false)} />}
    <Panel className="module-list-panel"><div className="module-toolbar"><label className="search-field"><Search size={17} /><span className="sr-only">{t('actions.search')}</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('campus.searchLocations')} /></label><label className="select-field"><span>{t('campus.locationKind')}</span><select value={kind} onChange={(event) => setKind(event.target.value)}><option value="">{t('campus.allKinds')}</option><option value="BUILDING">{t('campus.kind.BUILDING')}</option><option value="CLASSROOM">{t('campus.kind.CLASSROOM')}</option><option value="LAB">{t('campus.kind.LAB')}</option><option value="SERVICE">{t('campus.kind.SERVICE')}</option></select></label></div>
      {locations.isLoading ? <LoadingState label={t('actions.loading')} /> : locations.isError ? <ErrorState message={apiErrorMessage(locations.error, t)} onRetry={() => void locations.refetch()} /> : locations.data?.items.length ? <div className="module-card-grid">{locations.data.items.map((location) => <article className="location-card" key={location.id}><span className="location-card__icon"><MapPin size={20} /></span><div className="location-card__kind">{t(`campus.kind.${location.kind}`, { defaultValue: location.kind })}</div><h2>{location.name}</h2><p className="location-card__building">{location.building}</p>{location.description && <p>{location.description}</p>}<span className="verified-mark"><ShieldCheck size={14} />{t('campus.verified')}</span></article>)}</div> : <EmptyState title={t('campus.noLocations')} body={t('campus.noLocationsBody')} />}
      <p className="integration-note"><CircleHelp size={15} />{t('campus.directoryTextFallback')}</p>
    </Panel>
  </div>;
}

function AddLocationForm({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [name, setName] = useState('');
  const [building, setBuilding] = useState('');
  const [description, setDescription] = useState('');
  const [kind, setKind] = useState<'BUILDING' | 'CLASSROOM' | 'LAB' | 'SERVICE'>('BUILDING');
  const [confirmed, setConfirmed] = useState(false);
  const save = useMutation({ mutationFn: () => import('../services/campusService').then(({ createCampusLocation }) => createCampusLocation({ name, building, description, kind, verified: true })), onSuccess: async () => { await client.invalidateQueries({ queryKey: ['campus-locations'] }); onClose(); } });
  return <Panel className="module-form-panel"><h2>{t('campus.addLocation')}</h2><p>{t('campus.locationVerificationHelp')}</p><div className="module-form-grid"><label className="field"><span>{t('campus.locationName')}</span><input maxLength={150} value={name} onChange={(event) => setName(event.target.value)} /></label><label className="field"><span>{t('campus.building')}</span><input maxLength={150} value={building} onChange={(event) => setBuilding(event.target.value)} /></label><label className="field"><span>{t('campus.locationKind')}</span><select value={kind} onChange={(event) => setKind(event.target.value as typeof kind)}><option value="BUILDING">{t('campus.kind.BUILDING')}</option><option value="CLASSROOM">{t('campus.kind.CLASSROOM')}</option><option value="LAB">{t('campus.kind.LAB')}</option><option value="SERVICE">{t('campus.kind.SERVICE')}</option></select></label><label className="field module-form-grid__wide"><span>{t('campus.description')}</span><textarea rows={2} maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} /></label><label className="consent-check module-form-grid__wide"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} /><span>{t('campus.confirmVerified')}</span></label>{save.isError && <div className="module-form-grid__wide"><ErrorState message={apiErrorMessage(save.error, t)} /></div>}<div className="module-form-grid__wide form-actions"><Button variant="secondary" onClick={onClose}>{t('actions.cancel')}</Button><Button disabled={!confirmed || !name.trim() || !building.trim() || save.isPending} onClick={() => save.mutate()}>{t('campus.addVerifiedLocation')}</Button></div></div></Panel>;
}

export function EmergencyPage() {
  const { t } = useTranslation();
  const contacts = useQuery({ queryKey: ['emergency', 'verified'], queryFn: listVerifiedEmergencyContacts, retry: 1, staleTime: 300_000 });
  return <div className="app-page"><PageMeta title={`${t('nav.emergency')} — CampusOne AI`} description={t('campus.emergencyDescription')} privatePage /><PageHeading eyebrow={t('campus.verifiedOnly')} title={t('nav.emergency')} description={t('campus.emergencyDescription')} /><div className="emergency-warning"><HeartPulse size={20} /><div><strong>{t('campus.noDispatch')}</strong><p>{t('campus.noDispatchBody')}</p></div></div><DemoModeBanner />
    <Panel className="module-list-panel">{contacts.isLoading ? <LoadingState label={t('actions.loading')} /> : contacts.isError ? <ErrorState message={apiErrorMessage(contacts.error, t)} onRetry={() => void contacts.refetch()} /> : contacts.data?.length ? <div className="module-card-grid">{contacts.data.map((contact) => <article className="emergency-card" key={contact.id}><span className="emergency-card__icon"><HeartPulse size={22} /></span><span className="verified-mark"><ShieldCheck size={14} />{t('campus.verified')}</span><h2>{contact.name}</h2><p><MapPin size={15} />{contact.location}</p><a className="button button--primary" href={`tel:${contact.phone}`}><HeartPulse size={16} />{t('campus.callVerifiedContact')} · {contact.phone}</a></article>)}</div> : <EmptyState title={t('campus.noEmergencyContacts')} body={t('campus.noEmergencyContactsBody')} />}</Panel>
  </div>;
}

export function NotificationsPage() {
  const { t, i18n } = useTranslation();
  const { lowBandwidth } = useSettings();
  const client = useQueryClient();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const query = useQuery({ queryKey: ['notifications', 1, unreadOnly], queryFn: () => listNotifications(1, unreadOnly), retry: 1, refetchInterval: lowBandwidth ? false : 60_000, refetchOnWindowFocus: !lowBandwidth });
  const mark = useMutation({ mutationFn: markNotificationRead, onSuccess: () => client.invalidateQueries({ queryKey: ['notifications'] }) });
  return <div className="app-page"><PageMeta title={`${t('nav.notifications')} — CampusOne AI`} description={t('campus.notificationsDescription')} privatePage /><PageHeading eyebrow={t('campus.accountUpdates')} title={t('nav.notifications')} description={t('campus.notificationsDescription')} /><DemoModeBanner />
    <Panel className="module-list-panel"><div className="module-toolbar"><span className="data-source"><Bell size={15} />{t('campus.serverRefreshOnly')}</span><label className="consent-check"><input type="checkbox" checked={unreadOnly} onChange={(event) => setUnreadOnly(event.target.checked)} /><span>{t('campus.unreadOnly')}</span></label></div>
      {query.isLoading ? <LoadingState label={t('actions.loading')} /> : query.isError ? <ErrorState message={apiErrorMessage(query.error, t)} onRetry={() => void query.refetch()} /> : query.data?.items.length ? <ul className="notification-list">{query.data.items.map((item) => <li className={`notification-row${item.read ? '' : ' is-unread'}`} key={item.id}><span className="notification-row__icon"><Bell size={17} /></span><div className="notification-row__content"><div className="notification-row__meta"><span>{t(`campus.notificationKind.${item.kind}`, { defaultValue: item.kind })}</span><time>{dateLabel(item.created_at, i18n.resolvedLanguage || 'en')}</time></div><p>{item.message}</p></div>{!item.read && <Button variant="secondary" disabled={mark.isPending} onClick={() => mark.mutate(item.id)}>{t('campus.markRead')}</Button>}</li>)}</ul> : <EmptyState title={t('campus.noNotifications')} body={t('campus.noNotificationsBody')} />}
      {query.data && <div className="pagination-row"><span>{t('campus.unreadCount', { count: query.data.items.filter((item) => !item.read).length })}</span><span>{t('campus.pageOf', { page: query.data.pagination.page, pages: Math.max(1, query.data.pagination.total_pages) })}</span></div>}
      {mark.isError && <ErrorState message={apiErrorMessage(mark.error, t)} />}
    </Panel>
  </div>;
}

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  const { user, refreshProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const profileForm = useForm<ProfileInput>({ resolver: zodResolver(profileSchema), values: { display_name: user?.profile?.display_name || '', semester: user?.profile?.semester ?? '', language: (user?.language === 'hi' || user?.language === 'gu' ? user.language : 'en') } });
  const passwordForm = useForm<PasswordChangeInput>({ resolver: zodResolver(passwordChangeSchema), defaultValues: { current_password: '', new_password: '', confirm_new_password: '' } });
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [error, setError] = useState('');
  const profile = useMutation({ mutationFn: updateMyProfile, onSuccess: async (_result, variables) => { setProfileSuccess(true); await refreshProfile(); await i18n.changeLanguage(variables.language); } });
  const password = useMutation({ mutationFn: ({ current_password, new_password }: PasswordChangeInput) => changeMyPassword(current_password, new_password), onSuccess: async () => { setPasswordSuccess(true); passwordForm.reset(); await signOut(); } });
  return <div className="app-page app-page--narrow"><PageMeta title={`${t('nav.settings')} — CampusOne AI`} description={t('campus.settingsDescription')} privatePage /><PageHeading eyebrow={t('campus.account')} title={t('nav.settings')} description={t('campus.settingsDescription')} /><DemoModeBanner />
    <Panel className="settings-profile"><div className="settings-identity"><span className="avatar avatar--large">{(user?.username || 'U').slice(0, 1).toUpperCase()}</span><div><h2>{user?.profile?.display_name || user?.username}</h2><p>{user?.email} · {t(`nav.${user?.role.toLowerCase()}`, { defaultValue: user?.role })}</p></div></div><form className="form-stack" onSubmit={profileForm.handleSubmit(async (values) => { setProfileSuccess(false); setError(''); try { await profile.mutateAsync({ display_name: values.display_name, semester: values.semester === '' ? null : Number(values.semester), language: values.language }); } catch (reason) { setError(apiErrorMessage(reason, t)); } })} noValidate><h2>{t('campus.profileDetails')}</h2><label className="field"><span>{t('campus.displayName')}</span><input maxLength={100} {...profileForm.register('display_name')} /></label><label className="field"><span>{t('campus.semester')}</span><select {...profileForm.register('semester')}><option value="">{t('campus.notSet')}</option>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}</select></label><label className="field"><span>{t('accessibility.language')}</span><select {...profileForm.register('language')}><option value="en">English</option><option value="hi">हिन्दी</option><option value="gu">ગુજરાતી</option></select></label>{error && <ErrorState message={error} />}{profileSuccess && <div className="alert alert--success" role="status"><Check size={16} />{t('campus.profileSaved')}</div>}<Button type="submit" disabled={profile.isPending}>{profile.isPending ? t('actions.loading') : t('actions.save')}</Button></form></Panel>
    <Panel className="settings-password"><h2>{t('campus.changePassword')}</h2><p>{t('campus.passwordSessionNotice')}</p>{passwordSuccess ? <div className="alert alert--success" role="status"><Check size={16} />{t('campus.passwordChanged')}<Button onClick={() => navigate('/login', { replace: true, state: { message: t('campus.passwordChanged') } })}>{t('nav.login')}</Button></div> : <form className="form-stack" onSubmit={passwordForm.handleSubmit(async (values) => { setError(''); try { await password.mutateAsync(values); } catch (reason) { setError(apiErrorMessage(reason, t)); } })} noValidate><label className="field"><span>{t('campus.currentPassword')}</span><input type="password" autoComplete="current-password" {...passwordForm.register('current_password')} /></label><label className="field"><span>{t('campus.newPassword')}</span><input type="password" autoComplete="new-password" {...passwordForm.register('new_password')} /><small>{t('campus.minimumPassword')}</small>{passwordForm.formState.errors.new_password && <small className="field-error">{passwordForm.formState.errors.new_password.message}</small>}</label><label className="field"><span>{t('auth.confirmPassword')}</span><input type="password" autoComplete="new-password" {...passwordForm.register('confirm_new_password')} />{passwordForm.formState.errors.confirm_new_password && <small className="field-error">{passwordForm.formState.errors.confirm_new_password.message}</small>}</label>{error && <ErrorState message={error} />}{password.isError && <ErrorState message={apiErrorMessage(password.error, t)} />}{passwordSuccess && <div className="alert alert--success" role="status">{t('campus.passwordChanged')}</div>}<Button type="submit" disabled={password.isPending}>{password.isPending ? t('actions.loading') : t('campus.updatePassword')}</Button></form>}</Panel>
  </div>;
}
