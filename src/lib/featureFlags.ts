/**
 * Centralized Feature Flag Configuration
 * 
 * This file manages all feature flags for the application.
 * When static mode is enabled, the frontend operates independently
 * without requiring the Express backend or MongoDB.
 */

export interface FeatureFlags {
  // Main mode switch
  staticMode: boolean;

  // Customer authentication
  enableCustomerAuth: boolean;
  enableGoogleAuth: boolean;
  enableEmailOtp: boolean;

  // Customer features
  enableCustomerDashboard: boolean;

  // Admin features
  enableAdminLogin: boolean;

  // Application tracking
  enableApplicationTracking: boolean;

  // Enquiry system
  enableStaticEnquiry: boolean;
}

/**
 * Read feature flags from environment variables.
 * Vite exposes environment variables prefixed with VITE_ to the frontend.
 */
export function getFeatureFlags(): FeatureFlags {
  const staticMode = import.meta.env.VITE_STATIC_MODE === 'true';
  const enabledUnlessFalse = (value: string | undefined, defaultValue: boolean) =>
    value === undefined ? defaultValue : value !== 'false';
  return {
    staticMode,
    enableCustomerAuth: enabledUnlessFalse(import.meta.env.VITE_ENABLE_CUSTOMER_AUTH, !staticMode),
    enableGoogleAuth: import.meta.env.VITE_ENABLE_GOOGLE_AUTH === 'true',
    enableEmailOtp: import.meta.env.VITE_ENABLE_EMAIL_OTP === 'true',
    enableCustomerDashboard: enabledUnlessFalse(import.meta.env.VITE_ENABLE_CUSTOMER_DASHBOARD, !staticMode),
    enableAdminLogin: enabledUnlessFalse(import.meta.env.VITE_ENABLE_ADMIN_LOGIN, !staticMode),
    enableApplicationTracking: enabledUnlessFalse(import.meta.env.VITE_ENABLE_APPLICATION_TRACKING, !staticMode),
    enableStaticEnquiry: import.meta.env.VITE_ENABLE_STATIC_ENQUIRY === undefined
      ? staticMode
      : import.meta.env.VITE_ENABLE_STATIC_ENQUIRY === 'true',
  };
}

/**
 * Check if the application is in static mode.
 * In static mode, the frontend should not make backend API calls
 * for public content and should use static data sources.
 */
export function isStaticMode(): boolean {
  return getFeatureFlags().staticMode;
}

/**
 * Check if customer authentication is enabled.
 * When disabled, login/register buttons should be hidden.
 */
export function isCustomerAuthEnabled(): boolean {
  const flags = getFeatureFlags();
  return !flags.staticMode && flags.enableCustomerAuth;
}

/**
 * Check if the admin dashboard is accessible.
 * When disabled, admin login should be hidden from public navigation.
 */
export function isAdminLoginEnabled(): boolean {
  const flags = getFeatureFlags();
  return !flags.staticMode && flags.enableAdminLogin;
}

/**
 * Check if application tracking is enabled.
 * When disabled, tracking UI should be hidden and API calls prevented.
 */
export function isApplicationTrackingEnabled(): boolean {
  const flags = getFeatureFlags();
  return !flags.staticMode && flags.enableApplicationTracking;
}

/**
 * Check if static enquiry mode is enabled.
 * When enabled, enquiries use WhatsApp/Email instead of backend submission.
 */
export function isStaticEnquiryEnabled(): boolean {
  const flags = getFeatureFlags();
  return flags.staticMode && flags.enableStaticEnquiry;
}

/**
 * Check if the customer dashboard should be accessible.
 */
export function isCustomerDashboardEnabled(): boolean {
  const flags = getFeatureFlags();
  return !flags.staticMode && flags.enableCustomerDashboard;
}

/**
 * Check if Google Sign-In is enabled.
 */
export function isGoogleAuthEnabled(): boolean {
  const flags = getFeatureFlags();
  return !flags.staticMode && flags.enableCustomerAuth && flags.enableGoogleAuth;
}

/**
 * Check if email OTP verification is enabled.
 */
export function isEmailOtpEnabled(): boolean {
  const flags = getFeatureFlags();
  return !flags.staticMode && flags.enableCustomerAuth && flags.enableEmailOtp;
}
