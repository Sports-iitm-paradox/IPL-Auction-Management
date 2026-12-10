import type { User } from 'firebase/auth';

export const AUTHORIZED_STAFF_EMAIL = 'sports@iitmparadox.org';

/** Client-side affordance only; Firestore rules enforce the same identity server-side. */
export function isAuctionStaff(user: User | null | undefined): boolean {
  return user?.email?.trim().toLowerCase() === AUTHORIZED_STAFF_EMAIL;
}
