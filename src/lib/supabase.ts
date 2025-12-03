import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
// Service role key for server-side operations (bypasses RLS)
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

// Use service role key if available (for server-side inserts), otherwise use anon key
const supabaseKey = supabaseServiceKey || supabaseAnonKey;

/**
 * @deprecated Use createClient from '@/lib/supabase/server' for server components
 * or createClient from '@/lib/supabase/client' for client components
 * This is kept for backward compatibility with API routes that need service role access
 */
export const supabase = supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;

// Database schema (to be created in Supabase)
/*
CREATE TABLE product_ideas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  elevator_pitch TEXT NOT NULL,
  target_audience TEXT NOT NULL,
  pain_point TEXT NOT NULL,
  overall_score NUMERIC(3,1) NOT NULL,
  pain_score INTEGER NOT NULL,
  willingness_to_pay_score INTEGER NOT NULL,
  competition_score INTEGER NOT NULL,
  tam_score INTEGER NOT NULL,
  source_subreddit TEXT,
  source_post_url TEXT,
  source_post_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE subreddit_monitors (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subreddit_name TEXT NOT NULL UNIQUE,
  is_active BOOLEAN DEFAULT TRUE,
  last_checked_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE user_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id),
  email TEXT,
  email_notifications_enabled BOOLEAN DEFAULT FALSE,
  min_score_filter NUMERIC(3,1),
  topic_filters TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_product_ideas_created_at ON product_ideas(created_at DESC);
CREATE INDEX idx_product_ideas_overall_score ON product_ideas(overall_score DESC);
*/

