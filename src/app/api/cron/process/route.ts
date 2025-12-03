import { NextResponse } from 'next/server';
import { RedditClient } from '@/lib/reddit';
import { SignalExtractor } from '@/lib/signal-extractor';
import { IdeaGenerator } from '@/lib/llm';
import { createClient } from '@/lib/supabase/server';

// This endpoint should be called by a cron job service (e.g., Vercel Cron, cron-job.org)
// For security, add a secret token check
export async function POST(request: Request) {
  try {
    // Optional: Verify cron secret
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const reddit = new RedditClient();
    const extractor = new SignalExtractor();
    const generator = new IdeaGenerator();

    // Get monitored subreddits from database or use defaults
    let subreddits: string[] = [];

    try {
      const supabase = await createClient();
      const { data: monitors } = await supabase
        .from('subreddit_monitors')
        .select('subreddit_name')
        .eq('is_active', true);

      subreddits = monitors?.map((m) => m.subreddit_name) || [];
    } catch (error) {
      console.warn('Error fetching subreddit monitors, using defaults:', error);
    }

    // Fallback to popular subreddits if no monitors configured
    if (subreddits.length === 0) {
      subreddits = await reddit.getPopularSubreddits(20);
    }

    const newIdeas = [];

    // Process each subreddit
    for (const subreddit of subreddits.slice(0, 10)) {
      try {
        const posts = await reddit.getHotPosts(subreddit, 10);

        const comments: Record<string, string[]> = {};
        for (const post of posts.slice(0, 3)) {
          try {
            comments[post.id] = await reddit.getPostComments(subreddit, post.id);
          } catch (err) {
            console.error(`Error fetching comments:`, err);
          }
        }

        const signals = extractor.extractSignals(posts, comments);

        for (const signal of signals.slice(0, 2)) {
          const idea = await generator.generateIdea(signal);

          // Save to database
          try {
            const supabase = await createClient();
            const { error } = await supabase.from('product_ideas').insert({
              title: idea.title,
              elevator_pitch: idea.elevatorPitch,
              target_audience: idea.targetAudience,
              pain_point: idea.painPoint,
              overall_score: idea.overallScore,
              pain_score: idea.scores.pain,
              willingness_to_pay_score: idea.scores.willingnessToPay,
              competition_score: idea.scores.competition,
              tam_score: idea.scores.tam,
              source_subreddit: idea.sourceSubreddit,
              source_post_url: idea.sourcePostUrl,
              source_post_id: idea.sourcePostId,
            });

            if (error) {
              console.error('Error saving idea to database:', error);
            }
          } catch (error) {
            console.error('Error saving idea to database:', error);
          }

          newIdeas.push(idea);
        }

        // Update last checked time
        try {
          const supabase = await createClient();
          await supabase
            .from('subreddit_monitors')
            .update({ last_checked_at: new Date().toISOString() })
            .eq('subreddit_name', subreddit);
        } catch (error) {
          console.error('Error updating last checked time:', error);
        }
      } catch (err) {
        console.error(`Error processing subreddit ${subreddit}:`, err);
      }
    }

    return NextResponse.json({
      success: true,
      ideasGenerated: newIdeas.length,
      subredditsProcessed: subreddits.length,
    });
  } catch (error) {
    console.error('Error in cron job:', error);
    return NextResponse.json(
      { error: 'Cron job failed' },
      { status: 500 }
    );
  }
}

