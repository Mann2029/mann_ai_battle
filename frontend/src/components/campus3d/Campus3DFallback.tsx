import { Building2, CheckCircle2, QrCode, ShieldCheck } from 'lucide-react';

export interface CampusZone {
  id: string;
  name: string;
  kind: string;
  status: string;
  detail: string;
}

export const CONCEPTUAL_ZONES: CampusZone[] = [
  { id: 'academic', name: 'Academic Block', kind: 'Classrooms & Lecture Halls', status: 'QR Active · On Track', detail: 'Smart classroom reporting & timetable hub' },
  { id: 'labs', name: 'Science & Computing Labs', kind: 'Equipment & Facilities', status: 'AI Routed · 2h SLA', detail: 'Equipment-level recurrence tracking' },
  { id: 'library', name: 'Central Library', kind: 'Study & Resources', status: 'QR Active · Verified', detail: '24/7 facility & lighting monitoring' },
  { id: 'admin', name: 'Administration Hub', kind: 'Command Center', status: 'SLA & Escalation', detail: 'Department routing & audit oversight' },
];

export function Campus3DFallback({
  selected,
  onSelect,
  reason,
}: {
  selected: CampusZone;
  onSelect: (zone: CampusZone) => void;
  reason?: string;
}) {
  return (
    <div className="campus-3d-shell" role="region" aria-label="Conceptual smart campus illustration">
      <div className="campus-3d-badge">
        <Building2 size={14} />
        <span>Conceptual Campus View {reason ? `· ${reason}` : ''}</span>
      </div>
      <svg
        viewBox="0 0 640 420"
        className="w-full h-[440px] block"
        role="img"
        aria-label="Conceptual architectural diagram of CampusOne smart campus"
      >
        <defs>
          <linearGradient id="campusSky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EFF6FF" />
            <stop offset="100%" stopColor="#F5F3FF" />
          </linearGradient>
        </defs>
        <rect width="640" height="420" fill="url(#campusSky)" />
        {/* Campus ground plane */}
        <polygon points="320,85 570,210 320,340 70,210" fill="#ECFDF5" stroke="#CBD5E1" strokeWidth="1.5" />
        {/* Pathways */}
        <path d="M195 148 L445 274 M445 148 L195 274" stroke="#E2E8F0" strokeWidth="14" strokeLinecap="round" />
        <path d="M195 148 L445 274 M445 148 L195 274" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" />

        {/* Academic Block */}
        <g
          className="cursor-pointer"
          onClick={() => onSelect(CONCEPTUAL_ZONES[0])}
          tabIndex={0}
          role="button"
          aria-label="Select Academic Block"
        >
          <polygon points="180,150 260,110 320,140 240,180" fill="#DBEAFE" stroke="#2563EB" strokeWidth={selected.id === 'academic' ? 2.5 : 1.2} />
          <polygon points="180,150 240,180 240,225 180,195" fill="#FFFFFF" stroke="#CBD5E1" />
          <polygon points="240,180 320,140 320,185 240,225" fill="#EFF6FF" stroke="#CBD5E1" />
          <circle cx="250" cy="135" r="8" fill="#2563EB" />
          <text x="250" y="139" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="700">QR</text>
        </g>

        {/* Science Labs */}
        <g
          className="cursor-pointer"
          onClick={() => onSelect(CONCEPTUAL_ZONES[1])}
          tabIndex={0}
          role="button"
          aria-label="Select Science and Computing Labs"
        >
          <polygon points="350,145 430,105 495,138 415,178" fill="#EDE9FE" stroke="#7C3AED" strokeWidth={selected.id === 'labs' ? 2.5 : 1.2} />
          <polygon points="350,145 415,178 415,220 350,187" fill="#FFFFFF" stroke="#CBD5E1" />
          <polygon points="415,178 495,138 495,180 415,220" fill="#F5F3FF" stroke="#CBD5E1" />
          <circle cx="422" cy="133" r="8" fill="#7C3AED" />
          <text x="422" y="137" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="700">AI</text>
        </g>

        {/* Central Library */}
        <g
          className="cursor-pointer"
          onClick={() => onSelect(CONCEPTUAL_ZONES[2])}
          tabIndex={0}
          role="button"
          aria-label="Select Central Library"
        >
          <polygon points="160,235 235,198 295,228 220,265" fill="#D1FAE5" stroke="#059669" strokeWidth={selected.id === 'library' ? 2.5 : 1.2} />
          <polygon points="160,235 220,265 220,300 160,270" fill="#FFFFFF" stroke="#CBD5E1" />
          <polygon points="220,265 295,228 295,263 220,300" fill="#ECFDF5" stroke="#CBD5E1" />
        </g>

        {/* Admin Hub */}
        <g
          className="cursor-pointer"
          onClick={() => onSelect(CONCEPTUAL_ZONES[3])}
          tabIndex={0}
          role="button"
          aria-label="Select Administration Hub"
        >
          <polygon points="345,230 420,192 485,225 410,263" fill="#E0F2FE" stroke="#0EA5E9" strokeWidth={selected.id === 'admin' ? 2.5 : 1.2} />
          <polygon points="345,230 410,263 410,302 345,269" fill="#FFFFFF" stroke="#CBD5E1" />
          <polygon points="410,263 485,225 485,264 410,302" fill="#ECFEFF" stroke="#CBD5E1" />
        </g>

        {/* Landscaping trees */}
        {[[120, 205], [320, 105], [525, 205], [320, 315]].map(([cx, cy], idx) => (
          <g key={idx}>
            <circle cx={cx} cy={cy} r="12" fill="#A7F3D0" stroke="#059669" strokeWidth="1" />
            <circle cx={cx - 3} cy={cy - 3} r="5" fill="#6EE7B7" />
          </g>
        ))}
      </svg>

      <div className="campus-3d-tooltip">
        <div>
          <strong>{selected.name} · {selected.kind}</strong>
          <small>{selected.detail}</small>
        </div>
        <span className="status-badge status--resolved">
          <CheckCircle2 size={13} />
          {selected.status}
        </span>
      </div>

      <div className="preview-float-card preview-float-card--top">
        <span className="preview-float-icon"><QrCode size={15} /></span>
        <span><b>QR Smart Reporting</b><small>Scan &amp; prefill location</small></span>
      </div>
      <div className="preview-float-card preview-float-card--bottom">
        <span className="preview-float-icon preview-float-icon--violet"><ShieldCheck size={15} /></span>
        <span><b>Verified Accountability</b><small>SLA &amp; repair proof</small></span>
      </div>
    </div>
  );
}
