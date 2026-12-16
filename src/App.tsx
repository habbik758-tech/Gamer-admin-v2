import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  LayoutDashboard,
  Lock,
  Settings,
  Swords,
  Users,
  Wallet,
} from 'lucide-react';
import type {
  BattleZoneData,
  MatchMap,
  MatchMode,
  TabId,
} from './types';
import {
  createSeedData,
  generateMatchCode,
  getRoomRevealStatus,
  isValidMatchCode,
  loadBattleZoneData,
  normalizeMatchCode,
  saveBattleZoneData,
} from './data/seed';
import { PinGate } from './components/PinGate';
import { DashboardView } from './components/DashboardView';
import { MatchesView } from './components/MatchesView';
import { PlayersView } from './components/PlayersView';
import { WithdrawalsView } from './components/WithdrawalsView';
import { SettingsView } from './components/SettingsView';

const SESSION_AUTH_KEY = 'bz-admin-session';

const NAV_ITEMS: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'Dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'Matches', label: 'Matches', icon: Swords },
  { id: 'Players', label: 'Players', icon: Users },
  { id: 'Withdrawals', label: 'Withdrawals', icon: Wallet },
  { id: 'Settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [data, setData] = useState<BattleZoneData>(() => createSeedData());
  const [isLoading, setIsLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_AUTH_KEY) === 'authenticated';
    } catch {
      return false;
    }
  });
  const [tab, setTab] = useState<TabId>('Dashboard');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'error' } | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      const loaded = loadBattleZoneData();
      setData(loaded);
      setStorageError(null);
    } catch {
      setStorageError('Failed to read saved admin data. Loaded baseline records.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const showToast = useCallback((message: string, tone: 'info' | 'error' = 'info') => {
    setToast({ message, tone });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  const commitData = useCallback(
    (updater: (prev: BattleZoneData) => BattleZoneData) => {
      setData((prev) => {
        const next = updater(prev);
        const ok = saveBattleZoneData(next);
        if (!ok) {
          setStorageError('Unable to persist changes to browser storage.');
        } else {
          setStorageError(null);
        }
        return next;
      });
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const syncMatchesWithRealTime = () => {
      const nowMs = Date.now();
      setData((prev) => {
        let changed = false;
        const nextMatches = prev.matches.map((m) => {
          if (m.done || m.status !== 'Published') return m;
          const targetMs = new Date(m.time).getTime();
          if (!Number.isNaN(targetMs) && targetMs <= nowMs) {
            changed = true;
            return { ...m, status: 'Live' as const };
          }
          return m;
        });
        if (!changed) return prev;
        const next = { ...prev, matches: nextMatches };
        saveBattleZoneData(next);
        return next;
      });
    };

    syncMatchesWithRealTime();
    const timer = window.setInterval(syncMatchesWithRealTime, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleNavigate = (nextTab: TabId) => {
    setTab(nextTab);
    if (nextTab !== 'Matches') {
      setEditingId(null);
    }
  };

  const handleUnlock = (pin: string): boolean => {
    if (pin !== '1234') return false;
    try {
      sessionStorage.setItem(SESSION_AUTH_KEY, 'authenticated');
    } catch {
      // Continue in memory if sessionStorage is unavailable
    }
    setLoggedIn(true);
    return true;
  };

  const handleLock = () => {
    try {
      sessionStorage.removeItem(SESSION_AUTH_KEY);
    } catch {
      // Ignore storage errors
    }
    setLoggedIn(false);
  };

  const handleSaveMatch = (
    payload: {
      code: string;
      title: string;
      mode: MatchMode;
      map: MatchMap;
      time: string;
      prize: number;
      perKill: string;
      fee: number;
      slots: number;
    },
    editId: number | null
  ): boolean => {
    if (
      !payload.title ||
      !payload.time ||
      Number.isNaN(new Date(payload.time).getTime()) ||
      Number.isNaN(payload.prize) ||
      payload.prize < 0 ||
      Number.isNaN(payload.fee) ||
      payload.fee < 0 ||
      Number.isNaN(payload.slots) ||
      payload.slots <= 0
    ) {
      showToast('Please enter a valid match title, schedule, prize, and slot count.', 'error');
      return false;
    }

    if (editId === null && new Date(payload.time).getTime() < Date.now() - 60_000) {
      showToast('Schedule cannot be in the past. Choose an upcoming date and time.', 'error');
      return false;
    }

    if (editId !== null) {
      const existing = data.matches.find((m) => m.id === editId);
      if (!existing) {
        showToast('Match record no longer exists.', 'error');
        return false;
      }
      if (payload.slots < existing.joined) {
        showToast('Total slots cannot be lower than already joined players.', 'error');
        return false;
      }
      const lockedCode = existing.code;
      const targetMs = new Date(payload.time).getTime();
      const nextStatus = existing.done
        ? 'Completed'
        : !Number.isNaN(targetMs) && targetMs <= Date.now()
          ? 'Live'
          : 'Published';

      commitData((prev) => ({
        ...prev,
        matches: prev.matches.map((m) =>
          m.id === editId
            ? {
                ...m,
                code: lockedCode,
                title: payload.title,
                mode: payload.mode,
                map: payload.map,
                time: payload.time,
                prize: payload.prize,
                perKill: payload.perKill,
                fee: payload.fee,
                slots: payload.slots,
                published: true,
                status: nextStatus,
              }
            : m
        ),
      }));
      setEditingId(null);
      showToast(`Match ${lockedCode} updated.`);
      return true;
    }

    const usedCodes = data.matches.map((m) => m.code);
    const candidate = normalizeMatchCode(payload.code);
    const finalCode =
      isValidMatchCode(candidate) && !usedCodes.includes(candidate)
        ? candidate
        : generateMatchCode(usedCodes);

    const createdStatus =
      !Number.isNaN(new Date(payload.time).getTime()) &&
      new Date(payload.time).getTime() <= Date.now()
        ? 'Live'
        : 'Published';

    commitData((prev) => ({
      ...prev,
      matches: [
        ...prev.matches,
        {
          id: Date.now(),
          code: finalCode,
          title: payload.title,
          mode: payload.mode,
          map: payload.map,
          time: payload.time,
          prize: payload.prize,
          perKill: payload.perKill,
          fee: payload.fee,
          slots: payload.slots,
          joined: 0,
          room: '',
          pass: '',
          winner: '',
          winnerPlayerId: null,
          done: false,
          published: true,
          status: createdStatus,
          registeredPlayerIds: [],
        },
      ],
    }));
    showToast(`Match ${finalCode} created.`);
    return true;
  };

  const handleDeleteMatch = (id: number) => {
    commitData((prev) => ({
      ...prev,
      matches: prev.matches.filter((m) => m.id !== id),
    }));
    if (editingId === id) {
      setEditingId(null);
    }
    showToast('Match deleted.');
  };

  const handleStartMatch = (id: number) => {
    const target = data.matches.find((m) => m.id === id);
    if (!target || target.done) return;
    if (!target.room || !target.pass) {
      showToast('Set Room ID and Password before starting the match.', 'error');
      return;
    }
    commitData((prev) => ({
      ...prev,
      matches: prev.matches.map((m) =>
        m.id === id ? { ...m, published: true, status: 'Live' } : m
      ),
    }));
    showToast(`Match ${target.code} is now Live.`);
  };

  const handleSaveRoom = (id: number, room: string, pass: string): boolean => {
    if (!room || !pass) {
      showToast('Both Room ID and Password are required.', 'error');
      return false;
    }
    const target = data.matches.find((m) => m.id === id);
    commitData((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => (m.id === id ? { ...m, room, pass } : m)),
    }));
    const reveal = target
      ? getRoomRevealStatus(target.time, true, Date.now())
      : null;
    if (reveal?.isRevealWindow) {
      showToast('Room credentials saved and revealed to players.');
    } else {
      showToast(
        `Room credentials saved — auto-reveals at ${reveal?.revealTimeLabel ?? ''}.`
      );
    }
    return true;
  };

  const handleDeclareResult = (id: number, winnerPlayerId: number): boolean => {
    const winner = data.players.find((p) => p.id === winnerPlayerId);
    const match = data.matches.find((m) => m.id === id);
    if (!winner || !match) {
      showToast('Please select a valid winning player.', 'error');
      return false;
    }
    if (match.done || match.status === 'Completed') {
      showToast('Result has already been declared for this match.', 'error');
      return false;
    }
    if (winner.banned) {
      showToast('Cannot award prize to a banned player.', 'error');
      return false;
    }

    const nowIso = new Date().toISOString();
    commitData((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === winner.id
          ? { ...p, wins: p.wins + match.prize, coins: p.coins + match.prize }
          : p
      ),
      matches: prev.matches.map((m) =>
        m.id === id
          ? {
              ...m,
              winner: winner.ign,
              winnerPlayerId: winner.id,
              done: true,
              status: 'Completed',
            }
          : m
      ),
      transactions: [
        {
          id: Date.now(),
          kind: 'Prize',
          pid: winner.id,
          playerName: winner.ign,
          amt: match.prize,
          ref: match.code,
          note: `Match winner prize (${match.title})`,
          createdAt: nowIso,
        },
        ...prev.transactions,
      ],
    }));
    showToast(`₹${match.prize} credited to ${winner.ign}.`);
    return true;
  };

  const handleRegisterPlayer = (matchId: number, playerId: number): boolean => {
    const match = data.matches.find((m) => m.id === matchId);
    const player = data.players.find((p) => p.id === playerId);
    if (!match || !player) return false;
    if (player.banned) {
      showToast('Banned players cannot join matches.', 'error');
      return false;
    }
    if (match.registeredPlayerIds.includes(playerId)) {
      showToast(`${player.ign} is already registered in ${match.code}.`, 'error');
      return false;
    }
    if (match.joined >= match.slots) {
      showToast(`${match.code} lobby is already full.`, 'error');
      return false;
    }

    commitData((prev) => ({
      ...prev,
      matches: prev.matches.map((m) =>
        m.id === matchId
          ? {
              ...m,
              registeredPlayerIds: [...m.registeredPlayerIds, playerId],
              joined: m.joined + 1,
            }
          : m
      ),
    }));
    showToast(`${player.ign} added to ${match.code}.`);
    return true;
  };

  const handleUnregisterPlayer = (matchId: number, playerId: number) => {
    commitData((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => {
        if (m.id !== matchId) return m;
        if (!m.registeredPlayerIds.includes(playerId)) return m;
        return {
          ...m,
          registeredPlayerIds: m.registeredPlayerIds.filter((id) => id !== playerId),
          joined: Math.max(0, m.joined - 1),
        };
      }),
    }));
    showToast('Player removed from match lobby.');
  };

  const handleToggleBan = (id: number) => {
    const target = data.players.find((p) => p.id === id);
    if (!target) return;
    commitData((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === id ? { ...p, banned: !p.banned } : p
      ),
    }));
    showToast(
      target.banned
        ? `${target.ign} has been unbanned.`
        : `${target.ign} has been banned.`
    );
  };

  const handleAddPlayer = (ign: string, uid: string): boolean => {
    if (!ign || !/^\d{6,14}$/.test(uid)) {
      showToast('Enter a valid IGN and 6-14 digit Free Fire UID.', 'error');
      return false;
    }
    if (data.players.some((p) => p.uid === uid)) {
      showToast('A player with this UID already exists.', 'error');
      return false;
    }
    commitData((prev) => ({
      ...prev,
      players: [
        {
          id: Date.now(),
          ign,
          uid,
          wins: 0,
          coins: 0,
          totalDeposited: 0,
          banned: false,
          joinedAt: new Date().toISOString(),
        },
        ...prev.players,
      ],
    }));
    showToast(`${ign} added to roster.`);
    return true;
  };

  const handleAddDeposit = (playerId: number, amount: number, ref: string): boolean => {
    if (Number.isNaN(amount) || amount <= 0) {
      showToast('Enter a valid deposit amount greater than 0.', 'error');
      return false;
    }
    if (!ref || ref.length < 4) {
      showToast('Enter a valid deposit reference ID.', 'error');
      return false;
    }
    if (data.deposits.some((d) => d.ref.toLowerCase() === ref.toLowerCase())) {
      showToast('Duplicate deposit reference ID detected.', 'error');
      return false;
    }
    const player = data.players.find((p) => p.id === playerId);
    if (!player) return false;

    const nowIso = new Date().toISOString();
    const txId = Date.now();
    commitData((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === playerId
          ? {
              ...p,
              coins: p.coins + amount,
              totalDeposited: p.totalDeposited + amount,
            }
          : p
      ),
      deposits: [
        {
          id: txId,
          pid: playerId,
          amt: amount,
          method: 'UPI',
          ref,
          createdAt: nowIso,
        },
        ...prev.deposits,
      ],
      transactions: [
        {
          id: txId,
          kind: 'Deposit',
          pid: playerId,
          playerName: player.ign,
          amt: amount,
          ref,
          note: 'Verified wallet deposit',
          createdAt: nowIso,
        },
        ...prev.transactions,
      ],
    }));
    showToast(`₹${amount} deposit credited to ${player.ign}.`);
    return true;
  };

  const handleMarkPaid = (id: number, utr: string): boolean => {
    if (!/^\d{12}$/.test(utr)) {
      showToast('Enter a valid 12-digit UTR number.', 'error');
      return false;
    }
    const record = data.pay.find((x) => x.id === id);
    if (!record) {
      showToast('Withdrawal request not found.', 'error');
      return false;
    }
    if (record.st !== 'Pending') {
      showToast('This withdrawal has already been processed (duplicate payout blocked).', 'error');
      return false;
    }
    if (data.pay.some((x) => x.st === 'Paid' && x.ref === utr)) {
      showToast('Duplicate UTR detected — this UTR was already used for another payout.', 'error');
      return false;
    }

    const player = data.players.find((p) => p.id === record.pid);
    const nowIso = new Date().toISOString();
    commitData((prev) => ({
      ...prev,
      pay: prev.pay.map((x) =>
        x.id === id ? { ...x, st: 'Paid', ref: utr, processedAt: nowIso } : x
      ),
      transactions: [
        {
          id: Date.now(),
          kind: 'Payout',
          pid: record.pid,
          playerName: player?.ign ?? `Player #${record.pid}`,
          amt: record.amt,
          ref: utr,
          note: `UPI payout to ${record.upi}`,
          createdAt: nowIso,
        },
        ...prev.transactions,
      ],
    }));
    showToast('Withdrawal approved and marked as Paid.');
    return true;
  };

  const handleRejectWithdrawal = (id: number) => {
    const record = data.pay.find((x) => x.id === id);
    if (!record) return;
    if (record.st !== 'Pending') {
      showToast('This withdrawal has already been processed.', 'error');
      return;
    }
    const player = data.players.find((p) => p.id === record.pid);
    const nowIso = new Date().toISOString();
    commitData((prev) => ({
      ...prev,
      pay: prev.pay.map((x) =>
        x.id === id ? { ...x, st: 'Rejected', processedAt: nowIso } : x
      ),
      players: prev.players.map((p) =>
        p.id === record.pid
          ? { ...p, wins: p.wins + record.amt, coins: p.coins + record.amt }
          : p
      ),
      transactions: [
        {
          id: Date.now(),
          kind: 'Refund',
          pid: record.pid,
          playerName: player?.ign ?? `Player #${record.pid}`,
          amt: record.amt,
          ref: `REJ-${record.id}`,
          note: `Rejected withdrawal refunded (${record.upi})`,
          createdAt: nowIso,
        },
        ...prev.transactions,
      ],
    }));
    showToast('Withdrawal rejected and refunded to player balance.');
  };

  const handleSaveSettings = (wa: string, rules: string): boolean => {
    if (!/^91\d{10}$/.test(wa)) {
      showToast('Enter a valid 12-digit WhatsApp number starting with 91.', 'error');
      return false;
    }
    commitData((prev) => ({ ...prev, wa, rules }));
    showToast('Settings saved.');
    return true;
  };

  const handleResetDemo = () => {
    setEditingId(null);
    const fresh = createSeedData();
    saveBattleZoneData(fresh);
    setData(fresh);
    showToast('Admin data reset to baseline records.');
  };

  if (!loggedIn) {
    return <PinGate onUnlock={handleUnlock} />;
  }

  return (
    <div className="min-h-screen bg-[#050507] text-white flex flex-col overflow-x-hidden">
      <header className="border-b border-[#241D35] bg-[#050507]">
        <div className="max-w-7xl mx-auto h-14 sm:h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
          <span className="font-display italic font-extrabold text-2xl tracking-wide text-white whitespace-nowrap shrink-0">
            BATTLE<span className="text-[#B64CFF]">ZONE</span>
          </span>

          <h1 className="text-sm font-semibold text-white tracking-wide truncate">
            {tab}
          </h1>

          <button
            type="button"
            onClick={handleLock}
            className="inline-flex items-center gap-2 text-xs font-semibold text-white hover:text-[#D8B4FE] border border-[#241D35] hover:border-[#A855F7]/70 bg-[#0B0B10] px-3.5 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Lock className="w-3.5 h-3.5 text-[#C084FC]" aria-hidden="true" />
            <span>Lock Admin</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24">
        {storageError ? (
          <div
            role="alert"
            className="mb-4 bg-[#0B0B10] border border-[#FB7185]/60 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-[#FB7185]"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{storageError}</span>
          </div>
        ) : null}

        {tab === 'Dashboard' ? (
          <DashboardView
            data={data}
            isLoading={isLoading}
            onNavigate={handleNavigate}
            onEditMatch={(id) => {
              setEditingId(id);
              setTab('Matches');
            }}
          />
        ) : null}

        {tab === 'Matches' ? (
          <MatchesView
            matches={data.matches}
            players={data.players}
            editingId={editingId}
            onSaveMatch={handleSaveMatch}
            onStartEdit={(id) => setEditingId(id)}
            onCancelEdit={() => setEditingId(null)}
            onDeleteMatch={handleDeleteMatch}
            onStartMatch={handleStartMatch}
            onSaveRoom={handleSaveRoom}
            onDeclareResult={handleDeclareResult}
            onRegisterPlayer={handleRegisterPlayer}
            onUnregisterPlayer={handleUnregisterPlayer}
            onNotify={(msg) => showToast(msg)}
          />
        ) : null}

        {tab === 'Players' ? (
          <PlayersView
            players={data.players}
            matches={data.matches}
            deposits={data.deposits}
            onToggleBan={handleToggleBan}
            onAddPlayer={handleAddPlayer}
            onAddDeposit={handleAddDeposit}
            onNotify={(msg) => showToast(msg)}
          />
        ) : null}

        {tab === 'Withdrawals' ? (
          <WithdrawalsView
            withdrawals={data.pay}
            players={data.players}
            transactions={data.transactions}
            onMarkPaid={handleMarkPaid}
            onReject={handleRejectWithdrawal}
            onNotify={(msg) => showToast(msg)}
          />
        ) : null}

        {tab === 'Settings' ? (
          <SettingsView
            whatsapp={data.wa}
            rules={data.rules}
            onSaveSettings={handleSaveSettings}
            onResetDemo={handleResetDemo}
          />
        ) : null}
      </main>

      <nav
        aria-label="Bottom navigation"
        className="fixed bottom-0 inset-x-0 z-40 bg-[#050507]/95 backdrop-blur-md border-t border-[#241D35]"
      >
        <div className="max-w-4xl mx-auto px-1.5 sm:px-6 h-16 grid grid-cols-5 items-center gap-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;

            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavigate(id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1 sm:px-3 h-12 rounded-xl transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7] ${
                  active
                    ? 'bg-[#A855F7]/15 text-white shadow-[0_0_20px_-8px_rgba(168,85,247,0.85)]'
                    : 'text-[#9C94B8] hover:text-white hover:bg-[#0B0B10]'
                }`}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-3 h-0.5 bg-[#A855F7] rounded-full shadow-[0_0_12px_#A855F7]"
                  />
                ) : null}
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-[#C084FC]' : 'text-current'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-[10px] sm:text-xs font-semibold leading-none whitespace-nowrap truncate max-w-full tabular-nums">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 right-4 left-4 sm:left-auto sm:max-w-sm bg-[#0B0B10] border text-white text-sm font-medium px-4 py-3 rounded-xl z-50 ${
            toast.tone === 'error'
              ? 'border-[#FB7185]/70 shadow-[0_12px_36px_-10px_rgba(251,113,133,0.45)]'
              : 'border-[#A855F7]/70 shadow-[0_12px_36px_-10px_rgba(168,85,247,0.55)]'
          }`}
        >
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
