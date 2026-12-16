import React, { useState } from 'react';
import {
  Coins,
  Copy,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trophy,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import type { DepositRecord, PlayerRecord, TournamentMatch } from '../types';
import { formatDateTimeShort, formatINR, formatMatchTime } from '../data/seed';
import { ConfirmDialog } from './ConfirmDialog';

interface PlayersViewProps {
  players: PlayerRecord[];
  matches: TournamentMatch[];
  deposits: DepositRecord[];
  onToggleBan: (id: number) => void;
  onAddPlayer: (ign: string, uid: string) => boolean;
  onAddDeposit: (playerId: number, amount: number, ref: string) => boolean;
  onNotify: (msg: string) => void;
}

type PlayerFilter = 'all' | 'active' | 'banned' | 'winners';

export function PlayersView({
  players,
  matches,
  deposits,
  onToggleBan,
  onAddPlayer,
  onAddDeposit,
  onNotify,
}: PlayersViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<PlayerFilter>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [newIgn, setNewIgn] = useState('');
  const [newUid, setNewUid] = useState('');

  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);
  const [depositAmt, setDepositAmt] = useState('');
  const [depositRef, setDepositRef] = useState('');
  const [banTarget, setBanTarget] = useState<PlayerRecord | null>(null);

  const filtered = players
    .filter((p) => {
      if (filter === 'active' && p.banned) return false;
      if (filter === 'banned' && !p.banned) return false;
      if (filter === 'winners' && p.wins <= 0) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (p.ign + p.uid).toLowerCase().includes(q);
      }
      return true;
    })
    .sort((a, b) => (filter === 'winners' ? b.wins - a.wins : 0));

  const selectedPlayer =
    selectedPlayerId !== null
      ? players.find((p) => p.id === selectedPlayerId) ?? null
      : null;

  const selectedPlayerMatches = selectedPlayer
    ? matches.filter(
        (m) =>
          m.registeredPlayerIds.includes(selectedPlayer.id) ||
          m.winnerPlayerId === selectedPlayer.id ||
          m.winner === selectedPlayer.ign
      )
    : [];

  const selectedPlayerDeposits = selectedPlayer
    ? deposits.filter((d) => d.pid === selectedPlayer.id)
    : [];

  const handleCopyUid = async (uid: string) => {
    try {
      await navigator.clipboard.writeText(uid);
      onNotify(`UID ${uid} copied to clipboard.`);
    } catch {
      onNotify('Failed to copy UID.');
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onAddPlayer(newIgn.trim(), newUid.trim());
    if (ok) {
      setNewIgn('');
      setNewUid('');
      setShowAdd(false);
    }
  };

  const handleDepositSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlayer) return;
    const ok = onAddDeposit(selectedPlayer.id, Number(depositAmt), depositRef.trim());
    if (ok) {
      setDepositAmt('');
      setDepositRef('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search
              className="w-4 h-4 text-[#9C94B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by IGN or UID..."
              aria-label="Search players by IGN or UID"
              className="w-full bg-[#0B0B10] border border-[#241D35] rounded-lg pl-9 pr-3.5 py-2 text-sm text-white placeholder:text-[#5A5273] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-[#0B0B10] border border-[#241D35] rounded-lg overflow-x-auto max-w-full">
            {(
              [
                ['all', 'All'],
                ['active', 'Active'],
                ['banned', 'Banned'],
                ['winners', 'Top Winners'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  filter === key
                    ? 'bg-[#A855F7] text-white'
                    : 'text-[#9C94B8] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((prev) => !prev)}
          className="inline-flex items-center gap-2 bg-[#0B0B10] hover:bg-[#14111E] border border-[#241D35] hover:border-[#A855F7]/70 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <UserPlus className="w-4 h-4 text-[#C084FC]" aria-hidden="true" />
          <span>{showAdd ? 'Close Form' : 'Add Player'}</span>
        </button>
      </div>

      {showAdd ? (
        <form
          onSubmit={handleCreate}
          className="bg-[#0B0B10] border border-[#241D35] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end"
        >
          <label className="block">
            <span className="block text-xs font-medium text-[#9C94B8] mb-1.5">
              In-Game Name (IGN)
            </span>
            <input
              type="text"
              value={newIgn}
              onChange={(e) => setNewIgn(e.target.value)}
              placeholder="e.g. Raistar99"
              className="w-full bg-[#050507] border border-[#241D35] rounded-lg px-3.5 py-2 text-sm text-white placeholder:text-[#5A5273] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-[#9C94B8] mb-1.5">
              Free Fire UID (6-14 digits)
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={newUid}
              onChange={(e) => setNewUid(e.target.value)}
              placeholder="10-digit UID"
              className="w-full bg-[#050507] border border-[#241D35] rounded-lg px-3.5 py-2 text-sm font-mono text-white placeholder:text-[#5A5273] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
            />
          </label>
          <button
            type="submit"
            className="bg-[#A855F7] hover:bg-[#9333EA] text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_0_20px_-6px_rgba(168,85,247,0.75)]"
          >
            Add Player
          </button>
        </form>
      ) : null}

      <div className="bg-[#0B0B10] border border-[#241D35] rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#9C94B8]">
            No players matched your search or filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#241D35] text-xs font-medium text-[#9C94B8]">
                  <th className="py-3 pl-5 pr-2 w-12">#</th>
                  <th className="py-3 px-4">Player IGN</th>
                  <th className="py-3 px-4">UID</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Coin Balance</th>
                  <th className="py-3 px-4 text-right">Winnings</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#241D35]/70 text-sm">
                {filtered.map((p, index) => (
                  <tr
                    key={p.id}
                    className="hover:bg-[#13101D] transition-colors"
                  >
                    <td className="py-3.5 pl-5 pr-2 font-mono text-xs text-[#9C94B8] tabular-nums">
                      {String(index + 1).padStart(2, '0')}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-white whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedPlayerId(p.id)}
                        className="hover:text-[#C084FC] transition-colors cursor-pointer text-left"
                      >
                        {p.ign}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#9C94B8] whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <span className="tabular-nums">{p.uid}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyUid(p.uid)}
                          title="Copy UID"
                          aria-label={`Copy ${p.ign} UID`}
                          className="text-[#9C94B8] hover:text-white transition-colors cursor-pointer p-1 rounded"
                        >
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {p.banned ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FB7185]">
                          <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Banned</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34D399]">
                          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Active</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-white tabular-nums whitespace-nowrap">
                      {p.coins.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-[#C084FC] tabular-nums whitespace-nowrap">
                      {formatINR(p.wins)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedPlayerId(p.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-[#241D35] text-white hover:border-[#A855F7]/70 hover:bg-[#14111E] transition-colors cursor-pointer"
                        >
                          <User className="w-3.5 h-3.5 text-[#C084FC]" aria-hidden="true" />
                          <span>Profile</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setBanTarget(p)}
                          className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                            p.banned
                              ? 'border-[#241D35] text-[#34D399] hover:bg-[#14111E]'
                              : 'border-[#241D35] text-white hover:border-[#FB7185]/70 hover:text-[#FB7185]'
                          }`}
                        >
                          {p.banned ? 'Unban' : 'Ban'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Player Profile Modal (Coin Balance, Deposits, Match History) */}
      {selectedPlayer ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="player-profile-title"
          onClick={() => setSelectedPlayerId(null)}
        >
          <div
            className="w-full max-w-2xl bg-[#0B0B10] border border-[#241D35] rounded-2xl p-6 shadow-[0_24px_80px_-24px_rgba(168,85,247,0.4)] space-y-5 max-h-[88vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#241D35]">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 id="player-profile-title" className="text-lg font-bold text-white">
                    {selectedPlayer.ign}
                  </h2>
                  <span
                    className={`text-xs font-semibold ${
                      selectedPlayer.banned ? 'text-[#FB7185]' : 'text-[#34D399]'
                    }`}
                  >
                    {selectedPlayer.banned ? 'Banned' : 'Active'}
                  </span>
                </div>
                <p className="text-xs font-mono text-[#9C94B8] mt-0.5 tabular-nums">
                  UID {selectedPlayer.uid} · Joined {formatDateTimeShort(selectedPlayer.joinedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlayerId(null)}
                aria-label="Close player profile"
                className="text-[#9C94B8] hover:text-white transition-colors cursor-pointer p-1 rounded"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 tabular-nums">
              <div className="bg-[#050507] rounded-xl p-3.5">
                <div className="text-[11px] text-[#9C94B8]">Coin Balance</div>
                <div className="inline-flex items-center gap-1.5 font-mono text-lg font-bold text-white mt-0.5">
                  <Coins className="w-4 h-4 text-[#C084FC]" aria-hidden="true" />
                  <span>{selectedPlayer.coins.toLocaleString('en-IN')}</span>
                </div>
              </div>
              <div className="bg-[#050507] rounded-xl p-3.5">
                <div className="text-[11px] text-[#9C94B8]">Total Winnings</div>
                <div className="font-mono text-lg font-bold text-[#C084FC] mt-0.5">
                  {formatINR(selectedPlayer.wins)}
                </div>
              </div>
              <div className="bg-[#050507] rounded-xl p-3.5">
                <div className="text-[11px] text-[#9C94B8]">Total Deposited</div>
                <div className="font-mono text-lg font-bold text-white mt-0.5">
                  {formatINR(selectedPlayer.totalDeposited)}
                </div>
              </div>
            </div>

            {/* Record Verified Deposit */}
            <form
              onSubmit={handleDepositSubmit}
              className="pt-3 border-t border-[#241D35] space-y-2.5"
            >
              <div className="text-xs font-semibold text-white">
                Log Verified Deposit &amp; Credit Coins
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2.5">
                <input
                  type="number"
                  min={1}
                  aria-label="Deposit amount"
                  value={depositAmt}
                  onChange={(e) => setDepositAmt(e.target.value)}
                  placeholder="Amount (₹)"
                  className="bg-[#050507] border border-[#241D35] rounded-lg px-3 py-2 text-xs font-mono text-white placeholder:text-[#5A5273] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
                />
                <input
                  type="text"
                  aria-label="Deposit reference ID"
                  value={depositRef}
                  onChange={(e) => setDepositRef(e.target.value)}
                  placeholder="Reference / UTR ID"
                  className="bg-[#050507] border border-[#241D35] rounded-lg px-3 py-2 text-xs font-mono text-white placeholder:text-[#5A5273] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 bg-[#A855F7] hover:bg-[#9333EA] text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Deposit</span>
                </button>
              </div>
            </form>

            {/* Match & Deposit History */}
            <div className="flex-1 overflow-y-auto space-y-4 pt-2 border-t border-[#241D35]">
              <div>
                <h3 className="text-xs font-semibold text-white mb-2">
                  Match History
                </h3>
                {selectedPlayerMatches.length === 0 ? (
                  <p className="text-xs text-[#9C94B8]">No matches recorded for this player yet.</p>
                ) : (
                  <div className="divide-y divide-[#241D35]/70">
                    {selectedPlayerMatches.map((m) => {
                      const won = m.winnerPlayerId === selectedPlayer.id || m.winner === selectedPlayer.ign;
                      return (
                        <div key={m.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <div className="font-semibold text-white truncate">
                              <span className="font-mono text-[#C084FC] mr-1.5">{m.code}</span>
                              {m.title}
                            </div>
                            <div className="text-[#9C94B8] tabular-nums">
                              {m.mode} · {m.map} · {formatMatchTime(m.time)}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            {won ? (
                              <span className="inline-flex items-center gap-1 font-mono font-bold text-[#34D399]">
                                <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Won {formatINR(m.prize)}</span>
                              </span>
                            ) : (
                              <span className="font-mono text-[#9C94B8]">{m.status}</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {selectedPlayerDeposits.length > 0 ? (
                <div className="pt-3 border-t border-[#241D35]">
                  <h3 className="text-xs font-semibold text-white mb-2">
                    Recent Deposits
                  </h3>
                  <div className="divide-y divide-[#241D35]/70">
                    {selectedPlayerDeposits.map((d) => (
                      <div key={d.id} className="py-2 flex items-center justify-between text-xs tabular-nums">
                        <span className="font-mono text-[#9C94B8]">
                          {d.ref} · {formatDateTimeShort(d.createdAt)}
                        </span>
                        <span className="font-mono font-bold text-white">
                          +{formatINR(d.amt)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={banTarget !== null}
        title={banTarget?.banned ? 'Unban Player?' : 'Ban Player?'}
        message={
          banTarget
            ? banTarget.banned
              ? `Restore tournament access for ${banTarget.ign} (UID ${banTarget.uid})?`
              : `Ban ${banTarget.ign} (UID ${banTarget.uid})? Banned players cannot be selected as match winners or registered into new lobbies.`
            : ''
        }
        confirmLabel={banTarget?.banned ? 'Unban Player' : 'Ban Player'}
        tone={banTarget?.banned ? 'primary' : 'danger'}
        onCancel={() => setBanTarget(null)}
        onConfirm={() => {
          if (banTarget) {
            onToggleBan(banTarget.id);
            setBanTarget(null);
          }
        }}
      />
    </div>
  );
}
