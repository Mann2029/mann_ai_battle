import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, BookOpen, Building2, CalendarDays, ChevronLeft, ChevronRight, Compass, FilePlus2, HeartPulse, LayoutDashboard, LifeBuoy, Menu, MessageCircle, Search, Settings, ShieldCheck, Sparkles, Users, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { Brand } from '../components/common/Brand';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { AccessibilityControls } from '../components/accessibility/AccessibilityControls';

const iconByKey = { dashboard: LayoutDashboard, report: FilePlus2, complaints: LifeBuoy, lostFound: Search, assistant: Sparkles, timetable: CalendarDays, resources: BookOpen, campus: Compass, notifications: Bell, emergency: HeartPulse, settings: Settings, faculty: Users, staff: Building2, admin: ShieldCheck };
type NavKey = keyof typeof iconByKey;
const primaryItems: Array<{ key: NavKey; to: string }> = [
  { key: 'dashboard', to: '/app' }, { key: 'report', to: '/app/complaints/new' }, { key: 'complaints', to: '/app/complaints' },
  { key: 'lostFound', to: '/app/lost-found' }, { key: 'assistant', to: '/app/assistant' }, { key: 'timetable', to: '/app/timetable' },
  { key: 'resources', to: '/app/resources' }, { key: 'campus', to: '/app/campus' }, { key: 'notifications', to: '/app/notifications' },
  { key: 'emergency', to: '/app/emergency' }, { key: 'settings', to: '/app/settings' },
];

export function DashboardLayout() {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const role = (user?.role || 'STUDENT').toUpperCase();
  const items = [...primaryItems];
  if (role === 'FACULTY' || role === 'ADMIN') items.push({ key: 'faculty', to: '/faculty' });
  if (role === 'DEPARTMENT_STAFF' || role === 'ADMIN') items.push({ key: 'staff', to: '/staff' });
  if (role === 'ADMIN') items.push({ key: 'admin', to: '/admin' });
  const currentTitle = items.find((item) => location.pathname === item.to || (item.to !== '/app' && location.pathname.startsWith(item.to)))?.key || 'dashboard';
  void signOut;
  return <div className={`dashboard-shell${collapsed ? ' dashboard-shell--collapsed' : ''}`}>
    <a className="skip-link" href="#dashboard-content">Skip to content</a>
    <aside className={`app-sidebar${mobileOpen ? ' app-sidebar--mobile-open' : ''}`} aria-label="Application navigation">
      <div className="app-sidebar__brand"><Brand compact={collapsed} /><button className="sidebar-collapse" type="button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}</button><button className="sidebar-mobile-close" type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={19} /></button></div>
      <div className="workspace-label">{!collapsed && <><span className="workspace-dot" aria-hidden="true" />Campus workspace</>}</div>
      <nav className="app-nav">{items.map(({ key, to }) => { const Icon = iconByKey[key]; return <NavLink key={to} to={to} end={to === '/app'} title={collapsed ? t(`nav.${key}`) : undefined} onClick={() => setMobileOpen(false)} className={({ isActive }) => `app-nav__link${isActive ? ' is-active' : ''}`}><Icon size={18} aria-hidden="true" /><span>{t(`nav.${key}`)}</span>{key === 'report' && !collapsed && <span className="nav-plus">+</span>}</NavLink>; })}</nav>
      <div className="sidebar-help"><LifeBuoy size={18} /><span>{!collapsed && <><b>Need a hand?</b><Link to="/help">Visit help centre <ChevronRight size={14} /></Link></>}</span></div>
      <button className="sidebar-profile" type="button" title={user?.email || 'Campus account'} onClick={() => navigate('/app/settings')}><span className="avatar" aria-hidden="true">{(user?.username || 'S').slice(0, 1).toUpperCase()}</span>{!collapsed && <span><strong>{user?.username || 'Campus user'}</strong><small>{role.toLowerCase()}</small></span>}</button>
    </aside>
    {mobileOpen && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
    <div className="dashboard-main"><header className="app-header"><button className="app-mobile-menu" type="button" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={21} /></button><div className="app-header__crumb"><span>CampusOne</span><ChevronRight size={15} /><strong>{t(`nav.${currentTitle}`)}</strong></div><div className="app-header__tools"><LanguageSwitcher compact /><AccessibilityControls /><button className="icon-button" type="button" aria-label={t('nav.notifications')} onClick={() => navigate('/app/notifications')}><Bell size={19} /></button><Link className="header-avatar" to="/app/settings" aria-label="Profile and settings">{(user?.username || 'S').slice(0, 1).toUpperCase()}</Link></div></header>
      <main id="dashboard-content" className="app-content"><Outlet /></main>
      <nav className="mobile-bottom-nav" aria-label="Quick navigation">{[{ to: '/app', key: 'dashboard', icon: LayoutDashboard }, { to: '/app/complaints/new', key: 'report', icon: FilePlus2 }, { to: '/app/complaints', key: 'complaints', icon: LifeBuoy }, { to: '/app/assistant', key: 'assistant', icon: MessageCircle }, { to: '/app/settings', key: 'settings', icon: Settings }].map(({ to, key, icon: Icon }) => <NavLink key={to} to={to} end={to === '/app'} aria-label={t(`nav.${key}`)}><Icon size={19} /><span>{t(`nav.${key}`)}</span></NavLink>)}</nav>
      <button className="mobile-nav-overlay-close sr-only" onClick={() => setMobileOpen(false)} aria-label="Close navigation">Close</button>
      <div className="sr-only" aria-live="polite">{currentTitle}</div>
    </div>
  </div>;
}
