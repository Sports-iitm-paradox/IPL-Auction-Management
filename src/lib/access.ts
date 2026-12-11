import type { User } from 'firebase/auth';

export const AUTHORIZED_STAFF_EMAILS = [
  'sports@iitmparadox.org',
  'auctio-ace@iitmparadox.org',
] as const;

/** Client-side affordance only; Firestore rules enforce the same identities server-side. */
export function isAuctionStaff(user: User | null | undefined): boolean {
  const email = user?.email?.trim().toLowerCase();
  return !!email && AUTHORIZED_STAFF_EMAILS.includes(email as (typeof AUTHORIZED_STAFF_EMAILS)[number]);
}
