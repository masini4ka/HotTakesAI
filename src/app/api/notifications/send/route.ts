import { NextResponse } from 'next/server';
import { EmailService } from '@/lib/email';
import { createClient } from '@/lib/supabase/server';
import type { ProductIdea } from '@/lib/types';

export async function POST() {
  try {
    const emailService = new EmailService();

    // Get user preferences for email notifications
    let usersToNotify: Array<{ email: string; minScore?: number }> = [];

    try {
      const supabase = await createClient();
      const { data: preferences } = await supabase
        .from('user_preferences')
        .select('email, min_score_filter')
        .eq('email_notifications_enabled', true);

      usersToNotify =
        preferences?.map((p) => ({
          email: p.email || '',
          minScore: p.min_score_filter,
        })) || [];
    } catch (error) {
      console.error('Error fetching user preferences:', error);
      return NextResponse.json(
        { message: 'Email notifications require Supabase setup' },
        { status: 500 }
      );
    }

    if (usersToNotify.length === 0) {
      return NextResponse.json({ message: 'No users to notify' });
    }

    // Get recent high-scoring ideas
    let ideas: ProductIdea[] = [];

    try {
      const supabase = await createClient();
      const { data } = await supabase
        .from('product_ideas')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      ideas =
        data?.map((row) => ({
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
        })) || [];
    } catch (error) {
      console.error('Error fetching ideas:', error);
      return NextResponse.json(
        { error: 'Failed to fetch ideas' },
        { status: 500 }
      );
    }

    // Send emails to each user based on their filters
    const results = await Promise.allSettled(
      usersToNotify.map(async (user) => {
        const filteredIdeas = ideas.filter(
          (idea) => !user.minScore || idea.overallScore >= user.minScore
        );

        if (filteredIdeas.length === 0) {
          return { email: user.email, sent: false, reason: 'No ideas match filters' };
        }

        const html = emailService.generateIdeaEmailHtml(
          filteredIdeas.map((idea) => ({
            title: idea.title,
            elevatorPitch: idea.elevatorPitch,
            overallScore: idea.overallScore,
          }))
        );

        const sent = await emailService.sendEmail({
          to: user.email,
          subject: `${filteredIdeas.length} New Product Ideas for You`,
          html,
        });

        return { email: user.email, sent };
      })
    );

    const successful = results.filter((r) => r.status === 'fulfilled' && r.value.sent).length;

    return NextResponse.json({
      success: true,
      emailsSent: successful,
      totalUsers: usersToNotify.length,
    });
  } catch (error) {
    console.error('Error sending notifications:', error);
    return NextResponse.json(
      { error: 'Failed to send notifications' },
      { status: 500 }
    );
  }
}

