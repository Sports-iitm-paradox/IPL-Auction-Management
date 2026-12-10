'use client';

import { notFound, useParams } from 'next/navigation';
import { PlayerSet } from '@/lib/player-data';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc, DocumentReference } from 'firebase/firestore';
import FullScreenView from '@/components/FullScreenView';
import { COACHES_SET_43 } from '@/lib/coach-catalogue';
import { Loader2 } from 'lucide-react';
import { isAuctionStaff } from '@/lib/access';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function PresentPage() {
  const params = useParams();
  const slug = params.slug;

  const { user, isUserLoading } = useUser();
  const isStaff = isAuctionStaff(user);
  const firestore = useFirestore();

  const setRef = useMemoFirebase(() => {
    if (!firestore || typeof slug !== 'string' || slug === COACHES_SET_43.id) return null;
    return doc(firestore, 'sets', slug) as DocumentReference<PlayerSet>;
  }, [firestore, slug]);

  const { data: firestoreSet, isLoading: isLoadingSet } = useDoc<PlayerSet>(setRef);
  const set = slug === COACHES_SET_43.id ? COACHES_SET_43 : firestoreSet;

  const isLoading = isLoadingSet || isUserLoading;

  if (isLoading) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-background z-[100] vector-grid-bg">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-foreground/40 font-headline uppercase tracking-[0.5em] text-[11px]">Syncing Floor Session</p>
      </div>
    );
  }

  // Only trigger 404 if loading finished and no set was returned for a valid ref
  if (!set && !isLoadingSet && setRef) {
    notFound();
    return null;
  }

  if (!isStaff) return <div className="mx-auto max-w-xl py-24 px-5 text-center"><h1 className="text-3xl font-semibold">Host access restricted</h1><p className="mt-3 text-muted-foreground">Only the authorized Margazhi’27 staff account can operate auction controls.</p><Button asChild className="mt-6"><Link href="/login">Staff sign in</Link></Button></div>;
  if (!set || !user) return null;

  return <FullScreenView set={set} />;
}