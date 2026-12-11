'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { AuctionAsset, AuctionAssetType, Coach, Player, PlayerSet } from '@/lib/player-data';
import { Checkbox } from '@/components/ui/checkbox';
import { ArrowLeft, Users, PlusCircle, ContactRound, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useUser, useFirestore, useCollection, addDocumentNonBlocking, useMemoFirebase } from '@/firebase';
import { collection, query } from 'firebase/firestore';
import { isAuctionStaff } from '@/lib/access';
import { COACH_CATALOGUE } from '@/lib/coach-catalogue';

export default function CreateSetPage() {
  const [assetType, setAssetType] = useState<AuctionAssetType>('player');
  const [selectedAssets, setSelectedAssets] = useState<AuctionAsset[]>([]);
  const [setName, setSetName] = useState('');
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useUser();
  const isStaff = isAuctionStaff(user);
  const firestore = useFirestore();

  const assetsQuery = useMemoFirebase(() => firestore && assetType === 'player' ? query(collection(firestore, 'players')) : null, [firestore, assetType]);
  const { data: playerAssets, isLoading: isLoadingPlayers } = useCollection<AuctionAsset>(assetsQuery);
  const assets: AuctionAsset[] | undefined = assetType === 'coach' ? COACH_CATALOGUE : (playerAssets ?? undefined);
  const isLoadingAssets = assetType === 'player' && isLoadingPlayers;

  const setsCollection = useMemoFirebase(() => firestore ? collection(firestore, 'sets') : null, [firestore]);

  const chooseType = (next: AuctionAssetType) => {
    if (next === assetType) return;
    setAssetType(next);
    setSelectedAssets([]);
    setSetName('');
  };

  const toggleAsset = (asset: AuctionAsset, checked: boolean) => {
    setSelectedAssets(prev => checked ? (prev.some(x => x.id === asset.id) ? prev : [...prev, asset]) : prev.filter(x => x.id !== asset.id));
  };

  const handleCreateSet = () => {
    if (!setName.trim()) return toast({ title: 'Set name is required.', variant: 'destructive' });
    if (!selectedAssets.length) return toast({ title: `Select at least one ${assetType}.`, variant: 'destructive' });
    if (!isStaff || !user || !setsCollection) return;
    const newSet: Partial<PlayerSet> = {
      name: setName.trim(), players: selectedAssets, assetType, userId: user.uid, order: Date.now(),
    };
    addDocumentNonBlocking(setsCollection, newSet);
    toast({ title: 'Auction set created', description: `${setName} · ${selectedAssets.length} ${assetType === 'coach' ? 'coaches' : 'players'}` });
    router.push('/');
  };

  if (!isStaff) return <div className="mx-auto max-w-xl py-24 px-5 text-center"><h1 className="text-3xl font-semibold">Staff access required</h1><p className="mt-3 text-muted-foreground">Creating or changing auction rounds is restricted to {`sports@iitmparadox.org`}. Public browsing remains open.</p><Button asChild className="mt-6"><Link href="/login">Sign in as authorized staff</Link></Button><Button asChild variant="outline" className="mt-3 ml-2"><Link href="/">Return to auction floor</Link></Button></div>;

  return (
    <div className="set-workbench w-full max-w-6xl mx-auto space-y-8">
      <div className="ops-page-heading"><div><span className="ops-eyebrow">AUCTION OPERATIONS / ROUND DESIGN</span><h1>Set builder</h1><p>Create a player or coaching auction round and curate its lot list.</p></div><div className="ops-heading-tag"><Users size={16}/> ASSET CURATION</div></div>
      <Button variant="outline" asChild className="mb-4"><Link href="/"><ArrowLeft className="mr-2" /> Back to auction floor</Link></Button>
      <div className="asset-type-switch" role="group" aria-label="Auction asset type">
        <button type="button" className={assetType === 'player' ? 'active' : ''} onClick={() => chooseType('player')}><UserRound size={17}/> Player set <span>208 catalogue entries</span></button>
        <button type="button" className={assetType === 'coach' ? 'active' : ''} onClick={() => chooseType('coach')}><ContactRound size={17}/> Coaches set <span>22 catalogue entries</span></button>
      </div>
      <Card className="set-composer-card">
        <CardHeader className="set-composer-header">
          <CardTitle className="set-composer-title">{assetType === 'coach' ? 'Build a coaches auction set' : 'Build a players auction set'}</CardTitle>
          <CardDescription>Give this round a clear name, then select the lots to include.</CardDescription>
        </CardHeader>
        <CardContent className="set-composer-content space-y-6">
          <div className="space-y-2"><Label htmlFor="set-name">Auction set name</Label><Input id="set-name" placeholder={assetType === 'coach' ? 'e.g. Head Coaches · Tier 1' : 'e.g. Marquee Players · Round 1'} value={setName} onChange={e => setSetName(e.target.value)} /></div>
          <div className="space-y-2">
            <Label>Select {assetType === 'coach' ? 'coaches' : 'players'}</Label>
            {isLoadingAssets && <Card><CardContent className="p-4"><div className="h-40 animate-pulse rounded-md bg-muted" /></CardContent></Card>}
            {!isLoadingAssets && assets?.length ? (
              <Card><CardContent className="player-selection-list p-4 max-h-[480px] overflow-y-auto">
                <ul className="space-y-2">
                  {assets.map(asset => <li key={asset.id} className="asset-select-row">
                    <Checkbox checked={selectedAssets.some(x => x.id === asset.id)} onCheckedChange={checked => toggleAsset(asset, checked === true)} id={`asset-${asset.id}`} />
                    <span className="font-mono text-muted-foreground w-10 text-center">#{asset.playerNumber}</span>
                    <label htmlFor={`asset-${asset.id}`} className="font-medium cursor-pointer flex-1"><span>{asset.playerName}</span><small>{assetType === 'coach' ? `${(asset as Coach).coachTier || 'Coach'} · ${(asset as Coach).previousPlayingRole || ''}` : `${(asset as Player).specialism || 'Player'} · ${(asset as Player).country || ''}`}</small></label>
                    <span className="asset-select-price">₹{asset.reservePrice ?? 0}L</span>
                  </li>)}
                </ul>
              </CardContent></Card>
            ) : !isLoadingAssets ? (
              <div className="text-center py-10 border-2 border-dashed rounded-lg"><Users className="mx-auto h-12 w-12 text-muted-foreground" /><h3 className="mt-4 text-lg font-medium">No {assetType === 'coach' ? 'coach records available' : 'player catalogue imported'}</h3><p className="mt-1 text-sm text-muted-foreground">{assetType === 'coach' ? 'The embedded coach catalogue could not be loaded. Check src/lib/coach-catalogue.ts.' : 'Import the official player CSV or upload your prepared catalogue to continue.'}</p>{assetType === 'player' && <div className="mt-6"><Button asChild><Link href="/import"><PlusCircle className="mr-2" /> Open Import Centre</Link></Button></div>}</div>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground font-medium">{selectedAssets.length} {assetType === 'coach' ? 'coach' : 'player'} lot(s) selected.</p>
        </CardContent>
        <CardFooter className="set-composer-footer"><Button onClick={handleCreateSet} className="ml-auto" disabled={!setsCollection}>Create {assetType === 'coach' ? 'Coaches' : 'Players'} Set</Button></CardFooter>
      </Card>
    </div>
  );
}
