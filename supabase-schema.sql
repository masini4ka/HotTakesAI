-- HotTakes AI Database Schema for Supabase
-- Run this in your Supabase SQL Editor

-- Product Ideas Table
CREATE TABLE IF NOT EXISTS product_ideas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  elevator_pitch TEXT NOT NULL,
  target_audience TEXT NOT NULL,
  pain_point TEXT NOT NULL,
  overall_score NUMERIC(3,1) NOT NULL,
  pain_score INTEGER NOT NULL CHECK (pain_score >= 1 AND pain_score <= 10),
  willingness_to_pay_score INTEGER NOT NULL CHECK (willingness_to_pay_score >= 1 AND willingness_to_pay_score <= 10),
  competition_score INTEGER NOT NULL CHECK (competition_score >= 1 AND competition_score <= 10),
  tam_score INTEGER NOT NULL CHECK (tam_score >= 1 AND tam_score <= 10),
  source_subreddit TEXT,
  source_post_url TEXT,
  source_post_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Subreddit Monitors Table
CREATE TABLE IF NOT EXISTS subreddit_monitors (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subreddit_name TEXT NOT NULL UNIQUE,
  is_active BOOLEAN DEFAULT TRUE,
  last_checked_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User Preferences Table (requires auth.users table from Supabase Auth)
CREATE TABLE IF NOT EXISTS user_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  email_notifications_enabled BOOLEAN DEFAULT FALSE,
  min_score_filter NUMERIC(3,1),
  topic_filters TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_product_ideas_created_at ON product_ideas(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_product_ideas_overall_score ON product_ideas(overall_score DESC);
CREATE INDEX IF NOT EXISTS idx_product_ideas_source_subreddit ON product_ideas(source_subreddit);
CREATE INDEX IF NOT EXISTS idx_subreddit_monitors_is_active ON subreddit_monitors(is_active);
CREATE INDEX IF NOT EXISTS idx_user_preferences_user_id ON user_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_user_preferences_email_notifications ON user_preferences(email_notifications_enabled) WHERE email_notifications_enabled = TRUE;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers to automatically update updated_at
CREATE TRIGGER update_product_ideas_updated_at BEFORE UPDATE ON product_ideas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_preferences_updated_at BEFORE UPDATE ON user_preferences
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) Policies
ALTER TABLE product_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE subreddit_monitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

-- Allow public read access to product ideas
CREATE POLICY "Public read access to product ideas" ON product_ideas
    FOR SELECT USING (true);

-- Allow anonymous inserts for product ideas (for API routes)
-- This allows the server to insert ideas without authentication
CREATE POLICY "Allow anonymous inserts to product ideas" ON product_ideas
    FOR INSERT WITH CHECK (true);

-- Allow service role full access (for API routes with service key)
CREATE POLICY "Service role full access to product ideas" ON product_ideas
    FOR ALL USING (auth.role() = 'service_role');

-- Allow anonymous inserts for subreddit monitors
CREATE POLICY "Allow anonymous inserts to subreddit monitors" ON subreddit_monitors
    FOR INSERT WITH CHECK (true);

-- Allow public read access to subreddit monitors
CREATE POLICY "Public read access to subreddit monitors" ON subreddit_monitors
    FOR SELECT USING (true);

-- Allow service role full access (for API routes with service key)
CREATE POLICY "Service role full access to subreddit monitors" ON subreddit_monitors
    FOR ALL USING (auth.role() = 'service_role');

-- Users can only access their own preferences
CREATE POLICY "Users can view own preferences" ON user_preferences
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own preferences" ON user_preferences
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own preferences" ON user_preferences
    FOR INSERT WITH CHECK (auth.uid() = user_id);

