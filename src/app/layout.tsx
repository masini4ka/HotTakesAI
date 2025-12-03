import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'HotTakes AI - Product Idea Generator',
  description: 'Discover product ideas from Reddit discussions',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

