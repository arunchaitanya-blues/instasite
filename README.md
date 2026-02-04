
# 🚀 InstantSite AI Builder - Platform Deployment Guide

This repository contains the full source code for the InstantSite AI platform. To host your own version of this builder on Vercel, follow these steps.

## 1. Prerequisites
- A **GitHub** account.
- A **Vercel** account (connected to your GitHub).
- A **Google Gemini API Key** ([Get it here](https://aistudio.google.com/app/apikey)).
- A **Supabase** Project ([Create one here](https://supabase.com/)).
- A **Mailtrap** Account (for SMTP Emails).

## 2. Deployment Steps

### Step A: Push to GitHub
1. Create a new repository on GitHub named `instantsite-builder`.
2. Upload all files to that repository.

### Step B: Connect to Vercel
1. Go to [Vercel Dashboard](https://vercel.com/dashboard).
2. Click **"Add New..."** > **"Project"**.
3. Import your `instantsite-builder` repository.

### Step C: Configure Environment Variables
In Vercel project settings, add:

| Variable | Value |
| :--- | :--- |
| `API_KEY` | *Your Google Gemini API Key* |
| `SUPABASE_URL` | *Your Supabase Project URL* |
| `SUPABASE_ANON_KEY` | *Your Supabase Anon Key* |
| `MAILTRAP_TOKEN` | *Your Mailtrap API Token* |

### Step D: Initialize Database
1. Go to your **Supabase Dashboard**.
2. Open the **SQL Editor**.
3. Create a new query, paste the contents of `setup.sql`, and click **Run**.

### Step E: Configure Auth (IMPORTANT)
To allow users to log in:
1. Go to **Authentication > Providers** in Supabase.
2. Ensure **Email** is enabled.
3. Go to **Authentication > URL Configuration**.
4. Set **Site URL** to your Vercel URL (e.g., `https://instantsite.vercel.app`).
5. Add `http://localhost:3000` to **Redirect URLs** for local testing.

## 3. Local Development
1. Create a `.env` file in the root.
2. Add the variables from Step C.
3. **Install Dependencies Automatically**:
   ```bash
   npm install
   ```
   This command reads `package.json` and installs all required libraries, including `nodemailer` for email functionality.
4. Start your dev server:
   ```bash
   npm run dev
   ```

---
*Built with InstantSite AI Infrastructure*
