'use client';

import { useMemo } from 'react';
import { useParams } from 'next/navigation';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc, DocumentReference } from 'firebase/firestore';
import { PlayerSet, ActiveAuctionState, ActionEvent } from '@/lib/player-data';
import { COACHES_SET_43 } from '@/lib/coach-catalogue';
import { AnimatePresence, motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

export default function PublicLivePage() {
  const params = useParams();
  const slug = params.slug as string;
  const firestore = useFirestore();

  const auctionRef = useMemoFirebase(() => {
    if (!firestore || !slug) return null;
    return doc(firestore, 'activeAuctions', slug) as DocumentReference<ActiveAuctionState>;
  }, [firestore, slug]);

  const { data: auction } = useDoc<ActiveAuctionState>(auctionRef);

  const setRef = useMemoFirebase(() => {
    if (!firestore || !auction?.setId || auction.setId === COACHES_SET_43.id) return null;
    return doc(firestore, 'sets', auction.setId) as DocumentReference<PlayerSet>;
  }, [firestore, auction?.setId]);

  const { data: firestoreSet } = useDoc<PlayerSet>(setRef);
  const set = slug === COACHES_SET_43.id || auction?.setId === COACHES_SET_43.id ? COACHES_SET_43 : firestoreSet;

  const currentPlayer = useMemo(() => {
    if (!auction?.currentPlayerId) return null;
    return set?.players.find(p => p.id === auction.currentPlayerId) || null;
  }, [auction?.currentPlayerId, set?.players]);

  const marqueeHistory = useMemo<ActionEvent[]>(() => {
    if (!auction?.history) return [];
    return auction.history.slice(-20).reverse();
  }, [auction?.history]);

  if (!auction || (auction.status === 'idle' && !auction.currentPlayerId)) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 text-center vector-grid-bg min-h-[calc(100vh-80px-112px)]">
        <h1 className="text-8xl font-headline text-foreground mb-8 font-black uppercase tracking-tighter italic">Ledger Sync</h1>
        <p className="text-foreground/40 uppercase tracking-[1em] text-[12px] font-black">Official Broadcast Feed // Awaiting Floor Signal</p>
      </div>
    );
  }

  const hammerSteps = ['Going Once', 'Going Twice', 'Final Call'];

  return (
    <div className="auction-live-stage flex-1 flex flex-col items-center justify-center bg-background vector-grid-bg relative overflow-hidden gpu-layer min-h-[calc(100vh-80px-112px)]">
      <div className="w-full max-w-[1600px] mx-auto z-10 px-8 py-12">
        <AnimatePresence mode="wait">
          <motion.div 
            key={currentPlayer?.id || 'idle'} 
            initial={{ opacity: 0, scale: 0.98 }} 
            animate={{ opacity: 1, scale: 1 }} 
            className="w-full"
          >
              <Card className="live-player-card bg-card overflow-hidden relative">
                  <CardContent className="p-0 aspect-[16/9] flex items-center justify-center relative">
                      
                      {/* Sold/Unsold Overlay */}
                      {(auction.isSold || auction.isUnsold) && (
                          <motion.div initial={{opacity:0,backdropFilter:'blur(0px)'}} animate={{opacity:1,backdropFilter:'blur(14px)'}} className="broadcast-result-overlay absolute inset-0 z-[110] flex flex-col items-center justify-center text-center">
                            <motion.div initial={{opacity:0,scale:.62,rotate:-9,y:36}} animate={{opacity:1,scale:1,rotate:0,y:0}} transition={{type:'spring',stiffness:170,damping:17,delay:.08}} className={cn("broadcast-result-stamp",auction.isSold?"is-sold":"is-unsold")}>
                              <span className="broadcast-result-kicker">{currentPlayer?.assetType === 'coach' ? 'COACHING AUCTION' : 'PLAYER AUCTION'} · MARGAZHI’27</span>
                              <h2>{auction.isSold?'SOLD':'UNSOLD'}</h2><p>{currentPlayer?.playerName}</p>
                              {auction.isSold&&<div className="broadcast-result-price"><small>FINAL BID</small><strong>₹{auction.currentBid}<em>LAKH</em></strong></div>}
                            </motion.div>
                          </motion.div>
                      )}

                      {/* Hammer Step */}
                      {auction.hammerStep > 0 && auction.hammerStep < 4 && !auction.isSold && (
                          <motion.div initial={{ y: -100 }} animate={{ y: 0 }} className="absolute top-0 left-0 w-full bg-primary py-6 flex justify-center z-[105] border-b-2 border-foreground">
                              <h2 className="text-4xl font-headline font-black uppercase tracking-[0.6em] text-white">
                                  {hammerSteps[auction.hammerStep - 1]}
                              </h2>
                          </motion.div>
                      )}

                      {auction.status === 'drawing' ? (
                          <div className="text-center p-20 flex flex-col items-center">
                              <Loader2 className="h-16 w-16 animate-spin text-primary mb-8" />
                              <h1 className="text-5xl text-foreground font-headline font-black tracking-[0.5em] uppercase">Initializing Entry</h1>
                          </div>
                      ) : currentPlayer ? (
                          <div className="flex flex-col lg:flex-row items-stretch w-full h-full">
                              <div className="live-player-visual w-full lg:w-[48%] p-10 lg:p-14 bg-accent/30 border-r-2 border-foreground flex items-center justify-center">
                                <div className="w-full aspect-[3/4] relative bg-card border-2 border-foreground shadow-2xl overflow-hidden">
                                    {currentPlayer.imageUrl ? (
                                      <Image src={currentPlayer.imageUrl} alt={currentPlayer.playerName} fill className="object-contain p-6 scale-110" priority />
                                    ) : (
                                      <div className="broadcast-monogram"><span>{currentPlayer.playerName.split(/\s+/).map(n=>n[0]).slice(0,2).join('').toUpperCase()}</span></div>
                                    )}
                                    <div className="absolute top-6 left-6">
                                      <Badge className="bg-primary text-primary-foreground font-black text-xl px-4 py-1.5 rounded-none uppercase tracking-widest">LOT #{currentPlayer.playerNumber}</Badge>
                                    </div>
                                </div>
                              </div>

                              <div className="live-player-details w-full lg:w-[52%] p-10 lg:p-16 flex flex-col justify-between h-full text-left">
                                  <div>
                                      <h1 className="text-6xl lg:text-8xl font-headline font-black text-foreground tracking-tighter leading-none mb-12 italic text-wrap break-words">
                                        {currentPlayer.playerName}
                                      </h1>
                                      <div className="grid grid-cols-2 gap-10">
                                          {(currentPlayer.assetType === 'coach' ? [
                                              { label: 'Coach tier', value: currentPlayer.coachTier || '—' },
                                              { label: 'Previous playing role', value: currentPlayer.previousPlayingRole || '—' },
                                              { label: 'League win rate', value: currentPlayer.aggregateWinPercent || '—' },
                                              { label: 'IPL titles', value: String(currentPlayer.championshipsWon || 0) },
                                              { label: 'Runner-up finishes', value: String(currentPlayer.runnerUpFinishes || 0) },
                                              { label: 'Normalised LPS', value: String(currentPlayer.averageNormalisedLps ?? '—') },
                                              { label: 'CVI', value: String(currentPlayer.cvi || '—') },
                                              { label: 'Bonus points', value: String(currentPlayer.flatBonusPoints || 0) },
                                              { label: 'Multiplier', value: currentPlayer.multiplier || '—' },
                                              { label: 'League record', value: currentPlayer.leagueStageWins + ' / ' + (currentPlayer.leagueStageMatches || 0) },
                                          ] : [
                                              { label: 'Asset role', value: currentPlayer.specialism || '—' },
                                              { label: 'Score metric', value: `${currentPlayer.points ?? 0} PTS` },
                                              { label: 'Category', value: currentPlayer.cua || '—' },
                                              { label: 'Country', value: currentPlayer.country || '—' },
                                          ]).map((s, i) => (
                                              <div key={i} className="border-l-2 border-foreground/10 pl-6">
                                                  <span className="text-[10px] text-foreground/40 font-black uppercase tracking-[0.2em] block mb-2">{s.label}</span>
                                                  <span className="text-3xl font-headline font-black text-foreground uppercase tracking-wide truncate block">{s.value}</span>
                                              </div>
                                          ))}
                                      </div>
                                  </div>

                                  <div className="mt-auto p-10 bg-primary text-primary-foreground shadow-[10px_10px_0px_rgba(255,105,175,0.22)] flex items-center justify-between min-h-[140px]">
                                      <div>
                                          <span className="text-[11px] font-black uppercase tracking-[0.4em] block mb-3 text-white/50">Current Bid · ₹ Lakh</span>
                                          <div className="flex items-baseline gap-4">
                                              <span className="text-8xl font-mono font-black tracking-tighter leading-none">{auction.currentBid}</span>
                                              <span className="text-4xl font-headline font-black italic uppercase opacity-40">₹ LAKH</span>
                                          </div>
                                          <div className="mt-3 text-sm font-black uppercase tracking-[0.2em] text-white/70">
                                            Next Bid · ₹{auction.currentBid + (auction.currentBid < 100 ? 5 : auction.currentBid < 200 ? 10 : auction.currentBid < 500 ? 20 : 50)} Lakh
                                          </div>
                                      </div>
                                  </div>
                              </div>
                          </div>
                      ) : (
                          <div className="flex flex-col items-center gap-10">
                             <h1 className="text-5xl text-foreground font-headline font-black uppercase tracking-[0.6em] opacity-20">Awaiting Signal</h1>
                          </div>
                      )}
                  </CardContent>
              </Card>
          </motion.div>
        </AnimatePresence>
      </div>
      
      {/* Broadcast Ticker */}
      <div className="fixed bottom-0 left-0 w-full h-28 bg-card border-t-2 border-foreground flex items-center z-[100] shadow-2xl">
          <div className="bg-foreground px-16 h-full flex items-center z-10">
              <span className="text-white font-black text-3xl uppercase tracking-[0.5em] italic whitespace-nowrap">AUCTION UPDATE</span>
          </div>
          <div className="flex-1 overflow-hidden relative h-full">
              <div className="animate-marquee whitespace-nowrap flex flex-row items-center gap-32 absolute inset-0 py-6">
                  {marqueeHistory.map((event, i) => {
                      const p = set?.players.find(pl => pl.id === event.playerId);
                      return (
                        <div key={`event-${i}`} className="flex items-center gap-10 shrink-0">
                            <div className="flex items-center gap-2">
                                <span className={cn("text-[11px] font-black uppercase tracking-widest px-4 py-1.5", event.type === 'sold' ? "bg-primary text-white" : "bg-primary text-primary-foreground")}>
                                  {event.type === 'sold' ? 'SOLD' : 'UNSOLD'}
                                </span>
                            </div>
                            <span className="text-foreground text-4xl font-headline font-black uppercase italic tracking-tighter">{p?.playerName || 'Roster Item'}</span>
                            {event.bid && (
                                <div className="flex items-baseline gap-3">
                                    <span className="text-foreground font-mono text-5xl font-black">{event.bid}</span>
                                    <span className="text-foreground/40 font-headline font-black text-lg uppercase">L</span>
                                </div>
                            )}
                        </div>
                      );
                  })}
              </div>
          </div>
      </div>
    </div>
  );
}
