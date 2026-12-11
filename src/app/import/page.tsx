'use client';

import { useState } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { collection, writeBatch, doc, getDocs, query } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Upload, Loader2, UserRound, Database, FileSpreadsheet, ContactRound } from 'lucide-react';
import Papa from 'papaparse';
import { isAuctionStaff } from '@/lib/access';
import Link from 'next/link';

type Row = Record<string, string>;
type Operation = { kind: 'delete'; ref: any } | { kind: 'set'; ref: any; data: any };

export default function ImportPage() {
  const { user } = useUser();
  const isStaff = isAuctionStaff(user);
  const firestore = useFirestore();
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastImport, setLastImport] = useState('');

  const parseCatalogue = (text: string): Row[] => {
    const parsed = Papa.parse<string[]>(text, { header: false, skipEmptyLines: 'greedy' });
    const rows = (parsed.data || []).filter(row => Array.isArray(row) && row.some(cell => String(cell ?? '').trim()));
    const headerIndex = rows.findIndex(row => row.some(cell => String(cell ?? '').trim() === 'List Sr.No.'));
    if (headerIndex < 0) throw new Error('Could not find the catalogue header row. Expected “List Sr.No.”.');
    const headers = rows[headerIndex].map(cell => String(cell ?? '').replace(/^\\ufeff/, '').trim());
    return rows.slice(headerIndex + 1).map(row => {
      const result: Row = {};
      headers.forEach((header, index) => { if (header) result[header] = String(row[index] ?? '').trim(); });
      return result;
    }).filter(row => Object.values(row).some(Boolean));
  };

  // Resolve CSV headers case-insensitively and tolerate punctuation/spacing variants.
  const field = (row: Row, ...names: string[]) => {
    const normalize = (value: string) => value.toLowerCase().replace(/\\ufeff/g, '').replace(/[^a-z0-9]/g, '');
    const wanted = new Set(names.map(normalize));
    const key = Object.keys(row).find(header => wanted.has(normalize(header)));
    return key ? String(row[key] ?? '').trim() : '';
  };

  const num = (value: unknown, fallback = 0) => {
    const parsed = Number(String(value ?? '').replace(/[₹,\s]/g, '').replace(/%|x/gi, ''));
    return Number.isFinite(parsed) ? parsed : fallback;
  };
  const importText = async (text: string, label: string) => {
    if (!isStaff || !user || !firestore) throw new Error('Only sports@iitmparadox.org is authorized to import catalogue data.');
    const rows = parseCatalogue(text);
    if (!rows.length) throw new Error('No catalogue records were found.');
    if (!window.confirm(`Replace the current player catalogue and player auction sets with ${rows.length} records from ${label}? Coach data and coach sets will be preserved.`)) return;

    const assetCollection = collection(firestore, 'players');
    const setsCollection = collection(firestore, 'sets');
    const existingAssets = await getDocs(query(assetCollection));
    const existingSets = await getDocs(query(setsCollection));
    const operations: Operation[] = [];
    existingAssets.forEach(snapshot => operations.push({ kind: 'delete', ref: snapshot.ref }));
    existingSets.forEach(snapshot => {
      const existingType = snapshot.data().assetType || 'player'; // legacy sets are player sets
      if (existingType === 'player') operations.push({ kind: 'delete', ref: snapshot.ref });
    });

    const assets: any[] = [];
    const setBuckets = new Map<string, { name: string; order: number; items: any[] }>();
    for (const row of rows) {
      const firstName = row['First Name'] || '';
      const surname = row['Surname'] || '';
      const playerName = `${firstName} ${surname}`.trim();
      if (!playerName) continue;
      const serial = Math.max(1, Math.trunc(num(row['List Sr.No.'], assets.length + 1)));
      const assetRef = doc(assetCollection, `catalogue-player-${String(serial).padStart(4, '0')}`);
      const asset = {
        id: assetRef.id, assetType: 'player', playerName, firstName, surname,
        playerNumber: serial, userId: user.uid, country: row['Country'] || '',
        specialism: row['Specialism'] || '', cua: row['C/U/A'] || '',
        reservePrice: num(field(row, 'Reserve Price Rs Lakh', 'Reserve Price')),
        points: num(field(row, 'Points')),
        auctionInsight: field(row, 'Auction Insight', 'Auction Insights', 'Scouting Insight'),
        imageUrl: field(row, 'Image URL', 'Image Url', 'Player Image URL', 'Player Image', 'Photo URL', 'Image'),
        setNumber: num(field(row, 'Set No.')), catalogueSet: field(row, 'Set'),
        source: 'official-catalogue',
      };
      assets.push(asset);
      operations.push({ kind: 'set', ref: assetRef, data: asset });
      const bucketKey = row['Set'] || `Set ${row['Set No.'] || serial}`;
      const bucket = setBuckets.get(bucketKey) || { name: bucketKey, order: num(row['Set No.'], serial), items: [] };
      bucket.items.push(asset); setBuckets.set(bucketKey, bucket);
    }
    if (!assets.length) throw new Error('Rows were detected, but none had valid asset names.');

    for (const bucket of setBuckets.values()) {
      const setRef = doc(setsCollection);
      operations.push({ kind: 'set', ref: setRef, data: {
        id: setRef.id, name: bucket.name, players: bucket.items, assetType: 'player',
        userId: user.uid, order: bucket.order, source: 'official-catalogue',
      }});
    }

    // Collapse same-path delete+set pairs: catalogue document IDs are stable between imports.
    const uniqueOperations = Array.from(new Map(operations.map(op => [op.ref.path, op] as const)).values());
    for (let i = 0; i < uniqueOperations.length; i += 400) {
      const batch = writeBatch(firestore);
      uniqueOperations.slice(i, i + 400).forEach(op => op.kind === 'delete' ? batch.delete(op.ref) : batch.set(op.ref, op.data));
      await batch.commit();
    }
    setLastImport(`${assets.length} players · ${setBuckets.size} generated sets`);
    toast({ title: 'Catalogue imported', description: `${assets.length} records and ${setBuckets.size} sets are ready.` });
  };

  const processFile = async () => {
    if (!file) return toast({ title: 'Choose a CSV file first.', variant: 'destructive' });
    setIsProcessing(true);
    try { await importText(await file.text(), file.name); }
    catch (error: any) { toast({ title: 'Import failed', description: error?.message || 'Unknown error', variant: 'destructive' }); }
    finally { setIsProcessing(false); }
  };

  const loadOfficial = async () => {
    setIsProcessing(true);
    try {
      const response = await fetch('/catalogues/player-catalogue.csv');
      if (!response.ok) throw new Error('The bundled official player catalogue could not be loaded.');
      await importText(await response.text(), 'Margazhi’27 official player catalogue');
      setFile(null);
    } catch (error: any) { toast({ title: 'Import failed', description: error?.message || 'Unknown error', variant: 'destructive' }); }
    finally { setIsProcessing(false); }
  };

  if (!isStaff) return <div className="mx-auto max-w-xl py-24 px-5 text-center"><h1 className="text-3xl font-semibold">Staff access required</h1><p className="mt-3 text-muted-foreground">Player catalogue imports are restricted to {`sports@iitmparadox.org`}.</p><Button asChild className="mt-6"><Link href="/login">Staff sign in</Link></Button></div>;
  return (
    <div className="import-workspace w-full max-w-5xl mx-auto">
      <div className="ops-page-heading"><div><span className="ops-eyebrow">DATA OPERATIONS / CATALOGUE</span><h1>Import centre</h1><p>Refresh the player catalogue. The 22-coach catalogue is embedded in the release and does not require Firestore.</p></div><div className="ops-heading-tag"><Database size={16}/> CSV INGESTION</div></div>
      <div className="asset-type-switch" role="group" aria-label="Catalogue type">
        <button type="button" className="active" aria-current="true"><UserRound size={17}/> Players <span>208 source records</span></button>
        <span className="opacity-70 text-sm"><ContactRound size={16}/> Coaches · 22 bundled in source</span>
      </div>
      <Card className="import-card ornate-border">
        <CardHeader className="import-card-header">
          <CardTitle className="import-card-title flex items-center text-primary font-serif"><FileSpreadsheet className="mr-2" /> Player catalogue</CardTitle>
          <CardDescription><strong>Player catalogue only.</strong> Existing player records and generated player sets are replaced. Coach catalogue and coach auction sets are preserved.</CardDescription>
        </CardHeader>
        <CardContent className="import-card-content space-y-5">
          <div className="catalogue-import-callout"><span>OFFICIAL MARGAZHI’27 DATA</span><p>The player catalogue can be imported from CSV. Coach data is bundled locally in this release and is not stored in Firestore.</p><Button onClick={loadOfficial} disabled={isProcessing} className="w-full">{isProcessing ? <Loader2 className="mr-2 animate-spin"/> : <Database className="mr-2"/>} Import official player catalogue</Button></div>
          <div className="space-y-2"><label className="text-sm font-semibold" htmlFor="catalogue-csv">Or upload a catalogue CSV</label><Input id="catalogue-csv" type="file" accept=".csv,text/csv" onChange={e => setFile(e.target.files?.[0] || null)} disabled={isProcessing} /><p className="text-xs text-muted-foreground">{file ? `Selected: ${file.name}` : `Expected: List Sr.No., Set No., Set, First Name, Surname, Reserve Price Rs Lakh…`}</p></div>
          <Button onClick={processFile} disabled={!file || isProcessing} className="w-full h-12">{isProcessing ? <Loader2 className="mr-2 animate-spin"/> : <Upload className="mr-2"/>} Import uploaded CSV</Button>
          {lastImport && <div className="import-success"><span>Last completed import</span><strong>{lastImport}</strong></div>}
        </CardContent>
      </Card>
    </div>
  );
}
