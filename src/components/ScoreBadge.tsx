'use client';

type ScoreBadgeProps = {
  score: number;
};

export const ScoreBadge = ({ score }: ScoreBadgeProps) => {
  const getScoreColor = (score: number) => {
    if (score >= 8) return 'bg-green-100 text-green-800';
    if (score >= 6) return 'bg-yellow-100 text-yellow-800';
    return 'bg-gray-100 text-gray-800';
  };

  return (
    <div
      className={`px-3 py-1 rounded-full text-sm font-semibold ${getScoreColor(score)}`}
    >
      {score}/10
    </div>
  );
};

