
import { DocumentData } from "firebase/firestore";

export type AuctionAssetType = "player" | "coach";

export interface Player extends DocumentData {
  assetType: "player";
  id: string;
  playerName: string;
  playerNumber: number;
  userId: string;
  firstName: string;
  surname?: string;
  country?: string;
  specialism?: string; // e.g., Batter, Bowler, All-Rounder, Wicketkeeper
  cua?: string; // Capped/Uncapped/Associate
  reservePrice?: number;
  points?: number;
  auctionInsight?: string;
  setNumber?: number;
  imageUrl?: string;
}


export interface Coach extends DocumentData {
  id: string;
  assetType: "coach";
  playerName: string;
  firstName: string;
  surname?: string;
  playerNumber: number;
  userId: string;
  previousPlayingRole?: string;
  eligibleSeasons?: number;
  leagueStageMatches?: number;
  leagueStageWins?: number;
  aggregateWinPercent?: string;
  championshipsWon?: number;
  runnerUpFinishes?: number;
  averageNormalisedLps?: number;
  cvi?: number;
  coachTier?: string;
  reservePrice?: number;
  points?: number;
  flatBonusPoints?: number;
  multiplier?: string;
  imageUrl?: string;
}

export type AuctionAsset = Player | Coach;

export interface PlayerSet extends DocumentData {
  id: string;
  name: string;
  players: AuctionAsset[];
  assetType?: AuctionAssetType;
  userId: string;
  order: number;
}

export interface ActionEvent {
  type: 'sold' | 'unsold';
  playerId: string;
  bid?: number;
  houseName?: string;
  timestamp: string;
}

export interface ActiveAuctionState extends DocumentData {
  currentPlayerId: string;
  currentBid: number;\n  /** One-step recovery for an accidental Increase Bid click. */\n  previousBidBeforeIncrease?: number;
  status: 'idle' | 'drawing' | 'bidding' | 'sold' | 'unsold';
  hammerStep: number; // 0: None, 1: Once, 2: Twice, 3: Final Call, 4: Sold
  isSold: boolean;
  isUnsold: boolean;
  userId: string;
  lastUpdated: any;
  history: ActionEvent[];
  setId?: string;
  undrawnIds?: string[];
}

export interface Squad extends DocumentData {
    id: string;
    name: string;
    moneySpent: number;
    moneyLeft: number;
    budgetStatus: 'OK' | 'OVER';
    totalPoints: number;
    playersList?: string; // Format: "Name:Price:Role:Category;..."
    userId: string;
    order: number;
}
