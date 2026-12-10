'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { isAuctionStaff } from '@/lib/access';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { ContactRound, Search, Trophy, Gavel, ArrowUpRight } from 'lucide-react';
import { COACH_CATALOGUE } from '@/lib/coach-catalogue';

export default function CoachesPage() {
  const { user } = useUser();
  const isStaff = isAuctionStaff(user);
  const [search, setSearch] = useState('');
  const coaches = COACH_CATALOGUE;
  const filtered = useMemo(() => coaches.filter(c => `${c.playerName} ${c.coachTier} ${c.previousPlayingRole}`.toLowerCase().includes(search.toLowerCase())).sort((a,b)=>a.playerNumber-b.playerNumber), [search]);
  const tiers = new Set(coaches.map(c => c.coachTier).filter(Boolean)).size;
  return <div className="coach-workspace">
    <header className="coach-page-heading"><div><span className="ops-eyebrow">CATALOGUE / COACHING POOL</span><h1>Coach catalogue</h1><p>The official Margazhi’27 Coaches Set 43. Browse CVI, tier, league-stage records and reserve values; staff can curate auction lots.</p></div><span className="ops-heading-tag"><ContactRound size={15}/> SET 43 · 22 COACHES</span></header>
    <div className="coach-summary"><div><span>REGISTERED COACHES</span><strong>{coaches.length}</strong></div><div><span>COACH TIERS</span><strong>{tiers}</strong></div><div><span>BASE VALUE RANGE</span><strong>{coaches?.length?`₹${Math.min(...coaches.map(c=>c.reservePrice||0))}–${Math.max(...coaches.map(c=>c.reservePrice||0))}L`:'—'}</strong></div></div>
    <Card className="coach-directory-card"><CardContent className="p-0">
      <div className="coach-directory-toolbar"><div><h2>Coaching roster</h2><p>{filtered.length} records {search ? 'matching filter' : 'in catalogue'}</p></div><div className="coach-search"><Search size={16}/><Input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, tier or role"/></div></div>
      {filtered.length ? <div className="overflow-x-auto"><table className="coach-table"><thead><tr><th>Lot</th><th>Head coach</th><th>Tier</th><th>Playing role</th><th>Win rate</th><th>Titles</th><th>Runner-up</th><th>Norm. LPS</th><th>CVI</th><th>Base price</th></tr></thead><tbody>{filtered.map(c=><tr key={c.id}><td className="lot">#{String(c.playerNumber).padStart(2,'0')}</td><td><strong>{c.playerName}</strong><small>{c.eligibleSeasons} eligible seasons · {c.leagueStageMatches} matches</small></td><td><span className="coach-tier">{c.coachTier}</span></td><td>{c.previousPlayingRole||'—'}</td><td className="metric">{c.aggregateWinPercent||'—'}</td><td className="metric">{c.championshipsWon||0}</td><td className="metric">{c.runnerUpFinishes||0}</td><td className="metric">{c.averageNormalisedLps??'—'}</td><td className="metric">{c.cvi??'—'}</td><td className="price">₹{c.reservePrice??0}L</td></tr>)}</tbody></table></div> : <div className="coach-empty"><ContactRound size={28}/><h3>No matching coaches</h3><p>Try another name, tier or playing role.</p></div>}
    </CardContent></Card>
    <div className="coach-bottom-note"><Trophy size={16}/><span>Coach auction sets are separated from player sets. Authorized staff can use Set Builder to curate a tier or custom lot group.</span>{isStaff && <div className="coach-actions"><Button asChild><Link href="/auction/present/coach-set-43"><Gavel size={15}/> Host official Set 43</Link></Button><Button variant="outline" asChild><Link href="/sets/create">Build custom set <ArrowUpRight size={15}/></Link></Button></div>}</div>
  </div>;
}
