import { Link, NavLink, Outlet } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Brand } from '../components/common/Brand';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { AccessibilityControls } from '../components/accessibility/AccessibilityControls';

export function PublicLayout() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const links = [['/', t('nav.home')], ['/features', t('nav.features')], ['/about', t('nav.about')], ['/help', t('nav.help')]];
  return <div className="public-shell">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="public-header">
      <div className="public-header__inner"><Brand />
        <nav className={`public-nav${open ? ' public-nav--open' : ''}`} aria-label="Main navigation">
          {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}>{label}</NavLink>)}
          <div className="public-nav__mobile-actions"><Link className="button button--secondary" to="/login">{t('nav.login')}</Link><Link className="button button--primary" to="/register">{t('nav.getStarted')}<ArrowRight size={16} /></Link></div>
        </nav>
        <div className="public-header__tools"><LanguageSwitcher compact /><AccessibilityControls /><Link className="header-login" to="/login">{t('nav.login')}</Link><Link className="button button--primary header-cta" to="/register">{t('nav.getStarted')}<ArrowRight size={16} /></Link>
          <button className="mobile-menu-button" type="button" aria-expanded={open} aria-label={open ? 'Close navigation' : 'Open navigation'} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
      </div>
    </header>
    <main id="main-content"><Outlet /></main>
    <footer className="public-footer"><div className="public-footer__main"><Brand light /><p>{t('tagline')}</p><div className="public-footer__links"><Link to="/about">{t('nav.about')}</Link><Link to="/help">{t('nav.help')}</Link><Link to="/privacy">Privacy draft</Link><Link to="/terms">Terms draft</Link></div></div><div className="public-footer__bottom"><span>CampusOne AI · A frontend for a campus platform</span><span>Policies are drafts for institutional review.</span></div></footer>
  </div>;
}
