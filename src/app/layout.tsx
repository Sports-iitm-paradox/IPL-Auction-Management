"use client";

import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { FirebaseClientProvider } from '@/firebase';
import { motion } from 'framer-motion';
import { usePathname } from 'next/navigation';


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const isAuctionPage = pathname.includes('/auction/present/');
  const isLivePage = pathname.includes('/live/');
  const isFullScreenPage = isAuctionPage || isLivePage;

  return (
    <html lang="en" suppressHydrationWarning>
      <head><title>IPL Auction Showdown | Paradox in Margazhi’27</title><meta name="description" content="Official IPL Auction Showdown portal for Paradox in Margazhi’27. Explore player sets, Coaches Set 43, live auction presentations and franchise squads." /><meta name="theme-color" content="#080a10" /><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" /></head>
      <body className="bg-background">
        <FirebaseClientProvider>
          <div className="site-ambient" aria-hidden="true" />
          <div className="flex min-h-screen w-full flex-col relative z-10">
            {!isAuctionPage && <Header />}
            <motion.main
              key={pathname}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.14, ease: 'easeOut' }}
              className={pathname === "/" ? "flex flex-1 flex-col items-center" : !isFullScreenPage ? "flex flex-1 flex-col items-center p-4 sm:p-6 md:p-8" : "flex flex-1 flex-col"}
            >
              {children}
            </motion.main>
            {!isAuctionPage && <Footer />}
          </div>
          <Toaster />
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
