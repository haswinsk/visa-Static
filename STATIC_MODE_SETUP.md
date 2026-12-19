# Static Mode Setup Guide

## Enabling Static Mode

To run the website in static mode (no backend required), create or update your `.env` file with the following environment variables:

```bash
# Feature Flags - Static Mode Configuration
VITE_STATIC_MODE=true
VITE_ENABLE_CUSTOMER_AUTH=false
VITE_ENABLE_GOOGLE_AUTH=false
VITE_ENABLE_EMAIL_OTP=false
VITE_ENABLE_CUSTOMER_DASHBOARD=false
VITE_ENABLE_ADMIN_LOGIN=false
VITE_ENABLE_APPLICATION_TRACKING=false
VITE_ENABLE_STATIC_ENQUIRY=true

# Optional: Set your site URL for sitemap generation
VITE_SITE_URL=https://yourdomain.com

# Optional: Configure contact channels for static enquiry
# These should be set in your catalog.json or via backend when not in static mode
# PUBLIC_CONTACT_EMAIL=your-email@example.com
# WHATSAPP_NUMBER=1234567890
```

**Note**: Since `.env` files are gitignored, you'll need to create this file locally. Copy the values above into your `.env` file in the project root.

## What Static Mode Does

When `VITE_STATIC_MODE=true`:

- **No backend required**: The frontend works independently without Express or MongoDB
- **Public pages only**: Homepage, Countries, About, Contact, Privacy pages remain functional
- **Static data**: Country information comes from `server/fixtures/catalog.json`
- **WhatsApp/Email enquiry**: Contact form opens WhatsApp or email client instead of submitting to backend
- **No authentication**: Login, registration, and customer portal are hidden
- **No admin access**: Admin dashboard routes are disabled
- **No tracking**: Application tracking is disabled

## Switching Back to Full-Stack Mode

To restore full functionality with backend:

```bash
# Feature Flags - Full-Stack Mode Configuration
VITE_STATIC_MODE=false
VITE_ENABLE_CUSTOMER_AUTH=true
VITE_ENABLE_GOOGLE_AUTH=false
VITE_ENABLE_EMAIL_OTP=false
VITE_ENABLE_CUSTOMER_DASHBOARD=true
VITE_ENABLE_ADMIN_LOGIN=true
VITE_ENABLE_APPLICATION_TRACKING=true
VITE_ENABLE_STATIC_ENQUIRY=false

# Backend API URL (required for full-stack mode)
VITE_API_URL=/api
```

Then ensure your Express backend is running and MongoDB is connected.

## Building for Production

Production builds default to static mode when `VITE_STATIC_MODE` is not set. This supports static hosts such as Cloudflare Pages, where the local, gitignored `.env` file is not available. Set `VITE_STATIC_MODE=false` in the build environment to explicitly select full-stack mode.

### Static Mode Build

```bash
# Set static mode environment variables
# Then build
npm run build
```

The output will be in the `dist/` directory, ready for static hosting.

### Full-Stack Mode Build

```bash
# Set full-stack mode environment variables
# Then build
npm run build
```

The output will be in the `dist/` directory, but the frontend will expect the backend API to be available.

## Deployment to Hostinger (Static)

1. Build the project in static mode
2. Upload the contents of `dist/` to Hostinger's `public_html` directory
3. The `.htaccess` file is automatically included for SPA routing
4. Ensure your custom domain and HTTPS are configured in Hostinger

## Important Notes

- **Backend code is preserved**: All Express routes, MongoDB models, and authentication logic remain in the codebase
- **Future reactivation**: Simply change the environment variables to restore full functionality
- **Contact channels**: For static enquiry to work, ensure `catalog.channels.whatsapp` and `catalog.channels.email` are configured in `server/fixtures/catalog.json`
- **No data persistence**: Static mode does not store enquiries or user data - everything goes through WhatsApp/Email
