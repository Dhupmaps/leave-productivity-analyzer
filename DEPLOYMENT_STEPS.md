# Complete Step-by-Step Vercel Deployment Guide

## Step 1: Create a PostgreSQL Database

### Option A: Vercel Postgres (Easiest - Recommended)

1. **Go to Vercel Dashboard**
   - Visit [vercel.com](https://vercel.com)
   - Log in to your account
   - You should see your dashboard

2. **Create a Postgres Database**
   - In the top navigation, click on **"Storage"** tab
   - Click the **"Create Database"** button
   - Select **"Postgres"** from the options
   - Give it a name (e.g., "leave-analyzer-db")
   - Choose a region (closest to you)
   - Click **"Create"**

3. **Get the Connection String**
   - After creation, you'll see your database details
   - Look for **"Connection String"** or **"Connection URL"**
   - It should look like: `postgres://default:xxxxx@xxxxx.vercel-storage.com:5432/verceldb`
   - **Copy this entire string** - you'll need it in Step 2

### Option B: Neon (Free Alternative)

1. **Sign Up**
   - Go to [neon.tech](https://neon.tech)
   - Click **"Sign Up"** (you can use GitHub)
   - Complete the signup process

2. **Create a Project**
   - Click **"Create a project"**
   - Choose a name (e.g., "leave-analyzer")
   - Select a region
   - Click **"Create project"**

3. **Get the Connection String**
   - After project creation, you'll see a connection string
   - It looks like: `postgresql://user:password@ep-xxxxx.us-east-1.aws.neon.tech/neondb?sslmode=require`
   - Click **"Copy"** to copy the full connection string

### Option C: Supabase (Free Alternative)

1. **Sign Up**
   - Go to [supabase.com](https://supabase.com)
   - Click **"Start your project"**
   - Sign up with GitHub or email

2. **Create a Project**
   - Click **"New Project"**
   - Fill in organization name, project name, database password
   - Choose a region
   - Click **"Create new project"** (takes 1-2 minutes)

3. **Get the Connection String**
   - Go to **Settings** → **Database**
   - Scroll to **"Connection string"** section
   - Select **"URI"** tab
   - Copy the connection string (starts with `postgresql://`)

---

## Step 2: Add Environment Variable to Vercel

1. **Go to Your Vercel Project**
   - In Vercel dashboard, find your project **"leave-productivity-analyzer"**
   - Click on it to open the project

2. **Navigate to Settings**
   - Click on the **"Settings"** tab (top navigation)
   - In the left sidebar, click **"Environment Variables"**

3. **Add DATABASE_URL**
   - Click **"Add New"** button
   - In the **"Key"** field, type: `DATABASE_URL`
   - In the **"Value"** field, paste your **complete PostgreSQL connection string** from Step 1
   - Under **"Environment"**, check all three boxes:
     - ✅ Production
     - ✅ Preview  
     - ✅ Development
   - Click **"Save"**

4. **Verify**
   - You should see `DATABASE_URL` listed in the environment variables
   - Make sure the value shows (you can click the eye icon to reveal it)

---

## Step 3: Create Initial Database Migration (First Time Only)

Before deploying, you need to create the database schema. You can do this in two ways:

### Method A: Using Vercel CLI (Recommended)

1. **Install Vercel CLI** (if not already installed)
   ```bash
   npm install -g vercel
   ```

2. **Login to Vercel**
   ```bash
   vercel login
   ```

3. **Link Your Project**
   ```bash
   cd C:\Users\Dhup\leave-analyzer
   vercel link
   ```
   - Select your project when prompted

4. **Pull Environment Variables**
   ```bash
   vercel env pull .env.local
   ```
   - This creates a `.env.local` file with your `DATABASE_URL`

5. **Create Migration**
   ```bash
   npx prisma migrate dev --name init
   ```
   - This creates the migration files in `prisma/migrations/`

6. **Commit and Push**
   ```bash
   git add prisma/migrations
   git commit -m "Add initial database migration"
   git push
   ```

### Method B: Using Prisma Studio (Alternative)

1. **Set up local .env file**
   - Create a `.env` file in your project root
   - Add: `DATABASE_URL="your-postgres-connection-string-here"`
   - (Use the same connection string from Step 1)

2. **Create Migration**
   ```bash
   cd C:\Users\Dhup\leave-analyzer
   npx prisma migrate dev --name init
   ```

3. **Commit and Push**
   ```bash
   git add prisma/migrations
   git commit -m "Add initial database migration"
   git push
   ```

---

## Step 4: Deploy to Vercel

### If You're Creating a New Project:

1. **Go to Vercel Dashboard**
   - Click **"Add New"** → **"Project"**

2. **Import Repository**
   - Select **"Import Git Repository"**
   - Choose **"Dhupmaps/leave-productivity-analyzer"**
   - Click **"Import"**

3. **Configure Project**
   - **Framework Preset:** Should auto-detect "Next.js" ✅
   - **Root Directory:** Leave as `./`
   - **Build Command:** Leave default (or `npm run build`)
   - **Output Directory:** Leave default
   - **Install Command:** Leave default

4. **Environment Variables**
   - You should see `DATABASE_URL` already added (from Step 2)
   - If not, add it here with your connection string
   - Make sure all environments are checked

5. **Deploy**
   - Click the blue **"Deploy"** button
   - Wait for the build to complete (2-5 minutes)

### If Project Already Exists:

1. **Go to Your Project**
   - Find "leave-productivity-analyzer" in your dashboard
   - Click on it

2. **Redeploy**
   - Go to **"Deployments"** tab
   - Click the **"..."** menu on the latest deployment
   - Click **"Redeploy"**
   - Or simply push new code to trigger auto-deployment

---

## Step 5: Run Database Migrations (After First Deployment)

After the first deployment, you need to run migrations to create the database tables:

1. **Use Vercel CLI**
   ```bash
   vercel env pull .env.local
   npx prisma migrate deploy
   ```

2. **Or Add to Build Script** (Temporary - for first deployment only)
   - Edit `package.json`
   - Change build script to:
     ```json
     "build": "prisma generate && prisma migrate deploy && next build --webpack"
     ```
   - Commit and push
   - After first successful deployment, change it back to:
     ```json
     "build": "prisma generate && next build --webpack"
     ```

---

## Step 6: Verify Deployment

1. **Check Build Logs**
   - In Vercel, go to your deployment
   - Click on it to see build logs
   - Look for any errors (should see "✓ Compiled successfully")

2. **Visit Your Site**
   - Click on the deployment URL (e.g., `leave-productivity-analyzer.vercel.app`)
   - The site should load

3. **Test the Application**
   - Try uploading an Excel file
   - Check if data is saved (should work now!)

---

## Troubleshooting

### Error: "Prisma Client not generated"
- **Fix:** The `postinstall` script should handle this automatically
- Check that `package.json` has: `"postinstall": "prisma generate"`

### Error: "Database connection failed"
- **Fix:** 
  - Verify `DATABASE_URL` is correct in Vercel environment variables
  - Make sure you copied the **entire** connection string
  - Check that your database allows external connections

### Error: "Migration failed"
- **Fix:**
  - Make sure you created migrations in Step 3
  - Run `npx prisma migrate deploy` manually after deployment

### Database is Empty
- **This is normal!** The database starts empty
- Upload an Excel file through the web interface to add data

---

## Quick Checklist

Before deploying, make sure:
- [ ] PostgreSQL database is created
- [ ] Connection string is copied
- [ ] `DATABASE_URL` is added to Vercel environment variables
- [ ] Initial migration is created and pushed to GitHub
- [ ] `prisma/schema.prisma` uses PostgreSQL (not SQLite)
- [ ] `package.json` has `postinstall` script

---

## Summary

**The Complete Flow:**
1. Create PostgreSQL database → Get connection string
2. Add `DATABASE_URL` to Vercel environment variables
3. Create initial migration locally → Push to GitHub
4. Deploy on Vercel (or redeploy existing project)
5. Run migrations (first time only)
6. Test your application!

**That's it!** Your app should now be live on Vercel with PostgreSQL! 🎉

