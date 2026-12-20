import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const isStaticTestRun = process.env.VITE_STATIC_MODE !== 'false';
const EXPECTED_WA_PREFIX = 'https://wa.me/919280002977?text=';

test.describe('Static website mode verification', () => {
  test.skip(!isStaticTestRun, 'Static mode tests run when VITE_STATIC_MODE=true.');

  test.beforeEach(async ({ page }) => {
    await page.route('**/intro/manifest.json', route => route.fulfill({ json: { frames: [] } }));
  });

  test('no API requests, no console errors, valid WhatsApp links, and responsive public navigation', async ({ page }) => {
    const apiRequests: string[] = [];
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('request', req => {
      if (new URL(req.url()).pathname.startsWith('/api')) apiRequests.push(req.url());
    });
    page.on('console', msg => {
      // The managed browser sandbox blocks third-party images and reports a
      // network error to the console. Keep those separate from app/runtime errors.
      if (msg.type() === 'error' && !msg.text().includes('net::ERR_NETWORK_ACCESS_DENIED')) consoleErrors.push(msg.text());
    });
    page.on('pageerror', error => pageErrors.push(error.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Your Journey Begins Here.' })).toBeVisible();

    const header = page.getByRole('banner');
    const nav = page.getByRole('navigation', { name: 'Main navigation' });
    for (const hiddenLabel of ['Login', 'Track Application', 'Sign up', 'Register', 'Admin Login', 'Log out']) {
      await expect(header.getByText(hiddenLabel, { exact: false })).toHaveCount(0);
    }
    for (const label of ['Home', 'About Us', 'Explore Countries', 'Contact Us']) {
      await expect(nav.getByRole('link', { name: label, exact: true })).toBeVisible();
    }
    await expect(header.getByRole('link', { name: 'Book a Consultation' })).toBeVisible();
    await expect(header.getByRole('link', { name: 'WhatsApp Us' })).toHaveAttribute('href', new RegExp(`^${EXPECTED_WA_PREFIX.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));

    // Ensure Process section hides customer portal step and FAQ hides tracking/portal FAQ
    await expect(page.getByText('customer portal', { exact: false })).toHaveCount(0);
    await expect(page.getByText('How can I track my application?')).toHaveCount(0);

    // Verify ContactBand heading & WhatsApp CTA
    await expect(page.getByRole('heading', { name: "Let's Plan Your Journey." })).toBeVisible();
    await expect(page.locator('.contact-band').getByRole('link', { name: 'WhatsApp Us' })).toHaveAttribute('href', new RegExp(`^${EXPECTED_WA_PREFIX.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));

    // Verify desktop, tablet, and mobile layouts have no horizontal overflow and no header overlap
    for (const [width, height] of [[320, 740], [360, 780], [390, 844], [430, 932], [768, 1024], [900, 900], [1024, 768], [1366, 768], [1440, 900], [1920, 1080]]) {
      await page.setViewportSize({ width, height });
      const layout = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth;
        const brand = document.querySelector('.brand')?.getBoundingClientRect();
        const navEl = document.querySelector('.primary-nav')?.getBoundingClientRect();
        const actions = document.querySelector('.header-actions')?.getBoundingClientRect();
        const desktopHeaderClean = window.innerWidth <= 767 || (
          !!brand && !!navEl && !!actions &&
          brand.right <= navEl.left + 1 &&
          navEl.right <= actions.left + 1 &&
          actions.right <= window.innerWidth + 1
        );
        return { overflow, desktopHeaderClean };
      });
      expect(layout.overflow, `Horizontal overflow at ${width}x${height}`).toBe(false);
      expect(layout.desktopHeaderClean, `Header overlap at ${width}x${height}`).toBe(true);
    }

    // Mobile menu check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Open menu' }).click();
    await expect(nav.getByRole('link', { name: 'Book a Consultation' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'WhatsApp Us' })).toBeVisible();
    await expect(nav.getByText('Login')).toHaveCount(0);
    await expect(nav.getByText('Track Application')).toHaveCount(0);

    // Footer check
    const footer = page.getByRole('contentinfo');
    await expect(footer.getByText('Customer portal')).toHaveCount(0);
    await expect(footer.getByText('Track application')).toHaveCount(0);
    await expect(footer.getByRole('link', { name: 'Book a consultation' })).toBeVisible();
    await expect(footer.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', new RegExp(`^${EXPECTED_WA_PREFIX.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));

    expect(apiRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('country explorer, search, filters, country details, and nested route refresh work without backend', async ({ page }) => {
    const apiRequests: string[] = [];
    page.on('request', req => {
      if (new URL(req.url()).pathname.startsWith('/api')) apiRequests.push(req.url());
    });

    await page.goto('/');
    const search = page.locator('.destinations-section').getByRole('searchbox', { name: 'Search destinations' });
    await search.fill('Canada');
    await expect(page.locator('.destinations-section .country-tile')).toHaveCount(1);
    await search.fill('');

    await page.locator('.destinations-section').getByRole('button', { name: 'Europe', exact: true }).click();
    await expect(page.locator('.destinations-section .country-tile')).toHaveCount(6);
    await page.locator('.destinations-section').getByRole('button', { name: 'All Destinations', exact: true }).click();
    await expect(page.locator('.destinations-section .country-tile')).toHaveCount(15);

    // Navigate to nested routes and reload
    await page.goto('/countries/canada');
    await expect(page.getByRole('heading', { name: 'Canada', level: 1 })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('You are viewing our offline guide')).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Canada', level: 1 })).toBeVisible({ timeout: 15000 });

    // Travel book page
    await page.goto('/countries');
    await expect(page.getByRole('heading', { name: 'Where will your journey take you?' })).toBeVisible({ timeout: 15000 });
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Where will your journey take you?' })).toBeVisible({ timeout: 15000 });

    // About page
    await page.goto('/about');
    await expect(page.getByRole('heading', { name: 'PRIME MERIDIAN OVERSEAS' })).toBeVisible({ timeout: 15000 });

    expect(apiRequests).toEqual([]);
  });

  test('auth, tracking, portal, and admin routes are disabled in static mode', async ({ page }) => {
    const apiRequests: string[] = [];
    page.on('request', req => {
      if (new URL(req.url()).pathname.startsWith('/api')) apiRequests.push(req.url());
    });

    for (const disabledPath of ['/login', '/register', '/track', '/portal', '/admin', '/admin/login']) {
      await page.goto(disabledPath);
      await expect(page.getByRole('heading', { name: /A different direction/i })).toBeVisible({ timeout: 15000 });
    }

    expect(apiRequests).toEqual([]);
  });

  test('enquiry form opens WhatsApp directly with encoded message and zero auth/API calls', async ({ page }) => {
    const apiRequests: string[] = [];
    page.on('request', req => {
      if (new URL(req.url()).pathname.startsWith('/api')) apiRequests.push(req.url());
    });

    await page.addInitScript(() => {
      window.open = ((url?: string | URL) => {
        (window as unknown as { __openedUrls: string[] }).__openedUrls = (window as unknown as { __openedUrls: string[] }).__openedUrls || [];
        if (url) (window as unknown as { __openedUrls: string[] }).__openedUrls.push(String(url));
        return null;
      }) as typeof window.open;
    });

    await page.goto('/contact');
    await expect(page.getByRole('heading', { name: "Let's Plan Your Journey." })).toBeVisible();
    await expect(page.locator('.contact-side').getByRole('link', { name: 'WhatsApp Us' })).toHaveAttribute('href', new RegExp(`^${EXPECTED_WA_PREFIX.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // Verify submit button renders icon, not raw JSX text
    const submitBtn = page.getByRole('button', { name: /Send Enquiry via WhatsApp/i });
    await expect(submitBtn).toBeVisible();
    await expect(submitBtn).not.toContainText('<ArrowUpRight/>');

    // Fill enquiry form
    await page.getByLabel('Full name').fill('Jordan Traveler');
    await page.getByLabel('Email address').fill('jordan@example.com');
    await page.getByLabel('Mobile number (with country code)').fill('+14165550123');
    await page.getByLabel('Nationality').fill('Canadian');
    await page.getByLabel('Current country').fill('Canada');
    await page.getByLabel('Destination country').selectOption('canada');
    await page.getByLabel('Travel purpose').selectOption('Holiday or family visit');
    await page.getByLabel('Message (optional)').fill('Planning a two-week tourist visit.');
    await page.getByRole('checkbox').check();

    await submitBtn.click();

    // No login popup, no API call, WhatsApp opened directly with formatted message
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('status')).toContainText('WhatsApp');

    const openedUrls = await page.evaluate(() => (window as unknown as { __openedUrls?: string[] }).__openedUrls ?? []);
    expect(openedUrls).toHaveLength(1);
    expect(openedUrls[0].startsWith(EXPECTED_WA_PREFIX)).toBe(true);
    const decodedMessage = decodeURIComponent(openedUrls[0].slice(EXPECTED_WA_PREFIX.length));
    expect(decodedMessage).toContain('Hello PRIME MERIDIAN OVERSEAS,');
    expect(decodedMessage).toContain('Name: Jordan Traveler');
    expect(decodedMessage).toContain('Email: jordan@example.com');
    expect(decodedMessage).toContain('Phone: +14165550123');
    expect(decodedMessage).toContain('Destination: Canada');
    expect(decodedMessage).toContain('Travellers: 1');
    expect(decodedMessage).toContain('Purpose: Holiday or family visit');
    expect(decodedMessage).toContain('Message: Planning a two-week tourist visit.');
    expect(apiRequests).toEqual([]);
  });

  test('Cloudflare Pages content policy permits the production app and hero video', async ({ page }) => {
    const headersFile = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8');
    const contentSecurityPolicy = headersFile.match(/Content-Security-Policy:\s*(.+)/)?.[1];
    expect(contentSecurityPolicy).toBeTruthy();
    const violations: string[] = [];
    page.on('console', message => {
      if (message.type() === 'error' && message.text().includes('Content Security Policy')) violations.push(message.text());
    });
    await page.route('**/*', async route => {
      if (route.request().resourceType() !== 'document') return route.continue();
      const response = await route.fetch();
      await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': contentSecurityPolicy! } });
    });

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Your Journey Begins Here.' })).toBeVisible();
    const video = page.locator('.hero video');
    await expect.poll(() => video.evaluate(element => (element as HTMLVideoElement).readyState), { timeout: 15000 }).toBeGreaterThanOrEqual(2);
    await expect.poll(() => video.evaluate(element => (element as HTMLVideoElement).currentTime), { timeout: 5000 }).toBeGreaterThan(0);
    expect(violations).toEqual([]);
  });
});
