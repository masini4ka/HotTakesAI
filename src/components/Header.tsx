'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { AuthModal } from './AuthModal';
import type { User } from '@supabase/supabase-js';

export const Header = () => {
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authModal, setAuthModal] = useState<'login' | 'signup' | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    
    // Get initial user
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Check for auth query param to open modal
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const authParam = params.get('auth');
    if (authParam === 'login' || authParam === 'signup') {
      setAuthModal(authParam);
      // Clean up URL
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.reload();
  };

  const handleProcessSubreddits = async () => {
    setProcessing(true);
    setMessage(null);
    
    try {
      const response = await fetch('/api/process-subreddits', {
        method: 'POST',
      });
      
      const data = await response.json();
      
      if (response.ok) {
        const message = data.ideasGenerated > 0 
          ? `✅ Generated ${data.ideasGenerated} ideas! Saved ${data.ideasSaved || 0} to database.`
          : `⚠️ No ideas generated. Check console for details.`;
        setMessage(message);
        // Refresh the page after a short delay to show new ideas
        if (data.ideasGenerated > 0) {
          setTimeout(() => {
            window.location.reload();
          }, 2000);
        }
      } else {
        const errorMsg = data.message || data.error || 'Failed to process';
        if (errorMsg.includes('quota') || errorMsg.includes('429')) {
          setMessage(`⚠️ OpenAI quota exceeded. Using mock data. Check billing: https://platform.openai.com/account/billing`);
        } else {
          setMessage(`❌ Error: ${errorMsg}`);
        }
      }
    } catch (error) {
      setMessage(`❌ Error: ${error instanceof Error ? error.message : 'Failed to process'}`);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <header className="bg-white border-b border-gray-200">
      <div className="container mx-auto px-4 py-4 max-w-6xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-900">HotTakes AI</h1>
          </div>
          <nav className="flex items-center gap-4">
            <button
              onClick={handleProcessSubreddits}
              disabled={processing}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {processing ? 'Processing...' : 'Generate Ideas'}
            </button>
            {message && (
              <span className="text-sm text-gray-600">{message}</span>
            )}
            {loading ? (
              <div className="px-4 py-2 text-gray-500">Loading...</div>
            ) : user ? (
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-700">
                  Hi, {user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'User'}
                </span>
                <button
                  onClick={() => window.location.href = '/settings'}
                  className="text-gray-600 hover:text-gray-900 text-sm"
                >
                  Settings
                </button>
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 text-sm"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setAuthModal('login')}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Sign In
                </button>
                <button
                  onClick={() => setAuthModal('signup')}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Sign Up
                </button>
              </div>
            )}
          </nav>
        </div>
      </div>
      {authModal && (
        <AuthModal
          mode={authModal}
          onClose={() => setAuthModal(null)}
          onSuccess={() => setAuthModal(null)}
        />
      )}
    </header>
  );
};

