import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Home from '@/pages/Home';
import SiteLayout from '@/layout/SiteLayout';
import { CatalogProvider } from '@/context/CatalogContext';
import { SessionProvider } from '@/context/SessionContext';
import { Loading } from '@/components/UI';
import IntroGate from '@/intro/IntroGate';
import { isCustomerAuthEnabled, isApplicationTrackingEnabled, isCustomerDashboardEnabled, isAdminLoginEnabled } from '@/lib/featureFlags';

const Countries = lazy(() => import('@/pages/PublicPages').then(page => ({ default: page.CountriesPage })));
const Country = lazy(() => import('@/pages/PublicPages').then(page => ({ default: page.CountryPage })));
const About = lazy(() => import('@/pages/PublicPages').then(page => ({ default: page.AboutPage })));
const Privacy = lazy(() => import('@/pages/PublicPages').then(page => ({ default: page.PrivacyPage })));
const NotFound = lazy(() => import('@/pages/PublicPages').then(page => ({ default: page.NotFound })));
const Contact = lazy(() => import('@/pages/Contact'));
// Keep backend-dependent screens out of static production bundles entirely.
// Vite replaces this env value at build time, so static builds drop these imports.
const staticBuild = import.meta.env.VITE_STATIC_MODE === 'true';
const Auth = staticBuild ? null : lazy(() => import('@/pages/AuthPage'));
const Portal = staticBuild ? null : lazy(() => import('@/pages/Portal'));
const Track = staticBuild ? null : lazy(() => import('@/pages/Portal').then(page => ({ default: page.Track })));
const Admin = staticBuild ? null : lazy(() => import('@/admin/AdminPage'));

export default function App() {
  const authEnabled = isCustomerAuthEnabled();
  const trackingEnabled = isApplicationTrackingEnabled();
  const dashboardEnabled = isCustomerDashboardEnabled();
  const adminEnabled = isAdminLoginEnabled();

  return <BrowserRouter><CatalogProvider><SessionProvider><IntroGate>{replay => <Suspense fallback={<Loading/>}><Routes>
    <Route element={<SiteLayout replayIntro={replay}/>}>
      <Route index element={<Home/>}/>
      <Route path="countries" element={<Countries/>}/>
      <Route path="countries/:slug" element={<Country/>}/>
      <Route path="visa-services" element={<Navigate to="/#services" replace/>}/>
      <Route path="about" element={<About/>}/>
      <Route path="contact" element={<Contact/>}/>
      <Route path="privacy" element={<Privacy/>}/>
      {trackingEnabled && Track && <Route path="track" element={<Track/>}/>}
      {dashboardEnabled && Portal && <Route path="portal" element={<Portal/>}/>}
      {authEnabled && Auth && <>
        <Route path="login" element={<Auth key="login" mode="login"/>}/>
        <Route path="register" element={<Auth key="register" mode="register"/>}/>
        <Route path="forgot-password" element={<Auth key="forgot" mode="forgot"/>}/>
        <Route path="reset-password" element={<Auth key="reset" mode="reset"/>}/>
      </>}
      {adminEnabled && Auth && <Route path="admin/login" element={<Auth key="admin" mode="admin"/>}/>}
      <Route path="*" element={<NotFound/>}/>
    </Route>
    {adminEnabled && Admin && <Route path="admin" element={<Admin/>}/>}
  </Routes></Suspense>}</IntroGate></SessionProvider></CatalogProvider></BrowserRouter>;
}
