export type ProductIdea = {
  id: string;
  title: string;
  elevatorPitch: string;
  targetAudience: string;
  painPoint: string;
  overallScore: number;
  scores: {
    pain: number;
    willingnessToPay: number;
    competition: number;
    tam: number; // Total Addressable Market
  };
  sourceSubreddit?: string;
  sourcePostUrl?: string;
  sourcePostId?: string;
  createdAt: string;
  updatedAt: string;
};

export type SubredditMonitor = {
  id: string;
  subredditName: string;
  isActive: boolean;
  lastCheckedAt?: string;
  createdAt: string;
};

export type UserPreferences = {
  userId: string;
  email?: string;
  emailNotificationsEnabled: boolean;
  notificationFilters?: {
    minScore?: number;
    topics?: string[];
  };
};

