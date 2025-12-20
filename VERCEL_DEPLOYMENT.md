# Vercel Deployment Guide

This guide will help you deploy the Leave & Productivity Analyzer to Vercel with PostgreSQL.

## Prerequisites

- GitHub repository with your code
- Vercel account (free tier works)

## Step-by-Step Deployment

### Step 1: Set Up PostgreSQL Database

#### Option A: Vercel Postgres (Recommended - Easiest)

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Select your project (or create a new one)
3. Go to **Storage** tab
4. Click **Create Database** → Select **Postgres**
5. Choose a name for your database
6. Click **Create**
7. Vercel will automatically add the `DATABASE_URL` environment variable to your project

#### Option B: Neon (Free Tier Available)

1. Sign up at [neon.tech](https://neon.tech)
2. Click **Create a project**
3. Choose a name and region
4. After creation, go to **Connection Details**
5. Copy the connection string (it looks like: `postgresql://user:password@host/database`)
6. Add it to Vercel as `DATABASE_URL` environment variable

#### Option C: Supabase (Free Tier Available)

1. Sign up at [supabase.com](https://supabase.com)
2. Create a new project
3. Go to **Settings** → **Database**
4. Find **Connection string** → **URI**
5. Copy the connection string
6. Add it to Vercel as `DATABASE_URL` environment variable

### Step 2: Configure Vercel Environment Variables

1. In your Vercel project, go to **Settings** → **Environment Variables**
2. Add a new variable:
   - **Name:** `DATABASE_URL`
   - **Value:** Your PostgreSQL connection string
   - **Environment:** Select all (Production, Preview, Development)
3. Click **Save**

### Step 3: Connect GitHub Repository

1. In Vercel, go to **Settings** → **Git**
2. Connect your GitHub repository if not already connected
3. Select the branch (usually `main`)

### Step 4: Deploy

1. Push your latest code to GitHub:
   ```bash
   git add .
   git commit -m "Configure PostgreSQL for Vercel deployment"
   git push
   ```

2. Vercel will automatically detect the push and start building

3. The build process will:
   - Install dependencies
   - Run `postinstall` (generates Prisma Client)
   - Run `build` script (runs migrations and builds Next.js)

### Step 5: Verify Deployment

1. After deployment completes, check the build logs for any errors
2. Visit your deployed URL
3. Try uploading a test Excel file
4. Verify data is being saved correctly

## Troubleshooting

### Error: "Prisma Client not generated"

**Solution:** The `postinstall` script should handle this. If it doesn't:
- Check that `package.json` has `"postinstall": "prisma generate"`
- Check Vercel build logs to see if `postinstall` ran

### Error: "Database connection failed"

**Solution:**
- Verify `DATABASE_URL` is set correctly in Vercel environment variables
- Check that your database allows connections from Vercel's IP addresses
- For Neon/Supabase, make sure connection pooling is enabled if needed

### Error: "Migration failed"

**Solution:**
- The build script includes `prisma migrate deploy`
- If migrations fail, you may need to create an initial migration:
  ```bash
  npx prisma migrate dev --name init
  ```
- Then commit and push the migration files

### Database is Empty After Deployment

**Solution:**
- This is normal - the database starts empty
- Upload an Excel file through the web interface to populate data
- Or run migrations manually if you have seed data

## Local Development with PostgreSQL

If you want to use PostgreSQL locally:

1. Create a `.env` file:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/leave_analyzer"
   ```

2. Update `prisma/schema.prisma` to use PostgreSQL (already done)

3. Run:
   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```

## Switching Back to SQLite for Local Development

If you want to use SQLite locally but PostgreSQL on Vercel:

1. Create a `.env.local` file:
   ```env
   DATABASE_URL="file:./dev.db"
   ```

2. Temporarily update `prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "sqlite"
     url      = env("DATABASE_URL")
   }
   ```

3. Run migrations:
   ```bash
   npx prisma migrate dev
   ```

**Note:** Remember to switch back to PostgreSQL before deploying to Vercel!

## Important Notes

- **Never commit `.env` files** - they're in `.gitignore`
- **Always use environment variables** for database URLs
- **The build script automatically runs migrations** - no manual step needed
- **Vercel Postgres is the easiest option** - it's integrated directly into Vercel

## Support

If you encounter issues:
1. Check Vercel build logs
2. Check Vercel function logs
3. Verify environment variables are set correctly
4. Ensure your database is accessible from Vercel's servers

