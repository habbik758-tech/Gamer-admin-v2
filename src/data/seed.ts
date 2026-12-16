import type {
  BattleZoneData,
  MatchStatus,
  PlayerRecord,
  TournamentMatch,
  WithdrawalRecord,
} from '../types';

export const STORAGE_KEY = 'bz-admin-v1';

export const MATCH_MODES = ['Solo', 'Duo', 'Squad', 'Clash Squad'] as const;
export const MATCH_MAPS = ['Bermuda', 'Purgatory', 'Kalahari', 'Alpine', 'Nexterra'] as const;

export function normalizeMatchCode(raw: string): string {
  const digits = raw.trim().replace(/^#/, '').replace(/\s+/g, '');
  if (!digits) return '';
  return `#${digits}`;
}

export function isValidMatchCode(code: string): boolean {
  return /^#\d{3}$/.test(code);
}

export function generateMatchCode(existingCodes: Iterable<string> = []): string {
  const used = new Set(Array.from(existingCodes, (c) => c.trim()));
  for (let attempt = 0; attempt < 500; attempt++) {
    const num = Math.floor(100 + Math.random() * 900);
    const candidate = `#${num}`;
    if (!used.has(candidate)) {
      return candidate;
    }
  }
  for (let n = 100; n <= 999; n++) {
    const candidate = `#${n}`;
    if (!used.has(candidate)) {
      return candidate;
    }
  }
  return '#200';
}

export function toLocalDateTimeInput(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function createSeedData(): BattleZoneData {
  const now = Date.now();
  const isoNow = new Date(now).toISOString();
  const earlierIso = new Date(now - 36 * 60 * 60 * 1000).toISOString();
  const twoHoursAgoIso = new Date(now - 2 * 60 * 60 * 1000).toISOString();

  return {
    matches: [
      {
        id: 1,
        code: '#200',
        title: 'Friday Night Squad',
        mode: 'Squad',
        map: 'Bermuda',
        prize: 2000,
        perKill: '₹20',
        fee: 50,
        time: toLocalDateTimeInput(now + 2 * 60 * 60 * 1000),
        slots: 48,
        joined: 3,
        room: '',
        pass: '',
        winner: '',
        winnerPlayerId: null,
        done: false,
        published: true,
        status: 'Published',
        registeredPlayerIds: [1, 2, 3],
      },
      {
        id: 2,
        code: '#749',
        title: 'Solo Rush',
        mode: 'Solo',
        map: 'Purgatory',
        prize: 800,
        perKill: '₹10',
        fee: 20,
        time: toLocalDateTimeInput(now + 24 * 60 * 60 * 1000),
        slots: 48,
        joined: 2,
        room: '',
        pass: '',
        winner: '',
        winnerPlayerId: null,
        done: false,
        published: true,
        status: 'Published',
        registeredPlayerIds: [1, 2],
      },
    ],
    players: [
      {
        id: 1,
        ign: 'VIPER•OP',
        uid: '2847561930',
        wins: 540,
        coins: 640,
        totalDeposited: 300,
        banned: false,
        joinedAt: earlierIso,
      },
      {
        id: 2,
        ign: 'ShadowYT',
        uid: '1938475621',
        wins: 320,
        coins: 420,
        totalDeposited: 200,
        banned: false,
        joinedAt: earlierIso,
      },
      {
        id: 3,
        ign: 'NoScope07',
        uid: '3029184756',
        wins: 90,
        coins: 140,
        totalDeposited: 100,
        banned: false,
        joinedAt: isoNow,
      },
    ],
    pay: [
      {
        id: 1,
        pid: 1,
        amt: 200,
        upi: 'viper@bank',
        st: 'Pending',
        ref: '',
        createdAt: twoHoursAgoIso,
      },
      {
        id: 2,
        pid: 2,
        amt: 100,
        upi: 'shadow@bank',
        st: 'Pending',
        ref: '',
        createdAt: isoNow,
      },
    ],
    deposits: [
      {
        id: 1,
        pid: 1,
        amt: 300,
        method: 'UPI',
        ref: 'DEP100124',
        createdAt: earlierIso,
      },
      {
        id: 2,
        pid: 2,
        amt: 200,
        method: 'UPI',
        ref: 'DEP100125',
        createdAt: earlierIso,
      },
      {
        id: 3,
        pid: 3,
        amt: 100,
        method: 'UPI',
        ref: 'DEP100126',
        createdAt: isoNow,
      },
    ],
    transactions: [
      {
        id: 1,
        kind: 'Deposit',
        pid: 1,
        playerName: 'VIPER•OP',
        amt: 300,
        ref: 'DEP100124',
        note: 'Initial UPI wallet top-up',
        createdAt: earlierIso,
      },
      {
        id: 2,
        kind: 'Deposit',
        pid: 2,
        playerName: 'ShadowYT',
        amt: 200,
        ref: 'DEP100125',
        note: 'Initial UPI wallet top-up',
        createdAt: earlierIso,
      },
      {
        id: 3,
        kind: 'Deposit',
        pid: 3,
        playerName: 'NoScope07',
        amt: 100,
        ref: 'DEP100126',
        note: 'Initial UPI wallet top-up',
        createdAt: isoNow,
      },
    ],
    wa: '910000000000',
    rules:
      '1. Hacking, mods, or third-party scripts result in a permanent ban.\n2. Teaming in Solo or Duo lobbies is strictly prohibited.\n3. Do not share Room ID or Password outside registered players.',
  };
}

function deriveMatchStatus(raw: Partial<TournamentMatch>): MatchStatus {
  if (raw.status === 'Published' || raw.status === 'Live' || raw.status === 'Completed') {
    return raw.status;
  }
  if (raw.done) return 'Completed';
  return 'Published';
}

export function loadBattleZoneData(): BattleZoneData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw) as Partial<BattleZoneData>;
    const fallback = createSeedData();

    const rawPlayers = Array.isArray(parsed.players) ? parsed.players : fallback.players;
    const hydratedPlayers: PlayerRecord[] = rawPlayers.map((p) => ({
      id: typeof p.id === 'number' ? p.id : Date.now(),
      ign: typeof p.ign === 'string' ? p.ign : 'Unknown Player',
      uid: typeof p.uid === 'string' ? p.uid : '00000000',
      wins: typeof p.wins === 'number' ? p.wins : 0,
      coins: typeof p.coins === 'number' ? p.coins : (typeof p.wins === 'number' ? p.wins : 0),
      totalDeposited: typeof p.totalDeposited === 'number' ? p.totalDeposited : 0,
      banned: Boolean(p.banned),
      joinedAt: typeof p.joinedAt === 'string' ? p.joinedAt : new Date().toISOString(),
    }));

    const rawMatches = Array.isArray(parsed.matches) ? parsed.matches : fallback.matches;
    const usedCodes: string[] = [];
    const hydratedMatches: TournamentMatch[] = rawMatches.map((m) => {
      const existing = typeof m.code === 'string' ? normalizeMatchCode(m.code) : '';
      const code =
        isValidMatchCode(existing) && !usedCodes.includes(existing)
          ? existing
          : generateMatchCode(usedCodes);
      usedCodes.push(code);
      const status = deriveMatchStatus(m);
      const published = true;
      const registeredPlayerIds = Array.isArray(m.registeredPlayerIds)
        ? m.registeredPlayerIds.filter((id): id is number => typeof id === 'number')
        : [];
      const joined =
        typeof m.joined === 'number'
          ? Math.max(m.joined, registeredPlayerIds.length)
          : registeredPlayerIds.length;

      return {
        ...m,
        code,
        perKill: typeof m.perKill === 'string' ? m.perKill : '',
        status,
        published,
        done: status === 'Completed' || Boolean(m.done),
        registeredPlayerIds,
        joined,
        winnerPlayerId: typeof m.winnerPlayerId === 'number' ? m.winnerPlayerId : null,
      };
    });

    const rawPay = Array.isArray(parsed.pay) ? parsed.pay : fallback.pay;
    const hydratedPay: WithdrawalRecord[] = rawPay.map((w) => ({
      ...w,
      createdAt: typeof w.createdAt === 'string' ? w.createdAt : new Date().toISOString(),
      processedAt: typeof w.processedAt === 'string' ? w.processedAt : undefined,
    }));

    const hydratedDeposits = Array.isArray(parsed.deposits) ? parsed.deposits : [];
    const hydratedTransactions = Array.isArray(parsed.transactions) ? parsed.transactions : [];

    return {
      matches: hydratedMatches,
      players: hydratedPlayers,
      pay: hydratedPay,
      deposits: hydratedDeposits,
      transactions: hydratedTransactions,
      wa: typeof parsed.wa === 'string' ? parsed.wa : fallback.wa,
      rules: typeof parsed.rules === 'string' ? parsed.rules : fallback.rules,
    };
  } catch {
    return createSeedData();
  }
}

export function saveBattleZoneData(data: BattleZoneData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function formatMatchTime(isoTime: string): string {
  if (!isoTime) return 'Time not set';
  const parsed = new Date(isoTime);
  if (Number.isNaN(parsed.getTime())) {
    return isoTime.replace('T', ' ');
  }
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatMatchCardDate(isoTime: string): string {
  if (!isoTime) return 'Time not set';
  const parsed = new Date(isoTime);
  if (Number.isNaN(parsed.getTime())) {
    return isoTime.replace('T', ' ');
  }
  const dayMonth = parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
  const timePart = parsed
    .toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
    .toLowerCase();
  return `${dayMonth}, ${timePart}`;
}

export function formatDateTimeShort(isoTime?: string): string {
  if (!isoTime) return '—';
  const parsed = new Date(isoTime);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatLiveClock(ms: number): string {
  return new Date(ms).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

export function formatDurationShort(diffMs: number): string {
  const totalSec = Math.max(0, Math.floor(diffMs / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  if (days > 0) return `${days}d ${hours}h ${mins}m ${secs}s`;
  if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function getRelativeMatchTiming(
  isoTime: string,
  nowMs: number
): { label: string; isLive: boolean } {
  const targetMs = new Date(isoTime).getTime();
  if (!isoTime || Number.isNaN(targetMs)) {
    return { label: 'Time not set', isLive: false };
  }

  const diff = targetMs - nowMs;
  if (diff > 0) {
    return {
      label: `Starts in ${formatDurationShort(diff)}`,
      isLive: false,
    };
  }

  const elapsedSec = Math.floor(Math.abs(diff) / 1000);
  if (elapsedSec < 60) {
    return { label: `Live · Started ${elapsedSec}s ago`, isLive: true };
  }
  if (elapsedSec < 3600) {
    const mins = Math.floor(elapsedSec / 60);
    const secs = elapsedSec % 60;
    return { label: `Live · Started ${mins}m ${secs}s ago`, isLive: true };
  }
  if (elapsedSec < 86400) {
    const hours = Math.floor(elapsedSec / 3600);
    const mins = Math.floor((elapsedSec % 3600) / 60);
    return { label: `Live · Started ${hours}h ${mins}m ago`, isLive: true };
  }
  const days = Math.floor(elapsedSec / 86400);
  const hours = Math.floor((elapsedSec % 86400) / 3600);
  return { label: `Live · Started ${days}d ${hours}h ago`, isLive: true };
}

export const ROOM_REVEAL_LEAD_MS = 10 * 60 * 1000;

export function getRoomRevealStatus(
  isoTime: string,
  hasRoom: boolean,
  nowMs: number
): {
  isRevealWindow: boolean;
  revealTimeLabel: string;
  statusText: string;
  tone: 'emerald' | 'gold' | 'red' | 'muted';
} {
  const targetMs = new Date(isoTime).getTime();
  if (!isoTime || Number.isNaN(targetMs)) {
    return {
      isRevealWindow: false,
      revealTimeLabel: '',
      statusText: 'Match schedule not set',
      tone: 'muted',
    };
  }

  const revealAtMs = targetMs - ROOM_REVEAL_LEAD_MS;
  const revealTimeLabel = new Date(revealAtMs).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  const isRevealWindow = nowMs >= revealAtMs;

  if (hasRoom) {
    if (isRevealWindow) {
      return {
        isRevealWindow: true,
        revealTimeLabel,
        statusText: 'Revealed to players (10-min window active)',
        tone: 'emerald',
      };
    }
    return {
      isRevealWindow: false,
      revealTimeLabel,
      statusText: `Saved · Auto-reveals at ${revealTimeLabel} (in ${formatDurationShort(
        revealAtMs - nowMs
      )})`,
      tone: 'gold',
    };
  }

  if (isRevealWindow) {
    return {
      isRevealWindow: true,
      revealTimeLabel,
      statusText: 'Reveal window active — enter Room ID & Password now',
      tone: 'red',
    };
  }

  return {
    isRevealWindow: false,
    revealTimeLabel,
    statusText: `Player reveal at ${revealTimeLabel} (in ${formatDurationShort(
      revealAtMs - nowMs
    )})`,
    tone: 'muted',
  };
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}
