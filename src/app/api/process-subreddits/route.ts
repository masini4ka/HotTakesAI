import { NextResponse } from 'next/server';
import { RedditClient } from '@/lib/reddit';
import { SignalExtractor } from '@/lib/signal-extractor';
import { IdeaGenerator } from '@/lib/llm';
import { createClient } from '@/lib/supabase/server';

export async function POST() {
  try {
    const reddit = new RedditClient();
    
    // Check if Reddit is configured
    if (!reddit.isConfigured()) {
      return NextResponse.json(
        { 
          error: 'Reddit API not configured',
          message: 'Please set REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET in your environment variables'
        },
        { status: 400 }
      );
    }

    const extractor = new SignalExtractor();
    const generator = new IdeaGenerator();

    // Get popular subreddits
    let subreddits: string[] = [];
    try {
      subreddits = await reddit.getPopularSubreddits(20);
      console.log(`Found ${subreddits.length} popular subreddits`);
    } catch (error) {
      console.error('Error fetching popular subreddits:', error);
      return NextResponse.json(
        { 
          error: 'Failed to fetch subreddits',
          message: error instanceof Error ? error.message : 'Unknown error'
        },
        { status: 500 }
      );
    }

    if (subreddits.length === 0) {
      return NextResponse.json(
        { error: 'No subreddits found' },
        { status: 404 }
      );
    }

    const ideas = [];

    // Process each subreddit
    const subredditsToProcess = subreddits.slice(0, 5);
    let processedCount = 0;
    let errorCount = 0;

    for (const subreddit of subredditsToProcess) {
      try {
        console.log(`Processing subreddit: r/${subreddit}`);
        
        // Get hot posts with error handling
        let posts: any[] = [];
        try {
          posts = await reddit.getHotPosts(subreddit, 10);
          console.log(`  Found ${posts.length} posts in r/${subreddit}`);
        } catch (err) {
          const errorMsg = err instanceof Error ? err.message : String(err);
          if (errorMsg.includes('private') || errorMsg.includes('restricted')) {
            console.warn(`  Skipping r/${subreddit}: ${errorMsg}`);
          } else if (errorMsg.includes('not found')) {
            console.warn(`  Skipping r/${subreddit}: ${errorMsg}`);
          } else {
            console.error(`  Error fetching posts from r/${subreddit}:`, err);
            errorCount++;
          }
          continue; // Skip this subreddit
        }

        if (posts.length === 0) {
          console.warn(`  No posts found in r/${subreddit}`);
          continue;
        }

        // Extract problem signals
        const comments: Record<string, string[]> = {};
        for (const post of posts.slice(0, 3)) {
          try {
            const postComments = await reddit.getPostComments(subreddit, post.id);
            comments[post.id] = postComments;
            if (postComments.length > 0) {
              console.log(`  Fetched ${postComments.length} comments for post ${post.id}`);
            }
          } catch (err) {
            // Comments are optional, so we continue even if they fail
            console.warn(`  Could not fetch comments for post ${post.id}:`, err instanceof Error ? err.message : err);
            comments[post.id] = [];
          }
        }

        const signals = extractor.extractSignals(posts, comments);
        console.log(`  Extracted ${signals.length} problem signals from r/${subreddit}`);
        
        if (signals.length === 0) {
          console.warn(`  No problem signals found in r/${subreddit}`);
          continue;
        }

        // Generate ideas from signals
        for (const signal of signals.slice(0, 2)) {
          try {
            const idea = await generator.generateIdea(signal);
            ideas.push(idea);
            console.log(`  ✓ Generated idea: ${idea.title}`);
          } catch (err) {
            const errorMsg = err instanceof Error ? err.message : String(err);
            if (errorMsg.includes('429') || errorMsg.includes('quota')) {
              console.warn(`  ⚠ LLM quota exceeded. Using mock data for signal.`);
            } else {
              console.error(`  ✗ Error generating idea for signal:`, err);
            }
            // Continue with next signal even if one fails - will use mock data
          }
        }

        processedCount++;
      } catch (err) {
        console.error(`Error processing subreddit ${subreddit}:`, err);
        errorCount++;
      }
    }

    console.log(`Processing complete: ${processedCount}/${subredditsToProcess.length} subreddits processed, ${errorCount} errors, ${ideas.length} ideas generated`);

    // Save ideas to database
    let savedCount = 0;
    if (ideas.length > 0) {
      try {
        const supabase = await createClient();
        const ideasToInsert = ideas.map((idea) => ({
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
      }));

        const { data, error } = await supabase
          .from('product_ideas')
          .insert(ideasToInsert)
          .select();

        if (error) {
          console.error('Error saving ideas to database:', error);
        } else {
          savedCount = data?.length || 0;
          console.log(`Saved ${savedCount} ideas to database`);
        }
      } catch (error) {
        console.error('Error saving ideas to database:', error);
      }
    }

    return NextResponse.json({
      success: true,
      ideasGenerated: ideas.length,
      ideasSaved: savedCount,
      ideas: ideas.slice(0, 5), // Return first 5 for preview
    });
  } catch (error) {
    console.error('Error processing subreddits:', error);
    return NextResponse.json(
      { 
        error: 'Failed to process subreddits',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

