import {
  BarChart3, BellRing, Bot, Building2, CheckCircle2, Clock3, FileCheck2,
  Languages, QrCode, RefreshCw, Search, Sparkles, Wrench,
} from 'lucide-react';
import { StaggerGrid, StaggerItem } from '../motion/MotionPrimitives';

export function BentoGridShowcase() {
  return (
    <StaggerGrid className="bento-grid">
      <StaggerItem className="bento-card bento-card--wide bento-card--ice">
        <div>
          <span className="bento-card__icon"><QrCode size={20} /></span>
          <h3>QR Smart Reporting</h3>
          <p>Scan a verified classroom or lab QR label to prefill building, floor, and location context automatically.</p>
        </div>
        <div className="bento-demo flex items-center justify-between gap-3">
          <div>
            <strong className="block text-slate-900">Science Block · Lab 204</strong>
            <span>Illustrative QR verification preview</span>
          </div>
          <span className="status-badge status--resolved">Verified Location</span>
        </div>
      </StaggerItem>

      <StaggerItem className="bento-card bento-card--lavender">
        <div>
          <span className="bento-card__icon"><Sparkles size={20} /></span>
          <h3>AI Complaint Analysis</h3>
          <p>Gemini-backed advisory classification suggests category, priority, and potential duplicates.</p>
        </div>
        <div className="bento-demo">
          <div className="flex justify-between font-semibold text-slate-800">
            <span>Electrical · HIGH</span>
            <span className="text-violet-600">Advisory</span>
          </div>
        </div>
      </StaggerItem>

      <StaggerItem className="bento-card bento-card--mint">
        <div>
          <span className="bento-card__icon"><Building2 size={20} /></span>
          <h3>Department Assignment</h3>
          <p>Administrators route reports to Electrical, IT Services, or Facilities with full audit trails.</p>
        </div>
        <div className="bento-demo">
          <span className="font-semibold text-emerald-700">Assigned → Facilities Team</span>
        </div>
      </StaggerItem>

      <StaggerItem className="bento-card">
        <div>
          <span className="bento-card__icon"><Clock3 size={20} /></span>
          <h3>Automatic Escalation</h3>
          <p>Server-side SLA policies monitor deadlines and escalate overdue issues to supervisors.</p>
        </div>
        <div className="bento-demo">
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden mb-1.5">
            <div className="h-full w-3/4 bg-amber-500 rounded-full" />
          </div>
          <span>SLA Deadline Monitor (Illustrative)</span>
        </div>
      </StaggerItem>

      <StaggerItem className="bento-card bento-card--ice">
        <div>
          <span className="bento-card__icon"><FileCheck2 size={20} /></span>
          <h3>Repair Evidence</h3>
          <p>Maintenance staff upload repair photographs and resolution notes before marking work complete.</p>
        </div>
        <div className="bento-demo flex gap-2">
          <span className="px-2 py-1 rounded bg-slate-100 font-semibold">Before</span>
          <span className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 font-semibold">After · Proof</span>
        </div>
      </StaggerItem>

      <StaggerItem className="bento-card">
        <div>
          <span className="bento-card__icon"><CheckCircle2 size={20} /></span>
          <h3>Student Verification</h3>
          <p>Reporters confirm resolution or reopen with a mandatory reason—closing the accountability loop.</p>
        </div>
        <div className="bento-demo flex gap-2">
          <span className="status-badge status--resolved">Confirm</span>
          <span className="status-badge status--reopened">Reopen</span>
        </div>
      </StaggerItem>

      <StaggerItem className="bento-card bento-card--lavender">
        <div>
          <span className="bento-card__icon"><RefreshCw size={20} /></span>
          <h3>Recurring Problem Detection</h3>
          <p>Detects repeated failures across locations and equipment over 30- and 90-day windows.</p>
        </div>
        <div className="bento-demo flex items-end gap-1.5 h-10">
          {[35, 55, 45, 75, 90, 65].map((h, i) => (
            <span key={i} className="flex-1 rounded-t bg-violet-500/80" style={{ height: `${h}%` }} />
          ))}
        </div>
      </StaggerItem>

      <StaggerItem className="bento-card bento-card--wide bento-card--mint">
        <div>
          <span className="bento-card__icon"><Wrench size={20} /></span>
          <h3>Preventive Maintenance Intelligence</h3>
          <p>Turns historical recurrence clusters into actionable preventive maintenance recommendations for campus admins.</p>
        </div>
        <div className="bento-demo flex items-center justify-between">
          <span>3+ distinct incidents in 30d → Preventive inspection recommended</span>
          <BellRing size={15} className="text-emerald-600" />
        </div>
      </StaggerItem>

      <StaggerItem className="bento-card">
        <div>
          <span className="bento-card__icon"><Search size={20} /></span>
          <h3>AI Lost &amp; Found</h3>
          <p>Report lost or found items with similarity matching and admin-verified ownership claims.</p>
        </div>
      </StaggerItem>

      <StaggerItem className="bento-card bento-card--lavender">
        <div>
          <span className="bento-card__icon"><Bot size={20} /></span>
          <h3>AI Campus Assistant</h3>
          <p>Multilingual conversational assistant grounded in verified campus services and timetables.</p>
        </div>
      </StaggerItem>

      <StaggerItem className="bento-card">
        <div>
          <span className="bento-card__icon"><Languages size={20} /></span>
          <h3>Multilingual &amp; Accessible</h3>
          <p>English, Hindi, and Gujarati with font scaling, high-contrast mode, and low-bandwidth support.</p>
        </div>
      </StaggerItem>

      <StaggerItem className="bento-card bento-card--ice">
        <div>
          <span className="bento-card__icon"><BarChart3 size={20} /></span>
          <h3>Admin Command Center</h3>
          <p>Real-time KPIs, department workload charts, SLA policy configuration, and full audit logs.</p>
        </div>
      </StaggerItem>
    </StaggerGrid>
  );
}
