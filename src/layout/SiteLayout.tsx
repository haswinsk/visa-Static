import { Suspense, useEffect, useRef, useState } from 'react';
import { ArrowUp, ArrowUpRight, LogIn, LogOut, Menu, MessageCircle, Play, ScanLine, UserRound, X } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Brand from '@/components/Brand';
import { Loading } from '@/components/UI';
import { useCatalog } from '@/context/CatalogContext';
import { useSession } from '@/context/SessionContext';
import { apiError } from '@/lib/api';
import { BUSINESS_CONTACT, buildWhatsAppUrl } from '@/lib/businessContact';
import { BRAND, DISCLAIMER } from '@/lib/types';
import { isApplicationTrackingEnabled, isCustomerAuthEnabled, isCustomerDashboardEnabled, isStaticMode } from '@/lib/featureFlags';
import './layout.css';

const links = [['/', 'Home'], ['/about', 'About Us'], ['/countries', 'Explore Countries'], ['/contact', 'Contact Us']];

function RouteEffects() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!/^#[a-z][a-z0-9-]*$/i.test(hash)) { window.scrollTo({ top: 0, behavior: 'instant' }); return; }
    const id = hash.slice(1);
    const scroll = () => {
      const element = document.getElementById(id);
      if (element) element.scrollIntoView({ block: 'start' });
      return !!element;
    };
    if (scroll()) return;
    const observer = new MutationObserver(() => { if (scroll()) observer.disconnect(); });
    observer.observe(document.getElementById('root')!, { subtree: true, childList: true });
    return () => observer.disconnect();
  }, [pathname, hash]);
  return null;
}

export default function SiteLayout({ replayIntro }: { replayIntro: () => void }) {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { catalog } = useCatalog();
  const { user, status, refresh, signOut } = useSession();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  // Centralized feature flags
  const staticMode = isStaticMode();
  const authEnabled = isCustomerAuthEnabled();
  const trackingEnabled = isApplicationTrackingEnabled();
  const dashboardEnabled = isCustomerDashboardEnabled();

  const whatsappNumber = staticMode ? BUSINESS_CONTACT.whatsappNumber : catalog.channels?.whatsapp ?? '';
  const wa = buildWhatsAppUrl(`Hello ${BRAND}, I would like to discuss a tourist visa consultation.`, whatsappNumber);
  const contactEmail = staticMode ? BUSINESS_CONTACT.email : catalog.channels?.email;
  const accountPath = user?.role === 'admin' ? '/admin' : '/portal';
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => { if (authEnabled && status === 'idle') void refresh(); }, [authEnabled, status, refresh]);
  useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); menuButton.current?.focus(); } };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [open]);
  async function logout() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError('');
    try {
      await signOut();
      setOpen(false);
      navigate('/', { replace: true });
    } catch (problem) {
      setSignOutError(apiError(problem, 'We could not sign you out. Please try again.'));
    } finally {
      setSigningOut(false);
    }
  }
  return <>
    <RouteEffects/>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="site-header" id="top">
      <div className="shell header-inner">
        <Brand/>
        <nav className={`primary-nav${open ? ' is-open' : ''}`} id="primary-nav" aria-label="Main navigation">
          {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}>{label}</NavLink>)}
          {trackingEnabled && <Link className="mobile-track" to="/track" onClick={() => setOpen(false)}><ScanLine size={16}/> Track Application</Link>}
          {authEnabled && (user ? <>
            <Link className="mobile-login" to={accountPath} onClick={() => setOpen(false)}><UserRound size={16} aria-hidden="true"/> {user.name}</Link>
            <button className="mobile-logout" type="button" disabled={signingOut} onClick={() => void logout()}><LogOut size={16} aria-hidden="true"/> {signingOut ? 'Signing out...' : 'Log out'}</button>
          </> : <Link className="mobile-login" to="/login" onClick={() => setOpen(false)}><LogIn size={16} aria-hidden="true"/> Login</Link>)}
          {!authEnabled && !trackingEnabled && <>
            {wa && <a className="mobile-whatsapp" href={wa} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}><MessageCircle size={16} aria-hidden="true"/> WhatsApp Us</a>}
            <Link className="mobile-cta" to="/contact" onClick={() => setOpen(false)}>Book a Consultation <ArrowUpRight size={16} aria-hidden="true"/></Link>
          </>}
        </nav>
        <div className="header-actions">
          {trackingEnabled && <Link className="button button-outline track-link" to="/track"><ScanLine aria-hidden="true"/> Track Application</Link>}
          {authEnabled && (user ? <>
            <Link className="button button-gold account-link" to={accountPath} title={user.name}><UserRound aria-hidden="true"/><span>{user.name}</span></Link>
            <button className="button button-outline logout-link" type="button" disabled={signingOut} onClick={() => void logout()}><LogOut aria-hidden="true"/>{signingOut ? 'Signing out...' : 'Log out'}</button>
          </> : <Link className="button button-gold login-link" to="/login"><LogIn aria-hidden="true"/> Login</Link>)}
          {!authEnabled && !trackingEnabled && <>
            {wa && <a className="button button-outline whatsapp-link" href={wa} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true"/> WhatsApp Us</a>}
            <Link className="button button-gold consult-link" to="/contact">Book a Consultation <ArrowUpRight aria-hidden="true"/></Link>
          </>}
        </div>
        <button ref={menuButton} type="button" className="icon-button menu-toggle" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="primary-nav" aria-label={open ? 'Close menu' : 'Open menu'}>{open ? <X/> : <Menu/>}</button>
      </div>
      {authEnabled && signOutError && <p className="header-auth-error" role="alert">{signOutError}</p>}
    </header>
    <main id="main-content" tabIndex={-1}><Suspense fallback={<Loading/>}><Outlet/></Suspense></main>
    <footer className="site-footer">
      <div className="shell">
        <div className="footer-main">
          <div className="footer-brand"><Brand footer/><p>Personal guidance for your tourist visa journey.</p></div>
          <div className="footer-column"><h2>Explore</h2><Link to="/countries">Countries</Link><Link to="/#services">Tourist visa guidance</Link><Link to="/about">About us</Link></div>
          <div className="footer-column"><h2>Get in touch</h2><Link to="/contact">Book a consultation</Link>{dashboardEnabled && <Link to="/portal">Customer portal</Link>}{wa && <a href={wa} target="_blank" rel="noreferrer">WhatsApp <ArrowUpRight/></a>}{contactEmail && <a href={`mailto:${contactEmail}`}>Email <ArrowUpRight/></a>}</div>
          <div className="footer-column"><h2>Resources</h2>{trackingEnabled && <Link to="/track">Track application</Link>}<Link to="/privacy">Privacy and data</Link><button type="button" onClick={replayIntro}><Play/> Replay intro</button></div>
        </div>
        <p className="footer-disclaimer">{DISCLAIMER}</p>
        <div className="footer-bottom"><span>&copy; {new Date().getFullYear()} {BRAND}</span><button type="button" className="back-top" onClick={() => window.scrollTo({ top: 0 })}>Back to top <ArrowUp size={16}/></button></div>
      </div>
    </footer>
  </>;
}
