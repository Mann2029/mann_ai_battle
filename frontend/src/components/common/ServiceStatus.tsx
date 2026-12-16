import { CircleCheck, CircleDashed, CircleX } from 'lucide-react';

export function ServiceStatus({ state, label }: { state: 'connected' | 'pending' | 'error'; label: string }) {
  const Icon = state === 'connected' ? CircleCheck : state === 'error' ? CircleX : CircleDashed;
  return <span className={`service-status service-status--${state}`}><Icon size={15} aria-hidden="true" />{label}</span>;
}
