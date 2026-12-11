'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Users } from 'lucide-react';
import { OFFICIAL_PLAYER_CATALOGUE } from '@/lib/player-catalogue';

export default function PlayersPage() {
  const [search, setSearch] = useState('');
  const players = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return OFFICIAL_PLAYER_CATALOGUE;
    return OFFICIAL_PLAYER_CATALOGUE.filter((p) =>
      [p.playerName, p.country, p.specialism, p.cua, p.catalogueSet, String(p.playerNumber)]
        .some((v) => String(v ?? '').toLowerCase().includes(term))
    );
  }, [search]);

  return (
    <main className="player-workspace w-full mx-auto space-y-6 px-3 sm:px-6 lg:px-8">
      <div className="ops-page-heading">
        <div>
          <span className="ops-eyebrow">OFFICIAL MARGAZHI’27 CATALOGUE</span>
          <h1>Player directory</h1>
          <p>The canonical player pool bundled from the official CSV. Legacy Firestore player records are not used.</p>
        </div>
        <div className="ops-heading-tag"><Users size={16}/> {OFFICIAL_PLAYER_CATALOGUE.length} PLAYERS</div>
      </div>

      <Card className="player-roster-panel bg-card/90 backdrop-blur-md overflow-hidden w-full">
        <CardHeader className="player-panel-header">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <CardTitle className="page-card-title text-xl sm:text-2xl font-serif">Player catalogue</CardTitle>
              <CardDescription>Official list · {players.length} matching players</CardDescription>
            </div>
            <div className="relative w-full md:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, country, role, set…" className="pl-9" aria-label="Search players" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="player-roster-content p-0">
          <div className="w-full overflow-x-auto">
            <Table className="w-full min-w-[1050px]">
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-[72px] text-center">#</TableHead>
                  <TableHead className="min-w-[280px]">Player</TableHead>
                  <TableHead>Country</TableHead>
                  <TableHead>Specialism</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Reserve</TableHead>
                  <TableHead className="text-right">Points</TableHead>
                  <TableHead>Set</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {players.map((player) => (
                  <TableRow key={player.id}>
                    <TableCell className="font-mono text-muted-foreground text-center">{player.playerNumber}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3 min-w-[250px]">
                        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-border bg-muted">
                          {player.imageUrl ? <Image src={player.imageUrl} alt={player.playerName} fill sizes="44px" className="object-cover" /> : <span className="flex h-full w-full items-center justify-center text-xs font-semibold">{player.firstName?.[0]}{player.surname?.[0]}</span>}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-semibold text-foreground">{player.playerName}</span>
                          <span className="text-xs text-muted-foreground">{player.auctionInsight || 'Official catalogue entry'}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{player.country}</TableCell>
                    <TableCell>{player.specialism}</TableCell>
                    <TableCell>{player.cua}</TableCell>
                    <TableCell className="text-right font-mono tabular-nums">{player.reservePrice}L</TableCell>
                    <TableCell className="text-right font-mono tabular-nums">{player.points}</TableCell>
                    <TableCell className="whitespace-nowrap">{player.catalogueSet || player.setNumber}</TableCell>
                  </TableRow>
                ))}
                {!players.length && <TableRow><TableCell colSpan={8} className="py-16 text-center text-muted-foreground">No players match your search.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
