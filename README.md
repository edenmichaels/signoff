# SignOff

Proofing, customer approval and material ordering for sign shops.

Built with Next.js, TypeScript, Tailwind CSS and Supabase. See [PROGRESS.md](PROGRESS.md) for what's done and what's next.

## Setting up on Windows

You need **Node.js 22 or newer** (LTS), **Git**, a **GitHub** account, a **Supabase** project and a **Vercel** account.
Run the commands below in **PowerShell** (Start menu → type "PowerShell").

### 1. Download the code

```powershell
cd $HOME\Documents
git clone https://github.com/edenmichaels/signoff.git
cd signoff
npm install
```

### 2. Add your Supabase settings

```powershell
copy .env.example .env.local
notepad .env.local
```

In the Supabase dashboard for your `signoff` project:

- **Project Settings → Data API**: copy the **Project URL** into `NEXT_PUBLIC_SUPABASE_URL`.
- **Project Settings → API Keys**: copy the **Publishable key** (starts `sb_publishable_`) into `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- On the same page, under **Secret keys**, copy a secret key (starts `sb_secret_`) into `SUPABASE_SECRET_KEY`. Keep it private: it can read every shop's data. The customer approval page needs it.

Save and close Notepad. `.env.local` is never uploaded to GitHub.

### 3. Tell Supabase where the login links should go

In Supabase: **Authentication → URL Configuration**

- **Site URL**: `http://localhost:3000` (change this to your Vercel address once it's live)
- **Redirect URLs**: add `http://localhost:3000/**` and, later, `https://YOUR-APP.vercel.app/**`

### 4. Set up the database

```powershell
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npm run db:push   # adds new tables to your real Supabase database
```

`YOUR_PROJECT_REF` is the code in your Supabase URL: `https://THIS-PART.supabase.co`. When asked, enter the database password you saved when creating the project.

### 5. Run it

```powershell
npm run dev
```

Open <http://localhost:3000>, enter your email, and click the link in the email. You should see "You're signed in".
Press `Ctrl + C` in PowerShell to stop the app.

> Supabase's built-in email only sends a few login emails per hour. That's fine for testing. We'll send emails through Resend in a later phase.

## Running the tests

```powershell
npm test                        # quick logic tests (Vitest)
npx playwright install chromium # once, downloads a test browser
npm run test:e2e                # clicks through the app in a real browser (Playwright)
```

The same tests run automatically on GitHub every time code is pushed (see the **Actions** tab).

### Database tests (optional on your PC)

These check the security rules (other shops can't see your jobs, roles, job numbers) against a
throwaway copy of the database. They need **Docker Desktop** installed and running. GitHub runs them
for you on every push, so you only need this if you want to run them yourself.

```powershell
npx supabase start   # first time downloads a few GB
npm run test:db      # database rules
npm run test:e2e:db  # full jobs flow in a browser
npx supabase stop
```

## Putting it online (Vercel)

1. Go to <https://vercel.com/new> and import the `signoff` repository.
2. Under **Environment Variables**, add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` with the same values as `.env.local`. For emails, also add `RESEND_API_KEY`, `EMAIL_FROM` and `CRON_SECRET` (see `.env.example`).
3. Click **Deploy**. When it's done, copy your `https://….vercel.app` address.
4. In Supabase **Authentication → URL Configuration**, set **Site URL** to that address and add `https://….vercel.app/**` to **Redirect URLs**.

From then on, every push to `main` redeploys automatically.

## Where things live

| Folder | What's in it |
| --- | --- |
| `app/` | Pages and screens |
| `lib/calc/` | Pricing and material maths: plain TypeScript, no database or UI code |
| `lib/auth/`, `lib/supabase/` | Login and database connection |
| `supabase/migrations/` | Database changes, applied in order |
| `tests/unit/` | Vitest tests |
| `tests/e2e/` | Playwright tests |
