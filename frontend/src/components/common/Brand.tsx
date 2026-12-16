import { Link } from 'react-router-dom';

export function Brand({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return (
    <Link className={`brand${light ? ' brand--light' : ''}`} to="/" aria-label="CampusOne AI — home">
      <img src="/logo.svg" alt="" width="40" height="40" />
      {!compact && <span className="brand__text"><strong>CampusOne <span>AI</span></strong><small>One Campus. One Platform.</small></span>}
    </Link>
  );
}
