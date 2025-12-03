type RedditPost = {
  id: string;
  title: string;
  selftext: string;
  score: number;
  num_comments: number;
  subreddit: string;
  created_utc: number;
  permalink: string;
  url: string;
};

type RedditResponse = {
  data: {
    children: Array<{
      data: RedditPost;
    }>;
  };
};

type RedditError = {
  message: string;
  reason?: string;
  status?: number;
};

export class RedditClient {
  private clientId: string;
  private clientSecret: string;
  private userAgent: string;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;
  private maxRetries: number = 3;
  private retryDelay: number = 1000; // 1 second base delay

  constructor() {
    this.clientId = process.env.REDDIT_CLIENT_ID || '';
    this.clientSecret = process.env.REDDIT_CLIENT_SECRET || '';
    this.userAgent = process.env.REDDIT_USER_AGENT || 'HotTakesAI/1.0';
    
    if (!this.clientId || !this.clientSecret) {
      console.warn('Reddit API credentials not set. Reddit features will not work.');
    }
  }

  /**
   * Check if the Reddit client is properly configured
   */
  isConfigured(): boolean {
    return !!this.clientId && !!this.clientSecret;
  }

  /**
   * Retry a function with exponential backoff
   */
  private async retryWithBackoff<T>(
    fn: () => Promise<T>,
    retries: number = this.maxRetries,
    errorContext?: string
  ): Promise<T> {
    try {
      return await fn();
    } catch (error: any) {
      const isRateLimit = error?.status === 429 || error?.response?.status === 429;
      const isServerError = error?.status >= 500 || error?.code === 'ECONNRESET';
      const isNetworkError = error?.code === 'ENOTFOUND' || error?.code === 'ETIMEDOUT';

      // Handle rate limiting
      if (isRateLimit && retries > 0) {
        const retryAfter = error?.response?.headers?.['retry-after'] 
          ? parseInt(error.response.headers['retry-after']) * 1000 
          : this.retryDelay * Math.pow(2, this.maxRetries - retries);
        
        console.warn(
          `Rate limited${errorContext ? ` (${errorContext})` : ''}. ` +
          `Retrying after ${retryAfter}ms... (${retries} retries left)`
        );
        await new Promise(resolve => setTimeout(resolve, retryAfter));
        return this.retryWithBackoff(fn, retries - 1, errorContext);
      }

      // Handle server errors and network issues with exponential backoff
      if ((isServerError || isNetworkError) && retries > 0) {
        const delay = this.retryDelay * Math.pow(2, this.maxRetries - retries);
        console.warn(
          `Request failed${errorContext ? ` (${errorContext})` : ''}: ${error?.message || 'Unknown error'}. ` +
          `Retrying after ${delay}ms... (${retries} retries left)`
        );
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.retryWithBackoff(fn, retries - 1, errorContext);
      }

      // Don't retry for client errors (4xx except 429)
      throw error;
    }
  }

  private async getAccessToken(): Promise<string> {
    if (!this.isConfigured()) {
      throw new Error('Reddit API credentials not configured');
    }

    // Return cached token if still valid
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    try {
      const response = await fetch('https://www.reddit.com/api/v1/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': this.userAgent,
          Authorization: `Basic ${Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64')}`,
        },
        body: 'grant_type=client_credentials',
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to get Reddit access token: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      
      if (!data.access_token) {
        throw new Error('No access token in Reddit response');
      }

      this.accessToken = data.access_token;
      this.tokenExpiry = Date.now() + (data.expires_in * 1000) - 60000; // Refresh 1 min early

      return this.accessToken!; // We just set it, so it's guaranteed to be non-null
    } catch (error: any) {
      if (error.message.includes('access token')) {
        throw error;
      }
      throw new Error(`Failed to authenticate with Reddit API: ${error?.message || 'Unknown error'}`);
    }
  }

  /**
   * Make an authenticated request to Reddit API
   */
  private async makeRequest<T>(url: string, errorContext?: string): Promise<T> {
    if (!this.isConfigured()) {
      throw new Error('Reddit API credentials not configured');
    }

    return this.retryWithBackoff(async () => {
      const token = await this.getAccessToken();
      const response = await fetch(url, {
        headers: {
          'User-Agent': this.userAgent,
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        
        try {
          const errorData = await response.json();
          if (errorData.reason) {
            errorMessage = errorData.reason;
          } else if (errorData.message) {
            errorMessage = errorData.message;
          }
        } catch {
          // If JSON parsing fails, use status text
        }

        const error: RedditError = {
          message: errorMessage,
          status: response.status,
        };

        // Add specific error context
        if (response.status === 403) {
          error.reason = 'Forbidden - subreddit may be private or restricted';
        } else if (response.status === 404) {
          error.reason = 'Not found - subreddit or resource does not exist';
        } else if (response.status === 429) {
          error.reason = 'Rate limited - too many requests';
        }

        throw error;
      }

      return response.json();
    }, this.maxRetries, errorContext);
  }

  async getPopularSubreddits(limit: number = 50): Promise<string[]> {
    if (!this.isConfigured()) {
      throw new Error('Reddit API credentials not configured');
    }

    try {
      const data = await this.makeRequest<RedditResponse>(
        `https://oauth.reddit.com/subreddits/popular?limit=${Math.min(limit, 100)}`,
        'getPopularSubreddits'
      );

      const subreddits = (data.data?.children || [])
        .map((child) => (child.data as any)?.display_name || child.data?.subreddit)
        .filter(Boolean);

      if (subreddits.length === 0) {
        console.warn('No subreddits returned from Reddit API');
      }

      return subreddits;
    } catch (error: any) {
      console.error('Error fetching popular subreddits:', error);
      throw new Error(
        `Failed to fetch popular subreddits: ${error?.reason || error?.message || 'Unknown error'}`
      );
    }
  }

  async getHotPosts(subreddit: string, limit: number = 25): Promise<RedditPost[]> {
    if (!this.isConfigured()) {
      throw new Error('Reddit API credentials not configured');
    }

    try {
      const data = await this.makeRequest<RedditResponse>(
        `https://oauth.reddit.com/r/${subreddit}/hot?limit=${Math.min(limit, 100)}`,
        `getHotPosts(${subreddit})`
      );

      const posts = (data.data?.children || []).map((child) => ({
        id: child.data.id,
        title: child.data.title || '',
        selftext: child.data.selftext || '',
        score: child.data.score || 0,
        num_comments: child.data.num_comments || 0,
        subreddit: child.data.subreddit || subreddit,
        created_utc: child.data.created_utc || 0,
        permalink: child.data.permalink || '',
        url: child.data.url || '',
      }));

      return posts;
    } catch (error: any) {
      const errorMsg = error?.reason || error?.message || 'Unknown error';
      
      if (error?.status === 403) {
        throw new Error(`Subreddit r/${subreddit} is private or restricted`);
      } else if (error?.status === 404) {
        throw new Error(`Subreddit r/${subreddit} not found`);
      }
      
      throw new Error(`Failed to fetch posts from r/${subreddit}: ${errorMsg}`);
    }
  }

  async getPostComments(subreddit: string, postId: string): Promise<string[]> {
    if (!this.isConfigured()) {
      throw new Error('Reddit API credentials not configured');
    }

    try {
      // Remove 't3_' prefix if present
      const cleanPostId = postId.replace(/^t3_/, '');
      
      const data = await this.makeRequest<any>(
        `https://oauth.reddit.com/r/${subreddit}/comments/${cleanPostId}.json`,
        `getPostComments(${postId})`
      );

      const comments: string[] = [];

      // Extract comments from the response (Reddit returns [post, comments])
      const extractComments = (item: any) => {
        if (item?.data?.body && typeof item.data.body === 'string') {
          comments.push(item.data.body);
        }
        if (item?.data?.replies?.data?.children) {
          item.data.replies.data.children.forEach(extractComments);
        }
      };

      // Reddit API returns array: [post data, comments data]
      if (Array.isArray(data) && data[1]?.data?.children) {
        data[1].data.children.forEach(extractComments);
      } else if (data?.data?.children) {
        data.data.children.forEach(extractComments);
      }

      return comments;
    } catch (error: any) {
      // Don't throw for comment errors - comments are optional
      // Just log and return empty array
      const errorMsg = error?.reason || error?.message || 'Unknown error';
      
      if (error?.status === 404) {
        console.warn(`Post ${postId} not found or comments disabled: ${errorMsg}`);
      } else {
        console.warn(`Could not fetch comments for post ${postId}: ${errorMsg}`);
      }
      
      return [];
    }
  }
}
