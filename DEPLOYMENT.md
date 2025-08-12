# Chaos Management Planner - Production Deployment Guide

## Quick Start Options

### Option 1: Deploy to Vercel (Recommended - Easiest)

1. **One-Click Deploy**
   - Click the "Deploy" button in v0
   - Or visit [vercel.com](https://vercel.com) and import from GitHub

2. **Environment Variables**
   \`\`\`
   NEXT_PUBLIC_SALT=your-random-salt-string-here
   \`\`\`

3. **Custom Domain (Optional)**
   - Go to Vercel dashboard → Project → Settings → Domains
   - Add your custom domain

### Option 2: Deploy to Netlify

1. **Build Settings**
   \`\`\`
   Build command: npm run build
   Publish directory: .next
   \`\`\`

2. **Environment Variables**
   \`\`\`
   NEXT_PUBLIC_SALT=your-random-salt-string-here
   NODE_VERSION=18
   \`\`\`

3. **Deploy**
   - Connect your GitHub repository
   - Netlify will auto-deploy on commits

## Self-Hosted Production Setup

### Prerequisites
- Ubuntu 20.04+ or similar Linux server
- Node.js 18+ 
- Nginx
- PM2 (process manager)
- Domain name with DNS pointing to your server

### Step 1: Server Setup

\`\`\`bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 globally
sudo npm install -g pm2

# Install Nginx
sudo apt install nginx -y

# Create application directory
sudo mkdir -p /var/www/chaos-planner
sudo chown $USER:$USER /var/www/chaos-planner
\`\`\`

### Step 2: Deploy Application

\`\`\`bash
# Clone or upload your application
cd /var/www/chaos-planner

# Install dependencies
npm install

# Create environment file
cat > .env.local << EOF
NEXT_PUBLIC_SALT=your-super-secure-random-salt-here-min-32-chars
NODE_ENV=production
EOF

# Build application
npm run build

# Test locally
npm start
\`\`\`

### Step 3: PM2 Configuration

\`\`\`bash
# Create PM2 ecosystem file
cat > ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: 'chaos-planner',
    script: 'npm',
    args: 'start',
    cwd: '/var/www/chaos-planner',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: '/var/log/chaos-planner/error.log',
    out_file: '/var/log/chaos-planner/out.log',
    log_file: '/var/log/chaos-planner/combined.log',
    time: true
  }]
}
EOF

# Create log directory
sudo mkdir -p /var/log/chaos-planner
sudo chown $USER:$USER /var/log/chaos-planner

# Start with PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
\`\`\`

### Step 4: Nginx Configuration

\`\`\`bash
# Create Nginx configuration
sudo tee /etc/nginx/sites-available/chaos-planner << EOF
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied expired no-cache no-store private must-revalidate auth;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/javascript;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }

    # Static files caching
    location /_next/static {
        proxy_pass http://localhost:3000;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }
}
EOF

# Enable site
sudo ln -s /etc/nginx/sites-available/chaos-planner /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
\`\`\`

### Step 5: SSL Certificate (Let's Encrypt)

\`\`\`bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Get SSL certificate
sudo certbot --nginx -d your-domain.com -d www.your-domain.com

# Auto-renewal (already set up by certbot)
sudo systemctl status certbot.timer
\`\`\`

## Production Configuration Files

### next.config.mjs
\`\`\`javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    optimizeCss: true,
  },
  compress: true,
  poweredByHeader: false,
  generateEtags: false,
  httpAgentOptions: {
    keepAlive: true,
  },
  images: {
    formats: ['image/webp', 'image/avif'],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin'
          }
        ],
      },
    ]
  },
}

export default nextConfig
\`\`\`

### package.json Scripts
\`\`\`json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start -p 3000",
    "lint": "next lint",
    "export": "next export"
  }
}
\`\`\`

## Docker Deployment (Alternative)

### Dockerfile
\`\`\`dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --only=production

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED 1

RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

# Automatically leverage output traces to reduce image size
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000

CMD ["node", "server.js"]
\`\`\`

### Docker Compose
\`\`\`yaml
version: '3.8'
services:
  chaos-planner:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_SALT=your-secure-salt-here
      - NODE_ENV=production
    restart: unless-stopped
    volumes:
      - ./logs:/app/logs
\`\`\`

## Environment Variables

### Required Variables
\`\`\`bash
# Security salt for password hashing (minimum 32 characters)
NEXT_PUBLIC_SALT=your-super-secure-random-salt-string-here-minimum-32-characters

# Optional: Node environment
NODE_ENV=production

# Optional: Custom port
PORT=3000
\`\`\`

### Generate Secure Salt
\`\`\`bash
# Generate a secure random salt
openssl rand -base64 32
# Or use Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
\`\`\`

## Database Setup (Optional Enhancement)

### Using Supabase
1. Create account at [supabase.com](https://supabase.com)
2. Create new project
3. Add environment variables:
   \`\`\`
   NEXT_PUBLIC_SUPABASE_URL=your-project-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   \`\`\`

### Database Schema
\`\`\`sql
-- Users table
CREATE TABLE users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Projects table
CREATE TABLE projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  color VARCHAR(50) DEFAULT 'blue',
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tasks table
CREATE TABLE tasks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(50) DEFAULT 'todo',
  priority VARCHAR(50) DEFAULT 'medium',
  eisenhower_quadrant VARCHAR(100) DEFAULT 'not-urgent-not-important',
  due_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
\`\`\`

## Monitoring and Maintenance

### Health Check
Create `app/api/health/route.ts`:
\`\`\`typescript
export async function GET() {
  return Response.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  })
}
\`\`\`

### Backup Script
\`\`\`bash
#!/bin/bash
# Create backup script
BACKUP_DIR="/var/backups/chaos-planner"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR
tar -czf $BACKUP_DIR/app_$DATE.tar.gz -C /var/www chaos-planner

# Keep only last 30 days
find $BACKUP_DIR -name "*.tar.gz" -mtime +30 -delete
\`\`\`

## Troubleshooting

### Common Issues
1. **Build Errors**: Clear cache with `rm -rf .next node_modules && npm install`
2. **Permission Issues**: `sudo chown -R www-data:www-data /var/www/chaos-planner`
3. **Port Conflicts**: Change PORT in environment variables
4. **Memory Issues**: Increase Node.js memory with `NODE_OPTIONS="--max-old-space-size=4096"`

### Logs
\`\`\`bash
# PM2 logs
pm2 logs chaos-planner

# Nginx logs
sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log

# Application logs
tail -f /var/log/chaos-planner/combined.log
\`\`\`

## Security Checklist

- [ ] Environment variables configured
- [ ] HTTPS enabled with SSL certificate
- [ ] Security headers configured
- [ ] Rate limiting enabled
- [ ] Regular backups scheduled
- [ ] Monitoring set up
- [ ] Error logging configured
- [ ] Firewall configured (ports 80, 443, 22 only)

Your chaos management planner is now production-ready!
