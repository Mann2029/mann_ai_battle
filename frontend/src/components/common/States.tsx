import { AlertTriangle, ArrowRight, CircleDashed, Database, Inbox } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export function LoadingState({ label = 'Loading information' }: { label?: string }) {
  return <div className="loading-state" role="status"><span className="spinner" aria-hidden="true" /><span>{label}</span></div>;
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: { label: string; to: string } }) {
  return <section className="empty-state"><span className="empty-state__icon"><Inbox size={22} aria-hidden="true" /></span><h2>{title}</h2><p>{body}</p>{action && <Link className="text-link" to={action.to}>{action.label}<ArrowRight size={16} aria-hidden="true" /></Link>}</section>;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <div className="alert alert--error" role="alert"><AlertTriangle size={19} aria-hidden="true" /><span>{message}</span>{onRetry && <button className="inline-button" onClick={onRetry}>Try again</button>}</div>;
}

export function BackendPending({ title = 'Backend connection required', compact = false }: { title?: string; compact?: boolean }) {
  const { t } = useTranslation();
  return <aside className={`backend-pending${compact ? ' backend-pending--compact' : ''}`}><span className="backend-pending__icon"><Database size={19} aria-hidden="true" /></span><div><strong>{title}</strong><p>{t('service.backendUnavailable')}</p>{!compact && <p className="backend-pending__fine">No sample records are being shown as live campus data.</p>}</div><CircleDashed className="backend-pending__mark" size={18} aria-hidden="true" /></aside>;
}
