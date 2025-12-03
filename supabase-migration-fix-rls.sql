-- Migration: Fix RLS policies to allow anonymous inserts
-- Run this in your Supabase SQL Editor if you're getting RLS policy errors

-- Drop existing policies if they exist (optional, will error if they don't exist)
DROP POLICY IF EXISTS "Allow anonymous inserts to product ideas" ON product_ideas;
DROP POLICY IF EXISTS "Allow anonymous inserts to subreddit monitors" ON subreddit_monitors;
DROP POLICY IF EXISTS "Public read access to subreddit monitors" ON subreddit_monitors;

-- Allow anonymous inserts for product ideas (for API routes)
CREATE POLICY "Allow anonymous inserts to product ideas" ON product_ideas
    FOR INSERT WITH CHECK (true);

-- Allow anonymous inserts for subreddit monitors
CREATE POLICY "Allow anonymous inserts to subreddit monitors" ON subreddit_monitors
    FOR INSERT WITH CHECK (true);

-- Allow public read access to subreddit monitors
CREATE POLICY "Public read access to subreddit monitors" ON subreddit_monitors
    FOR SELECT USING (true);

