'use client';

import Link from 'next/link';
import { CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowUpRight, Gavel, Users, ShieldCheck, Plus, Database, ChevronRight, ContactRound } from 'lucide-react';
import { PlayerSet } from '@/lib/player-data';
import { COACH_CATALOGUE } from '@/lib/coach-catalogue';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query } from 'firebase/firestore';
import { isAuctionStaff } from '@/lib/access';

export default function Home() {
  const { user, isUserLoading } = useUser();
  const isStaff = isAuctionStaff(user);
  const firestore = useFirestore();
  const setsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'sets')) : null, [firestore]);
  const { data: sets, isLoading: isLoadingSets } = useCollection<PlayerSet>(setsQuery);
  const loading = isUserLoading || isLoadingSets;
  const playerSets = (sets || []).filter(set => set.assetType !== 'coach').sort((a,b)=>(a.order||0)-(b.order||0));
  const coachCount = COACH_CATALOGUE.length;
  const coachSetCard = <article className="set-tile set-tile-coaches" key="coach-set-43">
    <div className="set-tile-top"><span className="round-index">43</span><span className="set-status"><span className="status-dot"/> OFFICIAL POOL</span></div>
    <div className="set-tile-main"><span className="section-kicker">SET 43 · COACHES</span><CardTitle>Head Coaches</CardTitle><div className="player-count"><ContactRound size={16}/><strong>{coachCount}</strong><span>coaches in the official pool</span></div><p className="coach-set-caption">CVI · tiers · reserve prices · scoring bonuses</p></div>
    <div className="set-tile-bottom"><span>COACHES SET · 43</span><Link aria-label="Open Coaches Set 43" href={isStaff ? '/auction/present/coach-set-43' : '/live/coach-set-43'}><ArrowUpRight size={19}/></Link></div>
  </article>;

  return (
    <div className="auction-home">
      <section className="home-hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="live-dot" /> OFFICIAL AUCTION FLOOR <span className="eyebrow-year">M’27 / IPL</span></div>
          <h1>Build your<br/><em>winning XI.</em></h1>
          <p className="hero-sub">The official IPL Auction Showdown experience for Margazhi’27. Explore the player pool and head-coach catalogue, follow auction lots, and watch each franchise build its team.</p>
          <div className="hero-actions">
            {isStaff ? <Button asChild className="primary-cta"><Link href="/sets/create"><Plus size={17}/> Create auction set</Link></Button> : <Button asChild className="primary-cta"><Link href="/players">Explore player pool <ArrowUpRight size={17}/></Link></Button>}
            <Button variant="outline" asChild className="secondary-cta"><Link href="/squads">Franchise overview <ChevronRight size={17}/></Link></Button>
          </div>
          <div className="hero-trustline"><span>42 PLAYER SETS</span><i/> <span>01 COACHES SET</span><i/> <span>ONE ₹80 CR PURSE</span></div>
        </div>
        <aside className="hero-workflow" aria-label="Auction workflow">
          <span className="workflow-label">THE AUCTION FORMAT</span>
          <ol>
            <li><span>01</span><div><b>Discover the pool</b><small>Player lots and 22 official head coaches</small></div></li>
            <li><span>02</span><div><b>Build the franchise</b><small>Budget, roster balance and tactical value</small></div></li>
            <li><span>03</span><div><b>Follow the hammer</b><small>Live auction floor and public presentation</small></div></li>
          </ol>
          <div className="workflow-footer">PARADOX IN MARGAZHI’27 <i/> IPL AUCTION SHOWDOWN</div>
        </aside>
      </section>

      <section className="quick-stats" aria-label="Portal overview">
        <div><span className="stat-label">PLAYER ROUNDS</span><strong>{loading ? '—' : String(playerSets.length).padStart(2,'0')}</strong><span className="stat-foot">Published player sets</span></div>
        <div><span className="stat-label">COACH POOL</span><strong>{coachCount.toString().padStart(2,'0')}</strong><span className="stat-foot">Official head coaches · Set 43</span></div>
        <div><span className="stat-label">ACCESS</span><strong>{isStaff ? 'STAFF' : 'PUBLIC'}</strong><span className="stat-foot">{isStaff ? 'Authorized operations' : 'Browse without sign-in'}</span></div>
      </section>

      <section className="sets-section">
        <div className="section-heading">
          <div><span className="section-kicker">THE AUCTION CATALOGUE</span><h2>Sets &amp; pools</h2><p>Player rounds and the dedicated coaches set, together on the auction floor.</p></div>
          {isStaff && <Link className="text-link" href="/import"><Database size={15}/> Manage catalogues <ArrowUpRight size={15}/></Link>}
        </div>
        {loading ? <div className="sets-grid">{[1,2,3].map(i=><div className="set-skeleton" key={i}/>)}{coachSetCard}</div> :
          <div className="sets-grid">
            {playerSets.map((set,i)=><article key={set.id} className="set-tile">
              <div className="set-tile-top"><span className="round-index">{String(i+1).padStart(2,'0')}</span><span className="set-status"><span className="status-dot"/> PLAYER POOL</span></div>
              <div className="set-tile-main"><span className="section-kicker">PLAYER ROUND</span><CardTitle>{set.name}</CardTitle><div className="player-count"><Users size={16}/><strong>{set.players?.length ?? 0}</strong><span>players in this set</span></div></div>
              <div className="set-tile-bottom"><span>{isStaff ? 'HOST AUCTION' : 'PUBLIC PRESENTATION'} · PLAYERS</span><Link aria-label={`Open ${set.name}`} href={isStaff ? `/auction/present/${set.id}` : `/live/${set.id}`}><ArrowUpRight size={19}/></Link></div>
            </article>)}
            {coachSetCard}
          </div>
        }
        {!loading && playerSets.length === 0 && <div className="empty-floor"><div className="empty-icon"><Gavel size={24}/></div><div><h3>Player rounds are being prepared.</h3><p>The official Coaches Set 43 is available above. Published player rounds will appear here.</p></div>{isStaff && <Button asChild className="primary-cta"><Link href="/import">Import player catalogue <ArrowUpRight size={16}/></Link></Button>}</div>}
      </section>
      <section className="home-bottom-links">
        <Link href="/squads"><span className="bottom-link-icon"><ShieldCheck size={19}/></span><span><b>Franchise standings</b><small>Budgets, rosters and squad summaries</small></span><ArrowUpRight size={17}/></Link>
        <Link href="/rulebook"><span className="bottom-link-icon"><Gavel size={19}/></span><span><b>Official event rules</b><small>Eligibility, auction protocol and scoring</small></span><ArrowUpRight size={17}/></Link>
        <Link href="/players"><span className="bottom-link-icon"><Users size={19}/></span><span><b>Player catalogue</b><small>208 player records across 42 sets</small></span><ArrowUpRight size={17}/></Link>
        <Link href="/coaches"><span className="bottom-link-icon"><ContactRound size={19}/></span><span><b>Coaches · Set 43</b><small>22 coaches, tiers and CVI metrics</small></span><ArrowUpRight size={17}/></Link>
      </section>
    </div>
  );
}
