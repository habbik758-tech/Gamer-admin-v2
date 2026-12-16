export type TabId = 'Dashboard' | 'Matches' | 'Players' | 'Withdrawals' | 'Settings';

export type MatchMode = 'Solo' | 'Duo' | 'Squad' | 'Clash Squad';
export type MatchMap = 'Bermuda' | 'Purgatory' | 'Kalahari' | 'Alpine' | 'Nexterra';
export type MatchStatus = 'Published' | 'Live' | 'Completed';

export interface TournamentMatch {
  id: number;
  code: string;
  title: string;
  mode: MatchMode;
  map: MatchMap;
  prize: number;
  perKill?: string;
  fee: number;
  time: string;
  slots: number;
  joined: number;
  room: string;
  pass: string;
  winner: string;
  winnerPlayerId?: number | null;
  done: boolean;
  published: boolean;
  status: MatchStatus;
  registeredPlayerIds: number[];
}

export interface PlayerRecord {
  id: number;
  ign: string;
  uid: string;
  wins: number;
  coins: number;
  totalDeposited: number;
  banned: boolean;
  joinedAt: string;
}

export type WithdrawalStatus = 'Pending' | 'Paid' | 'Rejected';

export interface WithdrawalRecord {
  id: number;
  pid: number;
  amt: number;
  upi: string;
  st: WithdrawalStatus;
  ref: string;
  createdAt: string;
  processedAt?: string;
}

export interface DepositRecord {
  id: number;
  pid: number;
  amt: number;
  method: string;
  ref: string;
  createdAt: string;
}

export type TransactionKind = 'Deposit' | 'Payout' | 'Refund' | 'Prize';

export interface TransactionRecord {
  id: number;
  kind: TransactionKind;
  pid: number;
  playerName: string;
  amt: number;
  ref: string;
  note: string;
  createdAt: string;
}

export interface BattleZoneData {
  matches: TournamentMatch[];
  players: PlayerRecord[];
  pay: WithdrawalRecord[];
  deposits: DepositRecord[];
  transactions: TransactionRecord[];
  wa: string;
  rules: string;
}
