import { IdeaFeed } from '@/components/IdeaFeed';
import { Header } from '@/components/Header';

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Product Ideas from Reddit
          </h1>
          <p className="text-gray-600 mb-4">
            Discover validated product ideas based on real problems discussed on Reddit
          </p>
          <p className="text-sm text-gray-500">
            Click "Generate Ideas" in the header to process Reddit subreddits and create new product ideas
          </p>
        </div>
        <IdeaFeed />
      </div>
    </main>
  );
}

