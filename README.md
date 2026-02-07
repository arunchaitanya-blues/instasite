
# 🚀 InstantSite AI Builder - Platform Deployment Guide

This repository contains the full source code for the InstantSite AI platform. To host your own version of this builder on Vercel, follow these steps.

## 1. Prerequisites
- A **GitHub** account.
- A **Vercel** account (connected to your GitHub).
- A **Google Gemini API Key** ([Get it here](https://aistudio.google.com/app/apikey)).
- Your **Supabase** project details (Already provided in the app).

## 2. Deployment Steps

### Step A: Push to GitHub
1. Create a new repository on GitHub named `instantsite-builder`.
2. Upload all the files from this directory to that repository.

### Step B: Connect to Vercel
1. Go to [Vercel Dashboard](https://vercel.com/dashboard).
2. Click **"Add New..."** > **"Project"**.
3. Import your `instantsite-builder` repository.

### Step C: Configure Environment Variables
In the Vercel project settings, add the following **Environment Variables**:

| Variable | Value |
| :--- | :--- |
| `API_KEY` | *Your Google Gemini API Key* |
| `SUPABASE_URL` | `https://pbcycjrriubmuownxujy.supabase.co` |
| `SUPABASE_ANON_KEY` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |

### Step D: Initialize Database
Once the site is live on Vercel, visit your new URL, go to the **Site Console > Platform Setup**, and copy the **SQL Code**. Paste it into the [Supabase SQL Editor](https://supabase.com/dashboard/project/pbcycjrriubmuownxujy/sql/new) and click **Run**.

## 3. Local Development
If you want to run this locally:
1. Create a `.env` file in the root.
2. Add the variables from Step C.
3. Serve the directory using any local web server (e.g., `npx serve .`).

---
*Built with InstantSite AI Infrastructure*
