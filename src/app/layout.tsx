import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { WatchlistProvider } from '@/context/WatchlistContext';
import { AdBlockProvider } from '@/context/AdBlockContext';
import UBlockModal from '@/components/UBlockModal';

export const metadata: Metadata = {
  title: 'TomocoTV - Watch Movies & TV Shows Online in HD',
  description:
    'TomocoTV is your modern movie & TV series streaming platform. Watch unlimited trending movies, TV shows, and anime in HD quality with fast streaming servers.',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#0a0d14] text-zinc-100 min-h-screen flex flex-col antialiased selection:bg-cyan-500 selection:text-black">
        <AdBlockProvider>
          <WatchlistProvider>
            <Navbar />
            <main className="flex-1 w-full">{children}</main>
            <Footer />
            <UBlockModal />
          </WatchlistProvider>
        </AdBlockProvider>
      </body>
    </html>
  );
}
