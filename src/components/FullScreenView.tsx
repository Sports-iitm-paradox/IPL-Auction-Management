"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from './ui/button';
import { X, Undo2, Loader2, Volume2, VolumeX, ListRestart, ArrowRight, UserRound } from 'lucide-react';
import { PlayerSet, ActiveAuctionState, ActionEvent } from '@/lib/player-data';
import { AnimatePresence, motion } from 'framer-motion';
import { cn, shuffleArray } from '@/lib/utils';
import Image from 'next/image';
import { useFirestore, useUser, useDoc, useMemoFirebase, updateDocumentNonBlocking, setDocumentNonBlocking } from '@/firebase';
import { doc, serverTimestamp, DocumentReference, deleteField } from 'firebase/firestore';
import confetti from 'canvas-confetti';
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from '@/components/ui/badge';

const SOUNDS = {
    REVEAL: 'https://assets.mixkit.co/sfx/preview/mixkit-positive-interface-beep-221.mp3',
    SOLD: 'https://assets.mixkit.co/sfx/preview/mixkit-gavel-hammer-thump-2293.mp3',
    BUZZER: 'https://assets.mixkit.co/sfx/preview/mixkit-alarm-digital-clock-beep-989.mp3',
    TICK: 'https://assets.mixkit.co/sfx/preview/mixkit-simple-game-countdown-921.mp3',
    UNSOLD: 'https://assets.mixkit.co/sfx/preview/mixkit-wrong-answer-fail-notification-947.mp3',
    HYPE: 'https://assets.mixkit.co/sfx/preview/mixkit-arcade-retro-changing-tab-206.mp3'
};

const DEFAULT_TIMER = 20;
const MARQUEE_THRESHOLD = 500;
const HAMMER_INTERVAL = 1500;

export default function FullScreenView({ set }: { set: PlayerSet }) {
  const router = useRouter();
  const firestore = useFirestore();
  const { user } = useUser();
  
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [timer, setTimer] = useState<number>(DEFAULT_TIMER);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const timerInterval = useRef<NodeJS.Timeout | null>(null);
  const drawTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hammerTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const auctionRef = useMemoFirebase(() => {
    if (!firestore || !set) return null;
    return doc(firestore, 'activeAuctions', set.id) as DocumentReference<ActiveAuctionState>;
  }, [firestore, set]);

  const { data: auction, isLoading: isLoadingAuction } = useDoc<ActiveAuctionState>(auctionRef);

  useEffect(() => {
    if (isLoadingAuction || !auctionRef || !user || !set) return;
    
    if (!auction) {
        setDocumentNonBlocking(auctionRef, {
            currentPlayerId: "",
            currentBid: 0,
            status: 'idle',
            hammerStep: 0,
            isSold: false,
            isUnsold: false,
            userId: user.uid,
            setId: set.id,
            lastUpdated: serverTimestamp(),
            history: [],
            undrawnIds: shuffleArray(set.players).map(p => p.id) 
        }, { merge: true });
    }
  }, [auction, isLoadingAuction, auctionRef, user, set]);

  const currentPlayer = useMemo(() => {
    if (!auction?.currentPlayerId || !set.players) return null;
    return set.players.find(p => p.id === auction.currentPlayerId) || null;
  }, [auction?.currentPlayerId, set.players]);

  const playSound = useCallback((key: string) => {
    if (typeof Audio === 'undefined' || isMuted) return;
    const audio = new Audio((SOUNDS as any)[key.toUpperCase()]);
    audio.volume = 0.15;
    audio.play().catch(() => {});
  }, [isMuted]);

  const clearHammerSequence = () => {
    if (hammerTimeoutRef.current) {
        clearTimeout(hammerTimeoutRef.current);
        hammerTimeoutRef.current = null;
    }
  };

  useEffect(() => {
    if (!isTimerActive) return;
    timerInterval.current = setInterval(() => setTimer(prev => Math.max(0, prev - 1)), 1000);
    return () => { if (timerInterval.current) clearInterval(timerInterval.current); };
  }, [isTimerActive]);

  useEffect(() => {
    if (!isTimerActive) return;
    if (timer === 0) {
      setIsTimerActive(false);
      playSound('buzzer');
    } else if (timer <= 5) {
      playSound('tick');
    }
  }, [timer, isTimerActive, playSound]);

  useEffect(() => () => {
    if (timerInterval.current) clearInterval(timerInterval.current);
    if (hammerTimeoutRef.current) clearTimeout(hammerTimeoutRef.current);
    if (drawTimeoutRef.current) clearTimeout(drawTimeoutRef.current);
  }, []);

  const handleDrawPlayer = async () => {
    if (!auction || !auction.undrawnIds || auction.undrawnIds.length === 0 || auction.status === 'drawing' || !auctionRef) return;
    
    clearHammerSequence();
    const undrawn = [...auction.undrawnIds];
    const nextId = undrawn[0]; 
    const remaining = undrawn.slice(1);
    
    setTimer(DEFAULT_TIMER);
    updateDocumentNonBlocking(auctionRef, { 
        status: 'drawing', 
        hammerStep: 0, 
        isSold: false, 
        isUnsold: false,
        previousBidBeforeIncrease: deleteField(),
        currentPlayerId: nextId,
        undrawnIds: remaining,
        lastUpdated: serverTimestamp() 
    });

    if (drawTimeoutRef.current) clearTimeout(drawTimeoutRef.current);
    drawTimeoutRef.current = setTimeout(() => {
      playSound('reveal');
      const nextPlayer = set.players.find(p => p.id === nextId);
      updateDocumentNonBlocking(auctionRef, {
        status: 'bidding',
        currentBid: nextPlayer?.reservePrice || 0,
        lastUpdated: serverTimestamp()
      });
      setIsTimerActive(true);
    }, 800);
  };

  const handleIncreaseBid = () => {
    if (!auction || !auctionRef || auction.isSold || auction.isUnsold || auction.status !== 'bidding') return;
    
    clearHammerSequence();
    const getIncrement = (val: number) => {
        if (val < 100) return 5;
        if (val < 200) return 10;
        if (val < 500) return 20;
        return 50;
    };

    const newBid = auction.currentBid + getIncrement(auction.currentBid);
    if (newBid >= MARQUEE_THRESHOLD && auction.currentBid < MARQUEE_THRESHOLD) playSound('hype');

    setTimer(DEFAULT_TIMER);
    setIsTimerActive(true);
    updateDocumentNonBlocking(auctionRef, {
      currentBid: newBid,
      previousBidBeforeIncrease: auction.currentBid,
      hammerStep: 0,
      lastUpdated: serverTimestamp()
    });
  };

  const handleUndoBidIncrease = () => {
    if (!auction || !auctionRef || auction.previousBidBeforeIncrease == null ||
        auction.status !== 'bidding' || auction.isSold || auction.isUnsold || auction.hammerStep > 0) return;
    clearHammerSequence();
    updateDocumentNonBlocking(auctionRef, {
      currentBid: auction.previousBidBeforeIncrease,
      previousBidBeforeIncrease: deleteField(),
      hammerStep: 0,
      lastUpdated: serverTimestamp()
    });
    setTimer(DEFAULT_TIMER);
    setIsTimerActive(true);
  };

  const handleHammerCall = () => {
    if (!auction || !auctionRef || auction.status !== 'bidding' || auction.hammerStep > 0) return;
    
    const runStep = (step: number) => {
        if (step > 3) {
            setIsTimerActive(false);
            playSound('sold');
            if (auction.currentBid >= MARQUEE_THRESHOLD) {
              confetti({ particleCount: 65, spread: 62, origin: { y: 0.62 }, colors: ['#ff69af', '#053469', '#f8e9d9'] });
            }
            
            const newHistory: ActionEvent[] = [...(auction.history || []), { 
                type: 'sold', 
                playerId: auction.currentPlayerId, 
                bid: auction.currentBid, 
                timestamp: new Date().toISOString() 
            }];

            updateDocumentNonBlocking(auctionRef, { 
                status: 'sold', 
                hammerStep: 4, 
                isSold: true, 
                history: newHistory,
                lastUpdated: serverTimestamp() 
            });
            return;
        }
        playSound('reveal');
        updateDocumentNonBlocking(auctionRef, { hammerStep: step, lastUpdated: serverTimestamp() });
        hammerTimeoutRef.current = setTimeout(() => runStep(step + 1), HAMMER_INTERVAL);
    };

    runStep(1);
  };

  const handleUnsold = () => {
    if (!auction || !auctionRef || !currentPlayer) return;
    setIsTimerActive(false);
    playSound('unsold');
    const newHistory: ActionEvent[] = [...(auction.history || []), { 
        type: 'unsold', 
        playerId: currentPlayer.id, 
        timestamp: new Date().toISOString() 
    }];
    updateDocumentNonBlocking(auctionRef, {
        status: 'unsold',
        isUnsold: true,
        history: newHistory,
        lastUpdated: serverTimestamp()
    });
  };

  const handleNextLot = () => {
    if (!auctionRef) return;
    updateDocumentNonBlocking(auctionRef, {
        currentPlayerId: "",
        status: 'idle',
        isSold: false,
        isUnsold: false,
        hammerStep: 0,
        lastUpdated: serverTimestamp()
    });
    handleDrawPlayer();
  };

  const handleUndo = () => {
    if (!auction || !auctionRef || auction.history.length === 0) return;
    const history = [...auction.history];
    const last = history.pop();
    
    const undrawn = [last!.playerId, ...(auction.undrawnIds || [])];

    updateDocumentNonBlocking(auctionRef, {
        status: 'bidding',
        hammerStep: 0,
        isSold: false,
        isUnsold: false,
        history,
        undrawnIds: undrawn,
        currentPlayerId: last?.playerId,
        currentBid: last?.bid || 0,
        lastUpdated: serverTimestamp()
    });
  };

  const hardResetAuction = () => {
    if (!auctionRef || !user || !set) return;
    if (confirm("Reset official session? This will clear all ledger entries and reshuffle assets.")) {
        setDocumentNonBlocking(auctionRef, {
            currentPlayerId: "",
            currentBid: 0,
            status: 'idle',
            hammerStep: 0,
            isSold: false,
            isUnsold: false,
            userId: user.uid,
            setId: set.id,
            lastUpdated: serverTimestamp(),
            history: [],
            undrawnIds: shuffleArray(set.players).map(p => p.id)
        }, { merge: true });
    }
  };

  if (isLoadingAuction || !auction) {
    return (
        <div className="fixed inset-0 flex flex-col items-center justify-center bg-background z-[200] vector-grid-bg">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="mt-4 text-foreground/40 font-headline uppercase tracking-[0.4em] text-[11px]">Syncing Floor Ledger</p>
        </div>
    );
  }

  const hammerSteps = ['Going Once', 'Going Twice', 'Final Call'];

  return (
    <div className="auction-host fixed inset-0 flex flex-col items-center bg-background select-none overflow-hidden h-screen text-foreground vector-grid-bg gpu-layer">
      {/* HUD Header */}
      <div className="auction-host-header w-full flex items-center justify-between px-8 h-20 z-[100] bg-card border-b-2 border-foreground shadow-sm">
        <div className="flex items-center gap-6">
            <h2 className="font-headline text-lg text-foreground tracking-[0.4em] uppercase font-black italic">
              MARGAZHI’27 · IPL AUCTION
            </h2>
            <div className="h-6 w-px bg-foreground/10" />
            <span className="text-[10px] font-black uppercase text-foreground/40 tracking-widest">{set.assetType === 'coach' ? 'COACHES' : 'PLAYERS'} · {set.name}</span>
        </div>
        <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setIsMuted(!isMuted)} className="h-10 w-10 border-2 border-foreground hover:bg-accent">
                {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </Button>
            <Button onClick={() => setIsHistoryOpen(!isHistoryOpen)} className={cn("h-10 px-8 uppercase tracking-widest text-[10px] font-black border-2 border-foreground transition-colors", isHistoryOpen ? "bg-primary text-primary-foreground" : "bg-transparent text-foreground hover:bg-accent")}>Ledger</Button>
            <div className="h-8 w-px bg-foreground/10 mx-2" />
            <Button variant="outline" size="icon" onClick={handleUndo} className="h-10 w-10 border-2 border-foreground hover:bg-accent"><Undo2 size={16} /></Button>
            <Button variant="outline" size="icon" onClick={hardResetAuction} className="h-10 w-10 border-2 border-foreground text-destructive hover:bg-destructive/5"><ListRestart size={16} /></Button>
            <Button variant="outline" size="icon" onClick={() => router.push('/')} className="h-10 w-10 border-2 border-foreground"><X size={18} /></Button>
        </div>
      </div>

      <div className="flex flex-1 w-full relative overflow-hidden">
        {/* Ledger Sidebar */}
        <AnimatePresence>
          {isHistoryOpen && (
              <motion.aside 
                initial={{ x: -400 }}
                animate={{ x: 0 }}
                exit={{ x: -400 }}
                className="auction-ledger w-[380px] bg-card border-r-2 border-foreground h-full p-8 z-[90] flex flex-col shadow-2xl"
              >
                  <h3 className="text-foreground font-headline uppercase tracking-[0.4em] text-[11px] font-black mb-8 border-b-2 border-foreground pb-4">
                    Transaction History
                  </h3>
                  <ScrollArea className="flex-1 -mr-4 pr-4">
                      <div className="space-y-4">
                          {auction.history.slice().reverse().map((p, i) => (
                              <div key={i} className="bg-card border-2 border-foreground p-5 transition-all hover:bg-accent/30 group">
                                  <div className="flex justify-between items-start mb-2">
                                    <span className={cn("text-[9px] font-black uppercase tracking-widest px-2 py-0.5", p.type === 'sold' ? "bg-primary text-white" : "bg-primary text-primary-foreground")}>{p.type === 'sold' ? 'SOLD' : 'UNSOLD'}</span>
                                    {p.bid && <span className="text-sm font-mono font-black">{p.bid}L</span>}
                                  </div>
                                  <p className="text-[12px] font-black text-foreground uppercase truncate tracking-tight mb-2">{set.players.find(pl => pl.id === p.playerId)?.playerName}</p>

                              </div>
                          ))}
                          {auction.history.length === 0 && (
                            <div className="text-center py-32 text-foreground/20 font-headline uppercase tracking-[0.4em] text-[10px]">Empty Ledger</div>
                          )}
                      </div>
                  </ScrollArea>
              </motion.aside>
          )}
        </AnimatePresence>

        <main className="auction-host-main flex-1 flex flex-col items-center justify-center p-8 relative z-10">
            <AnimatePresence mode="wait">
                {auction.status !== 'drawing' && currentPlayer ? (
                    <motion.div 
                      key={currentPlayer.id}
                      initial={{ opacity: 0, scale: 0.98 }} 
                      animate={{ opacity: 1, scale: 1 }} 
                      className="broadcast-auction-card w-full max-w-6xl aspect-[16/9] bg-card flex overflow-hidden relative"
                    >
                        {(auction.isSold || auction.isUnsold) && (
                            <motion.div
                              initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
                              animate={{ opacity: 1, backdropFilter: 'blur(14px)' }}
                              className="broadcast-result-overlay absolute inset-0 z-[110] flex flex-col items-center justify-center text-center"
                            >
                              <motion.div
                                initial={{ opacity: 0, scale: .62, rotate: -9, y: 36 }}
                                animate={{ opacity: 1, scale: 1, rotate: 0, y: 0 }}
                                transition={{ type: 'spring', stiffness: 170, damping: 17, delay: .08 }}
                                className={cn("broadcast-result-stamp", auction.isSold ? "is-sold" : "is-unsold")}
                              >
                                <span className="broadcast-result-kicker">{set.assetType === 'coach' ? 'COACHING AUCTION' : 'PLAYER AUCTION'} · MARGAZHI’27</span>
                                <h2>{auction.isSold ? 'SOLD' : 'UNSOLD'}</h2>
                                <p>{currentPlayer.playerName}</p>
                                {auction.isSold && <div className="broadcast-result-price"><small>FINAL BID</small><strong>₹{auction.currentBid}<em>LAKH</em></strong></div>}
                              </motion.div>
                            </motion.div>
                        )}

                        {auction.hammerStep > 0 && auction.hammerStep < 4 && !auction.isSold && (
                            <motion.div initial={{ y: -80 }} animate={{ y: 0 }} className="absolute top-0 left-0 w-full bg-primary py-4 flex justify-center z-[105] border-b-2 border-foreground">
                                <h2 className="text-3xl font-headline font-black uppercase tracking-[0.4em] text-white">
                                    {hammerSteps[auction.hammerStep - 1]}
                                </h2>
                            </motion.div>
                        )}

                        <div className="broadcast-asset-panel w-[48%] h-full p-8 flex flex-col items-center justify-center bg-accent/30">
                            <div className="broadcast-asset-frame w-full aspect-[3/4] relative bg-card overflow-hidden">
                                {currentPlayer.imageUrl ? (
                                  <Image src={currentPlayer.imageUrl} alt={currentPlayer.playerName} fill className="object-contain p-4" priority />
                                ) : (
                                  <div className="broadcast-monogram"><UserRound size={72}/><span>{currentPlayer.playerName.split(/\s+/).map(n=>n[0]).slice(0,2).join('').toUpperCase()}</span></div>
                                )}
                                <div className="absolute top-4 left-4">
                                  <Badge className="bg-primary text-primary-foreground font-black text-xs px-3 py-1 rounded-none uppercase tracking-widest">LOT #{currentPlayer.playerNumber}</Badge>
                                </div>
                            </div>
                        </div>

                        <div className="broadcast-asset-details flex-1 p-10 lg:p-14 flex flex-col justify-between h-full">
                            <div>
                                <h1 className="text-5xl lg:text-7xl font-headline font-black text-foreground tracking-tighter leading-none mb-10 italic text-wrap break-words">
                                  {currentPlayer.playerName}
                                </h1>
                                <div className="grid grid-cols-2 gap-8 mb-8">
                                    {(currentPlayer.assetType === 'coach' ? [
                                        { label: 'Coach tier', value: currentPlayer.coachTier || '—' },
                                        { label: 'Playing role', value: currentPlayer.previousPlayingRole || '—' },
                                        { label: 'League win rate', value: currentPlayer.aggregateWinPercent || '—' },
                                        { label: 'IPL titles', value: String(currentPlayer.championshipsWon || 0) },
                                        { label: 'Runner-up finishes', value: String(currentPlayer.runnerUpFinishes || 0) },
                                        { label: 'Normalised LPS', value: String(currentPlayer.averageNormalisedLps ?? '—') },
                                        { label: 'CVI index', value: String(currentPlayer.cvi || '—') },
                                        { label: 'Bonus points', value: String(currentPlayer.flatBonusPoints || 0) },
                                        { label: 'Multiplier', value: currentPlayer.multiplier || '—' },
                                        { label: 'League record', value: (currentPlayer.leagueStageWins || 0) + ' / ' + (currentPlayer.leagueStageMatches || 0) },
                                    ] : [
                                        { label: 'Role', value: currentPlayer.specialism || '—' },
                                        { label: 'Status', value: currentPlayer.cua || '—' },
                                        { label: 'Score', value: `${currentPlayer.points ?? 0} PTS` },
                                        { label: 'Country', value: currentPlayer.country || '—' },
                                    ]).map((s, i) => (
                                        <div key={i} className="border-l-2 border-foreground/10 pl-5">
                                            <span className="text-[9px] text-foreground/40 font-black uppercase tracking-[0.2em] block mb-1">{s.label}</span>
                                            <span className="text-2xl font-headline font-black text-foreground uppercase truncate block tracking-wide">{s.value}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            
                            <div className="broadcast-bid-panel bg-primary text-primary-foreground p-8 flex items-center justify-between relative overflow-hidden min-h-[160px] mt-auto">
                                <div className="flex-1 z-10">
                                    <span className="text-[10px] font-black uppercase tracking-[0.4em] block mb-2 text-white/50">Current Bid · ₹ Lakh</span>
                                    <div className="flex items-baseline gap-4">
                                        <motion.span 
                                          key={auction.currentBid}
                                          initial={{ scale: 1.1, opacity: 0 }}
                                          animate={{ scale: 1, opacity: 1 }}
                                          className="text-7xl lg:text-8xl font-mono font-black tracking-tighter leading-none"
                                        >
                                          {auction.currentBid}
                                        </motion.span>
                                        <span className="text-2xl lg:text-3xl font-headline font-black italic opacity-40 uppercase">₹ LAKH</span>
                                    </div>
                                    <div className="mt-3 text-sm lg:text-base font-black uppercase tracking-[0.2em] text-white/70">
                                      Next Bid · ₹{auction.currentBid + (auction.currentBid < 100 ? 5 : auction.currentBid < 200 ? 10 : auction.currentBid < 500 ? 20 : 50)} Lakh
                                    </div>
                                </div>

                                {isTimerActive && (
                                    <div className="bg-primary w-20 h-20 lg:w-24 lg:h-24 flex flex-col items-center justify-center border-4 border-white shadow-2xl ml-4 shrink-0">
                                        <span className={cn(
                                          "text-4xl lg:text-5xl font-mono font-black", 
                                          timer <= 5 ? "animate-pulse" : ""
                                        )}>
                                          {timer}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </motion.div>
                ) : (
                    <div className="flex flex-col items-center gap-12">
                        <div className="text-center">
                          <h1 className="text-8xl font-headline font-black text-foreground uppercase tracking-tighter italic">
                            Standby
                          </h1>
                          <p className="text-[11px] font-black uppercase tracking-[0.8em] text-foreground/30 mt-4">
                            {auction.undrawnIds?.length || 0} Lots Remaining in Ledger
                          </p>
                        </div>
                        <Button 
                          onClick={handleDrawPlayer} 
                          disabled={auction.status === 'drawing' || !auction.undrawnIds || auction.undrawnIds.length === 0} 
                          className="h-20 px-24 text-xl vector-button bg-primary text-primary-foreground hover:bg-primary/90 min-w-[320px]"
                        >
                          {auction.status === 'drawing' ? 'Syncing...' : auction.undrawnIds?.length ? 'Initiate Draw' : 'Roster Complete'}
                        </Button>
                    </div>
                )}
            </AnimatePresence>
        </main>
      </div>

      {/* Control Footer */}
      <footer className="auction-host-controls w-full bg-card border-t-2 border-foreground p-6 z-[100] shadow-2xl">
        <div className="max-w-6xl mx-auto flex gap-6">
            {currentPlayer && !auction.isSold && !auction.isUnsold ? (
                <>
                    <Button 
                      onClick={handleIncreaseBid} 
                      className="h-16 flex-1 text-xl vector-button bg-primary text-white hover:bg-primary/90"
                    >
                      Increase Bid
                    </Button>
                    <Button
                      onClick={handleUndoBidIncrease}
                      disabled={auction.previousBidBeforeIncrease == null || auction.hammerStep > 0}
                      variant="outline"
                      className="h-16 px-6 text-base vector-button border-amber-500/40 text-amber-600 hover:bg-amber-500/10"
                    >
                      <Undo2 className="mr-2 h-5 w-5" /> Undo Bid
                    </Button>
                    <Button 
                      onClick={handleHammerCall} 
                      disabled={auction.hammerStep > 0} 
                      className={cn(
                        "h-16 px-16 text-xl vector-button",
                        auction.hammerStep > 0 ? "bg-accent text-foreground/30" : "bg-primary text-primary-foreground"
                      )}
                    >
                        {auction.hammerStep === 0 ? 'Hammer' : hammerSteps[auction.hammerStep-1]}
                    </Button>
                    <Button 
                      onClick={handleUnsold} 
                      variant="outline" 
                      className="h-16 px-10 text-xl vector-button border-destructive/20 text-destructive hover:bg-destructive/5"
                    >
                      Unsold
                    </Button>
                </>
            ) : auction.isSold ? (
              <div className="flex items-center gap-4 w-full">
                  <div className="flex-1 text-center py-4 bg-accent/20 border-2 border-foreground font-headline font-black uppercase tracking-widest text-[12px] italic">
                      Lot Finalized: {auction.currentBid} LAKH
                  </div>
                  <Button onClick={handleNextLot} className="h-16 px-12 text-sm vector-button bg-primary text-primary-foreground">
                      Next Lot <ArrowRight className="ml-3 h-5 w-5" />
                  </Button>
              </div>
            ) : (
                <Button 
                  onClick={handleDrawPlayer} 
                  disabled={auction.status === 'drawing' || !auction.undrawnIds || auction.undrawnIds.length === 0} 
                  className="h-16 w-full text-xl vector-button bg-primary text-primary-foreground"
                >
                    {auction.status === 'drawing' ? 'Syncing...' : auction.undrawnIds?.length ? `Draw Next Lot (${auction.undrawnIds.length} Left)` : 'Session Complete'}
                </Button>
            )}
        </div>
      </footer>
    </div>
  );
}
