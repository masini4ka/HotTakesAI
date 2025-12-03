# HotTakes AI - Product Idea Generator SaaS

A minimum viable SaaS that helps startup founders discover product ideas by monitoring Reddit discussions for problems and generating validated product concepts.

## Features

- **Source Collection**: Automatically monitors popular subreddits for problem discussions
- **Signal Extraction**: Identifies problem statements, pain triggers, and engagement metrics from posts/comments
- **Idea Generation**: Uses LLM (OpenAI) to generate product ideas with titles, elevator pitches, and target audiences
- **Prospect Scoring**: Scores ideas on pain, willingness to pay, competition, and TAM (Total Addressable Market)
- **Results Feed**: Beautiful feed UI displaying all generated product ideas
- **Email Notifications**: Optional email notifications with filters (requires Supabase setup)

## Tech Stack

- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Supabase** - Database and authentication (optional in MVP)
- **OpenAI API** - LLM for idea generation
- **Reddit API** - Monitoring subreddits
- **Resend** - Email notifications

## Getting Started

### Prerequisites

- Node.js 20+ 
- npm or yarn
- Reddit API credentials
- OpenAI API key (optional - falls back to mock data)
- Supabase account (optional for MVP)

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd hottakesai
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.local.example .env.local
```

Edit `.env.local` with your credentials:

```env
# Reddit API (required)
REDDIT_CLIENT_ID=your_reddit_client_id
REDDIT_CLIENT_SECRET=your_reddit_client_secret
REDDIT_USER_AGENT=HotTakesAI/1.0

# OpenAI API (optional - for idea generation)
OPENAI_API_KEY=your_openai_api_key

# Supabase (optional for MVP)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Email (optional)
RESEND_API_KEY=your_resend_api_key
EMAIL_FROM=noreply@yourdomain.com

# Cron secret (for scheduled jobs)
CRON_SECRET=your_random_secret
```

4. Set up Reddit API:
   - Go to https://www.reddit.com/prefs/apps
   - Create a new app (script type)
   - Use the client ID and secret in your `.env.local`

5. (Optional) Set up Supabase:
   - Create a Supabase project
   - Run the SQL schema from `src/lib/supabase.ts` in the SQL editor
   - Add your Supabase URL and anon key to `.env.local`

6. Run the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Usage

### Manual Processing

To manually trigger subreddit processing and idea generation:

```bash
curl -X POST http://localhost:3000/api/process-subreddits
```

### Scheduled Processing

Set up a cron job to call the processing endpoint periodically:

```bash
# Example: Run every 6 hours
curl -X POST http://your-domain.com/api/cron/process \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

Or use a service like:
- **Vercel Cron** (if deploying to Vercel)
- **cron-job.org**
- **GitHub Actions**

### Email Notifications

To send email notifications to subscribed users:

```bash
curl -X POST http://localhost:3000/api/notifications/send
```

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── cron/
│   │   │   └── process/route.ts    # Scheduled job endpoint
│   │   ├── ideas/route.ts          # Get product ideas
│   │   ├── notifications/
│   │   │   └── send/route.ts      # Send email notifications
│   │   └── process-subreddits/route.ts  # Manual processing
│   ├── layout.tsx                   # Root layout
│   ├── page.tsx                     # Home page
│   └── globals.css                  # Global styles
├── components/
│   ├── Header.tsx                   # App header
│   ├── IdeaCard.tsx                 # Product idea card
│   ├── IdeaFeed.tsx                 # Ideas feed component
│   └── ScoreBadge.tsx               # Score display badge
└── lib/
    ├── email.ts                     # Email service
    ├── llm.ts                       # LLM idea generation
    ├── reddit.ts                    # Reddit API client
    ├── signal-extractor.ts          # Problem detection
    ├── supabase.ts                  # Supabase client
    └── types.ts                     # TypeScript types
```

## MVP Features

The MVP includes:
- ✅ Reddit subreddit monitoring
- ✅ Problem signal extraction
- ✅ LLM-based idea generation
- ✅ Prospect scoring system
- ✅ Feed UI for browsing ideas
- ⚠️ Email notifications (requires Supabase + Resend setup)
- ⚠️ Database persistence (optional - works without Supabase)

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

### Setting up Cron Jobs on Vercel

Add `vercel.json`:

```json
{
  "crons": [{
    "path": "/api/cron/process",
    "schedule": "0 */6 * * *"
  }]
}
```

## License

BSD-3-Clause
