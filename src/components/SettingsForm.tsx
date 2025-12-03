'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { User } from '@supabase/supabase-js';

type UserPreferences = {
  email?: string;
  email_notifications_enabled?: boolean;
  min_score_filter?: number;
  topic_filters?: string[];
};

type SettingsFormProps = {
  user: User;
  initialPreferences?: UserPreferences | null;
};

export const SettingsForm = ({ user, initialPreferences }: SettingsFormProps) => {
  const [email, setEmail] = useState(initialPreferences?.email || user.email || '');
  const [emailNotifications, setEmailNotifications] = useState(
    initialPreferences?.email_notifications_enabled || false
  );
  const [minScore, setMinScore] = useState(initialPreferences?.min_score_filter || 0);
  const [topics, setTopics] = useState(initialPreferences?.topic_filters?.join(', ') || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const supabase = createClient();
      const topicArray = topics
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const preferences = {
        user_id: user.id,
        email: email || null,
        email_notifications_enabled: emailNotifications,
        min_score_filter: minScore > 0 ? minScore : null,
        topic_filters: topicArray.length > 0 ? topicArray : null,
      };

      // Upsert preferences
      const { error } = await supabase
        .from('user_preferences')
        .upsert(preferences, {
          onConflict: 'user_id',
        });

      if (error) throw error;

      setMessage('Settings saved successfully!');
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error('Error saving preferences:', error);
      setMessage('Error saving settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Email for Notifications
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center">
          <input
            type="checkbox"
            id="emailNotifications"
            checked={emailNotifications}
            onChange={(e) => setEmailNotifications(e.target.checked)}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="emailNotifications" className="ml-2 block text-sm text-gray-700">
            Enable email notifications for new product ideas
          </label>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Minimum Score Filter (0-10)
          </label>
          <input
            type="number"
            min="0"
            max="10"
            step="0.1"
            value={minScore}
            onChange={(e) => setMinScore(parseFloat(e.target.value) || 0)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p className="mt-1 text-sm text-gray-500">
            Only receive notifications for ideas with this score or higher
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Topic Filters (comma-separated)
          </label>
          <input
            type="text"
            value={topics}
            onChange={(e) => setTopics(e.target.value)}
            placeholder="e.g., SaaS, AI, Productivity"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p className="mt-1 text-sm text-gray-500">
            Filter ideas by topics (leave empty for all topics)
          </p>
        </div>

        {message && (
          <div
            className={`px-4 py-3 rounded ${
              message.includes('Error')
                ? 'bg-red-50 border border-red-200 text-red-700'
                : 'bg-green-50 border border-green-200 text-green-700'
            }`}
          >
            {message}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </form>
  );
};

