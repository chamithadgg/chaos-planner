# Complete Supabase + Netlify Deployment Guide

## Step 1: Set Up Supabase Database

1. **Create Supabase Account**
   - Go to [supabase.com](https://supabase.com) and create a free account
   - Create a new project (choose a region close to your users)
   - Wait for the project to be ready (2-3 minutes)

2. **Set Up Database Schema**
   - Go to SQL Editor in your Supabase dashboard
   - Copy and paste the contents of `scripts/supabase-setup.sql`
   - Click "Run" to execute the SQL commands
   - This creates all necessary tables with proper security policies

3. **Get Your Credentials**
   - Go to Settings → API
   - Copy your **Project URL** and **anon/public key**
   - Go to Settings → Database and copy your **Service Role Key** (for server operations)
   - Keep these safe - you'll need them for deployment

## Step 2: Configure Authentication

1. **Enable Email Authentication**
   - Go to Authentication → Settings
   - Enable "Email" provider
   - Set up email templates:
     - Confirm signup: "Welcome to Chaos Planner!"
     - Magic link: "Sign in to Chaos Planner"
     - Change email: "Confirm your new email"

2. **Configure Site URL**
   - In Authentication → Settings → Site URL
   - Add your Netlify domain: `https://your-site.netlify.app`
   - Add redirect URLs: `https://your-site.netlify.app/**`

## Step 3: Deploy to Netlify

1. **Push Code to GitHub**
   \`\`\`bash
   git add .
   git commit -m "Add Supabase integration"
   git push origin main
   \`\`\`

2. **Connect to Netlify**
   - Go to [netlify.com](https://netlify.com)
   - Click "New site from Git"
   - Connect your GitHub repository

3. **Configure Build Settings**
   - Build command: `npm run build`
   - Publish directory: `out`
   - Node version: 18

4. **Add Environment Variables**
   In Netlify Dashboard → Site Settings → Environment Variables:
   \`\`\`
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
   NODE_VERSION=18
   \`\`\`

5. **Deploy**
   - Click "Deploy site"
   - Wait 3-5 minutes for build to complete
   - Your app will be live at `https://amazing-app-123456.netlify.app`

## Step 4: Test Your Deployment

1. **Create Account**
   - Visit your deployed site
   - Click "Sign Up" and create an account
   - Check your email for confirmation link

2. **Test Core Features**
   - Create projects and tasks
   - Test Pomodoro timer
   - Try offline mode (disconnect internet)
   - Reconnect and verify data syncs

3. **Multi-Device Test**
   - Login on another device
   - Verify your data appears
   - Make changes and see real-time sync

## Features with Supabase Integration

✅ **Secure Authentication** - Email/password with proper security
✅ **Multi-Device Sync** - Your data syncs across all devices instantly
✅ **Offline Support** - Works offline, syncs when back online
✅ **Real-Time Updates** - Changes appear instantly across devices
✅ **Data Backup** - Your data is safely stored in the cloud
✅ **Audit Logging** - Track all changes for compliance
✅ **Multi-Tenant Support** - Ready for team/organization features
✅ **Scalable** - Handles growing data and users automatically

## Free Tier Limits

**Supabase Free Tier:**
- 50,000 monthly active users
- 500MB database storage
- 1GB file storage
- 2GB bandwidth

**Netlify Free Tier:**
- 100GB bandwidth per month
- 300 build minutes per month
- Deploy from Git automatically

## Troubleshooting

**Build Fails?**
- Check environment variables are set correctly
- Verify Node version is 18
- Check build logs for specific errors

**Authentication Not Working?**
- Verify Site URL is set in Supabase
- Check redirect URLs include your domain
- Ensure environment variables are correct

**Data Not Syncing?**
- Check browser console for errors
- Verify internet connection
- Check Supabase project status

**Database Errors?**
- Verify SQL script ran successfully
- Check Row Level Security policies
- Ensure user has proper permissions

## Advanced Configuration

**Custom Domain:**
1. In Netlify: Domain Settings → Add custom domain
2. Configure DNS with your domain provider
3. Update Supabase Site URL to your custom domain

**Email Templates:**
1. Go to Supabase → Authentication → Email Templates
2. Customize signup, login, and reset password emails
3. Add your branding and styling

**Database Backups:**
- Supabase automatically backs up your database
- You can also export data manually from the dashboard
- Set up automated backups for enterprise use

Your chaos management planner is now deployed with enterprise-grade database capabilities!

## Next Steps

- Set up custom domain
- Configure email templates
- Add team members
- Monitor usage in dashboards
- Scale up when needed

🎉 **Your app is live and ready for users!**
