'use client';

import type { ProductIdea } from '@/lib/types';
import { ScoreBadge } from './ScoreBadge';

type IdeaCardProps = {
  idea: ProductIdea;
};

export const IdeaCard = ({ idea }: IdeaCardProps) => {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">{idea.title}</h2>
          <p className="text-gray-700 mb-4">{idea.elevatorPitch}</p>
        </div>
        <div className="ml-4">
          <ScoreBadge score={idea.overallScore} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-gray-500 mb-1">Target Audience</h3>
          <p className="text-gray-900">{idea.targetAudience}</p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-gray-500 mb-1">Pain Point</h3>
          <p className="text-gray-900">{idea.painPoint}</p>
        </div>
      </div>

      <div className="border-t border-gray-100 pt-4 mt-4">
        <div className="flex items-center justify-between">
          <div className="flex flex-wrap gap-2">
            {idea.sourceSubreddit && (
              <span className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded">
                r/{idea.sourceSubreddit}
              </span>
            )}
            {idea.sourcePostUrl && (
              <a
                href={idea.sourcePostUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-600 hover:text-blue-800"
              >
                View Source →
              </a>
            )}
          </div>
          <div className="text-xs text-gray-500">
            {new Date(idea.createdAt).toLocaleDateString()}
          </div>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-gray-100">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-gray-500 mb-1">Pain Score</div>
            <div className="text-lg font-semibold text-gray-900">
              {idea.scores.pain}/10
            </div>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">Willingness to Pay</div>
            <div className="text-lg font-semibold text-gray-900">
              {idea.scores.willingnessToPay}/10
            </div>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">Competition</div>
            <div className="text-lg font-semibold text-gray-900">
              {idea.scores.competition}/10
            </div>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">TAM</div>
            <div className="text-lg font-semibold text-gray-900">
              {idea.scores.tam}/10
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

