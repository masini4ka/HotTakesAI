'use client';

import Link from 'next/link';
import { Header } from '@/components/Header';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function AuthErrorContent() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error');

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
          <div className="mb-4">
            <div className="text-6xl mb-4">⚠️</div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Authentication Error
            </h1>
            <p className="text-gray-600 mb-6">
              There was a problem verifying your email. This could happen if:
            </p>
            <ul className="text-left text-gray-600 mb-6 space-y-2 max-w-md mx-auto">
              <li>• The link has expired</li>
              <li>• The link has already been used</li>
              <li>• The link is invalid</li>
            </ul>
          </div>
          <div className="space-y-3">
            <Link
              href="/"
              className="inline-block px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Go to Home
            </Link>
            <div>
              <Link
                href="/?auth=signup"
                className="text-blue-600 hover:text-blue-800 text-sm"
              >
                Try signing up again
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function AuthCodeErrorPage() {
  return (
    <Suspense fallback={
      <main className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      </main>
    }>
      <AuthErrorContent />
    </Suspense>
  );
}

