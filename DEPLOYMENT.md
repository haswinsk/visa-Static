# PRIME MERIDIAN OVERSEAS - Deployment Guide

## Overview

This project supports two deployment modes:
1. **Static Mode**: Frontend-only deployment (no backend required)
2. **Full-Stack Mode**: Frontend + Express backend + MongoDB

## Static Mode Deployment (Hostinger)

### Prerequisites
- Hostinger account with web hosting
- Custom domain configured
- HTTPS enabled (recommended)

### Step 1: Configure Static Mode

Create or update your `.env` file in the project root:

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

# Set your production site URL
VITE_SITE_URL=https://yourdomain.com
```

### Step 2: Configure Contact Channels

Edit `server/fixtures/catalog.json` to add your contact information:

```json
{
  "channels": {
    "whatsapp": "1234567890",
    "email": "your-email@example.com",
    "phone": "+1 234 567 8900",
    "address": "Your Office Address",
    "businessHours": "Mon-Fri 9am-6pm",
    "socialLinks": [
      { "label": "Facebook", "url": "https://facebook.com/yourpage" },
      { "label": "Instagram", "url": "https://instagram.com/yourpage" }
    ]
  }
}
```

**Important**: WhatsApp number must be in international format without `+` or spaces (e.g., `1234567890`).

### Step 3: Build the Project

```bash
npm install
npm run build
```

This creates a `dist/` directory with:
- Optimized JavaScript bundles
- CSS files
- Static assets (images, fonts)
- `.htaccess` file for Apache routing
- `robots.txt` and `sitemap.xml`

### Step 4: Upload to Hostinger

#### Option A: Using Hostinger File Manager
1. Log in to Hostinger hPanel
2. Go to Files > File Manager
3. Navigate to `public_html`
4. Upload all contents from your local `dist/` directory
5. Ensure `.htaccess` is uploaded (it may be hidden by default)

#### Option B: Using FTP/SFTP
1. Use FileZilla or similar FTP client
2. Connect to your Hostinger FTP account
3. Navigate to `public_html`
4. Upload all contents from `dist/`

### Step 5: Verify Deployment

1. Open your domain in a browser
2. Test navigation:
   - Homepage loads
   - Countries page works
   - Country detail pages load
   - About page loads
   - Contact page loads
3. Test enquiry form:
   - Fill in form details
   - Select WhatsApp or Email
   - Verify the correct application opens with prefilled message
4. Test mobile responsiveness
5. Check that login/tracking links are hidden

### Step 6: SEO Configuration

The build automatically generates:
- `robots.txt`: Configured to allow search engine crawling
- `sitemap.xml`: Lists all public pages

Verify these are accessible:
- `https://yourdomain.com/robots.txt`
- `https://yourdomain.com/sitemap.xml`

Submit your sitemap to Google Search Console for better indexing.

## Full-Stack Mode Deployment

### Prerequisites
- Node.js hosting (VPS, Render, Railway, etc.)
- MongoDB Atlas account
- SMTP service (optional, for emails)

### Step 1: Configure Environment Variables

```bash
# Backend Configuration
NODE_ENV=production
PORT=8787
FRONTEND_URL=https://yourdomain.com
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<database>
JWT_SECRET=<generate-with-openssl-rand-hex-48>
BCRYPT_COST=12

# SMTP Configuration (optional)
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@example.com
SMTP_PASSWORD=your-app-password
MAIL_FROM=noreply@yourdomain.com
ADMIN_NOTIFY_EMAIL=admin@yourdomain.com

# Frontend Configuration
VITE_API_URL=https://api.yourdomain.com/api
VITE_SITE_URL=https://yourdomain.com
VITE_STATIC_MODE=false
VITE_ENABLE_CUSTOMER_AUTH=true
VITE_ENABLE_CUSTOMER_DASHBOARD=true
VITE_ENABLE_ADMIN_LOGIN=true
VITE_ENABLE_APPLICATION_TRACKING=true
VITE_ENABLE_STATIC_ENQUIRY=false

# Cloudinary (for images)
CLOUDINARY_URL=cloudinary://<api-key>:<api-secret>@<cloud-name>

# AWS S3 (for document storage)
S3_BUCKET=your-bucket-name
S3_REGION=us-east-1
S3_ACCESS_KEY_ID=your-access-key
S3_SECRET_ACCESS_KEY=your-secret-key
```

### Step 2: Deploy Backend

#### Option A: Render.com
1. Push code to GitHub
2. Create new Web Service on Render
3. Connect your GitHub repository
4. Add environment variables
5. Deploy

#### Option B: Railway
1. Install Railway CLI
2. Run `railway login`
3. Run `railway init`
4. Add environment variables in Railway dashboard
5. Deploy

#### Option C: VPS (DigitalOcean, Linode)
1. SSH into your server
2. Install Node.js and MongoDB
3. Clone your repository
4. Install dependencies: `npm install --production`
5. Use PM2 to run: `pm2 start server/src/server.js`
6. Configure Nginx as reverse proxy

### Step 3: Deploy Frontend

Build the frontend with full-stack mode enabled:

```bash
npm run build
```

Deploy the `dist/` directory to your frontend hosting (Hostinger, Netlify, Vercel, etc.).

### Step 4: Configure CORS

Ensure your backend `CORS_ORIGINS` includes your frontend domain.

### Step 5: Create Admin Account

```bash
npm run admin:create
```

Follow the prompts to create the first admin user.

## Troubleshooting

### Static Mode Issues

**Problem**: 404 errors on nested routes (e.g., `/countries/canada`)
**Solution**: Ensure `.htaccess` is uploaded to the server and Apache mod_rewrite is enabled.

**Problem**: WhatsApp/Email buttons disabled
**Solution**: Configure `channels.whatsapp` and `channels.email` in `server/fixtures/catalog.json`

**Problem**: Images not loading
**Solution**: Verify image paths in `catalog.json` are correct and images exist in `public/images/`

### Full-Stack Mode Issues

**Problem**: API calls failing with CORS errors
**Solution**: Check `CORS_ORIGINS` environment variable includes your frontend domain

**Problem**: MongoDB connection refused
**Solution**: Verify MongoDB URI is correct and IP whitelist includes your server IP

**Problem**: Session not persisting
**Solution**: Check `COOKIE_SAME_SITE` setting - use `lax` for same-domain, `none` for cross-domain (requires HTTPS)

## Switching Between Modes

### Static → Full-Stack
1. Update `.env` to set `VITE_STATIC_MODE=false`
2. Set all authentication/tracking flags to `true`
3. Rebuild: `npm run build`
4. Deploy backend
5. Upload new frontend build
6. Configure contact channels via backend admin panel instead of catalog.json

### Full-Stack → Static
1. Update `.env` to set `VITE_STATIC_MODE=true`
2. Set all authentication/tracking flags to `false`
3. Rebuild: `npm run build`
4. Upload new frontend build
5. (Optional) Stop backend server to save costs

## Performance Optimization

### Static Mode
- Images are already optimized in the build
- CSS and JS are minified
- Static assets have 1-year cache headers
- Gzip compression enabled via .htaccess

### Full-Stack Mode
- Enable Redis for session caching
- Use CDN for static assets
- Implement database indexing
- Enable response compression in Express

## Security Checklist

- [ ] HTTPS enabled on all domains
- [ ] Environment variables never committed to git
- [ ] JWT_SECRET is strong and unique
- [ ] MongoDB IP whitelist configured
- [ ] CORS properly configured
- [ ] Rate limiting enabled (Express)
- [ ] Helmet.js security headers configured
- [ ] Input validation on all API endpoints
- [ ] File upload restrictions in place
- [ ] Regular dependency updates

## Monitoring

### Static Mode
- Use Hostinger analytics or Google Analytics
- Monitor uptime with UptimeRobot or similar

### Full-Stack Mode
- Use application monitoring (Sentry, LogRocket)
- Monitor server health (PM2 monitoring)
- Database performance monitoring (MongoDB Atlas)
- API error tracking

## Backup Strategy

### Static Mode
- Keep `dist/` directory in version control
- Backup `server/fixtures/catalog.json` regularly

### Full-Stack Mode
- Daily MongoDB backups (Atlas automated backups)
- Code repository backups (GitHub)
- Document storage backups (S3 versioning)
- Regular database exports

## Support

For issues or questions:
1. Check this documentation
2. Review `STATIC_MODE_SETUP.md`
3. Check GitHub issues
4. Contact development team
