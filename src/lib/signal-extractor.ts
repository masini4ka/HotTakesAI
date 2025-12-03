import type { ProductIdea } from './types';

type RedditPost = {
  id: string;
  title: string;
  selftext: string;
  score: number;
  num_comments: number;
  subreddit: string;
  permalink: string;
};

type ProblemSignal = {
  text: string;
  subreddit: string;
  postId: string;
  postUrl: string;
  engagement: number;
};

export class SignalExtractor {
  private problemKeywords = [
    'problem',
    'issue',
    'frustrated',
    'annoying',
    'hate',
    'wish',
    'need',
    'struggling',
    'difficult',
    'pain',
    'broken',
    'doesn\'t work',
    'can\'t',
    'unable',
    'looking for',
    'searching for',
  ];

  extractSignals(posts: RedditPost[], comments: Record<string, string[]>): ProblemSignal[] {
    const signals: ProblemSignal[] = [];

    for (const post of posts) {
      const text = `${post.title} ${post.selftext}`.toLowerCase();
      const hasProblemKeywords = this.problemKeywords.some((keyword) =>
        text.includes(keyword)
      );

      if (hasProblemKeywords && post.score > 10) {
        // Combine post and comments for context
        const postComments = comments[post.id] || [];
        const fullText = `${post.title}\n${post.selftext}\n${postComments.slice(0, 5).join('\n')}`;

        signals.push({
          text: fullText.substring(0, 2000), // Limit text length
          subreddit: post.subreddit,
          postId: post.id,
          postUrl: post.permalink,
          engagement: post.score + post.num_comments,
        });
      }
    }

    // Sort by engagement (score + comments)
    return signals.sort((a, b) => b.engagement - a.engagement).slice(0, 10);
  }

  isProblemPost(post: RedditPost): boolean {
    const text = `${post.title} ${post.selftext}`.toLowerCase();
    return (
      this.problemKeywords.some((keyword) => text.includes(keyword)) &&
      post.score > 5 &&
      post.num_comments > 3
    );
  }
}

