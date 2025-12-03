import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { ProductIdea } from '@/lib/types';
import { mockIdeas } from './mockIdeas';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '20');
    const minScore = searchParams.get('minScore');

    let ideas: ProductIdea[] = [];

    try {
      const supabase = await createClient();
      console.log('Supabase is configured');
      try {
        let query = supabase
          .from('product_ideas')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(limit);

        if (minScore) {
          query = query.gte('overall_score', parseFloat(minScore));
        }

        const { data, error } = await query;
        console.log('Data:', data);
        console.log('Error:', error);
        
        if (error) {
          console.warn('Supabase error (falling back to mock data):', error.message);
          throw error;
        }

        // Map data if it exists and has items
        if (data && data.length > 0) {
          ideas = data.map((row: any) => ({
            id: row.id,
            title: row.title,
            elevatorPitch: row.elevator_pitch,
            targetAudience: row.target_audience,
            painPoint: row.pain_point,
            overallScore: row.overall_score,
            scores: {
              pain: row.pain_score,
              willingnessToPay: row.willingness_to_pay_score,
              competition: row.competition_score,
              tam: row.tam_score,
            },
            sourceSubreddit: row.source_subreddit,
            sourcePostUrl: row.source_post_url,
            sourcePostId: row.source_post_id,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
          }));
        } else {
          // Table exists but is empty - use mock data
          console.log('Table is empty, using mock data');
          ideas = [];
        }
      } catch (dbError) {
        // Fall back to mock data if table doesn't exist or other DB error
        console.warn('Database error, using mock data:', dbError);
        ideas = [];
      }
    } catch (error) {
      console.warn('Supabase not configured or error:', error);
      ideas = [];
    }

    // Use mock data if Supabase not configured, DB query failed, or table is empty
    if (ideas.length === 0) {
      console.log('No ideas found, returning mock data');
      // Mock data for MVP without Supabase or when table is empty
      ideas = mockIdeas;
      console.log(`Returning ${ideas.length} mock ideas`);
    }

    return NextResponse.json({ ideas });
  } catch (error) {
    console.error('Error fetching ideas:', error);
    return NextResponse.json(
      { error: 'Failed to fetch ideas' },
      { status: 500 }
    );
  }
}
