import type { ProductIdea } from '@/lib/types';

export const mockIdeas = [
    {
      id: '1',
      title: 'Task Management for Remote Teams',
      elevatorPitch: 'A simple task manager that helps remote teams stay organized without the complexity of existing tools.',
      targetAudience: 'Remote teams and freelancers',
      painPoint: 'Existing tools are too complex and expensive for small teams',
      overallScore: 7.5,
      scores: {
        pain: 8,
        willingnessToPay: 7,
        competition: 6,
        tam: 9,
      },
      sourceSubreddit: 'entrepreneur',
      sourcePostUrl: 'https://reddit.com/r/entrepreneur/example',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: '2',
      title: 'AI-Powered Code Review Assistant',
      elevatorPitch: 'An intelligent code review tool that learns from your team\'s patterns and suggests improvements automatically.',
      targetAudience: 'Software development teams',
      painPoint: 'Code reviews are time-consuming and inconsistent across team members',
      overallScore: 8.2,
      scores: {
        pain: 9,
        willingnessToPay: 8,
        competition: 7,
        tam: 9,
      },
      sourceSubreddit: 'programming',
      sourcePostUrl: 'https://reddit.com/r/programming/example',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ] as ProductIdea[];