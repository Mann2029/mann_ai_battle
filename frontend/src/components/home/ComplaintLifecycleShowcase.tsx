import { StaggerGrid, StaggerItem } from '../motion/MotionPrimitives';

const LIFECYCLE_STEPS = [
  ['01', 'QR Smart Reporting', 'Scan a verified campus QR label or select a location to start a structured report.'],
  ['02', 'AI Complaint Analysis', 'Gemini API suggests category, priority, summary, and possible duplicate reports.'],
  ['03', 'Department Assignment', 'Administrators route the issue to the responsible maintenance or IT department.'],
  ['04', 'Deadline Monitoring', 'Versioned SLA policies track expected resolution deadlines from backend timestamps.'],
  ['05', 'Automatic Escalation', 'Scheduled backend jobs escalate overdue complaints to supervisors at L1 and L2.'],
  ['06', 'Repair Evidence', 'Maintenance staff upload repair photographs and resolution notes for review.'],
  ['07', 'Student Verification', 'The original reporter confirms the fix or reopens the issue with a mandatory reason.'],
  ['08', 'Recurring Detection', 'Analytics cluster repeated incidents across locations, categories, and equipment.'],
  ['09', 'Preventive Maintenance', 'Administrators receive data-backed recommendations to stop repeat failures.'],
];

export function ComplaintLifecycleShowcase() {
  return (
    <StaggerGrid className="lifecycle-flow">
      {LIFECYCLE_STEPS.map(([step, title, text]) => (
        <StaggerItem key={step} className="lifecycle-node">
          <span className="lifecycle-node__step">{step}</span>
          <div>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        </StaggerItem>
      ))}
    </StaggerGrid>
  );
}
