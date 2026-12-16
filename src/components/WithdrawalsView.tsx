import { useState } from 'react';
import { CheckCircle2, Clock, Copy, History, XCircle } from 'lucide-react';
import type {
  PlayerRecord,
  TransactionRecord,
  WithdrawalRecord,
  WithdrawalStatus,
} from '../types';
import { formatDateTimeShort, formatINR } from '../data/seed';
import { ConfirmDialog } from './ConfirmDialog';

interface WithdrawalsViewProps {
  withdrawals: WithdrawalRecord[];
  players: PlayerRecord[];
  transactions: TransactionRecord[];
  onMarkPaid: (id: number, utr: string) => boolean;
  onReject: (id: number) => void;
  onNotify: (msg: string) => void;
}

type WithdrawalFilter = 'All' | WithdrawalStatus;

export function WithdrawalsView({
  withdrawals,
  players,
  transactions,
  onMarkPaid,
  onReject,
  onNotify,
}: WithdrawalsViewProps) {
  const [filter, setFilter] = useState<WithdrawalFilter>('All');
  const [utrInputs, setUtrInputs] = useState<Record<number, string>>({});
  const [approveTarget, setApproveTarget] = useState<{
    withdrawal: WithdrawalRecord;
    playerName: string;
    utr: string;
  } | null>(null);
  const [rejectTarget, setRejectTarget] = useState<{
    withdrawal: WithdrawalRecord;
    playerName: string;
  } | null>(null);

  const getPlayer = (pid: number) => players.find((p) => p.id === pid);

  const filtered = withdrawals.filter((w) =>
    filter === 'All' ? true : w.st === filter
  );

  const handleCopyUpi = async (upi: string) => {
    try {
      await navigator.clipboard.writeText(upi);
      onNotify(`UPI ID ${upi} copied to clipboard.`);
    } catch {
      onNotify('Failed to copy UPI ID.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#0B0B10] border border-[#241D35] rounded-lg overflow-x-auto max-w-full">
          {(
            [
              ['All', 'All'],
              ['Pending', 'Pending Requests'],
              ['Paid', 'Approved Requests'],
              ['Rejected', 'Rejected Requests'],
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

        <div className="text-xs text-[#9C94B8] tabular-nums">
          Pending Total:{' '}
          <span className="font-mono font-bold text-[#C084FC]">
            {formatINR(
              withdrawals
                .filter((w) => w.st === 'Pending')
                .reduce((sum, w) => sum + w.amt, 0)
            )}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#0B0B10] border border-[#241D35] rounded-2xl p-10 text-center text-sm text-[#9C94B8]">
          No withdrawal requests found in this category.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((w) => {
            const p = getPlayer(w.pid);
            const playerName = p?.ign ?? `Player #${w.pid}`;
            const utrValue = utrInputs[w.id] ?? '';

            return (
              <article
                key={w.id}
                className="bg-[#0B0B10] border border-[#241D35] rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-mono text-xl font-bold text-[#C084FC] tabular-nums">
                        {formatINR(w.amt)}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        {playerName}
                      </span>
                      {p ? (
                        <span className="text-xs font-mono text-[#9C94B8] tabular-nums">
                          UID {p.uid}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#9C94B8]">
                      <span className="inline-flex items-center gap-1.5">
                        <span>UPI:</span>
                        <span className="font-mono text-white">{w.upi}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyUpi(w.upi)}
                          title="Copy UPI ID"
                          aria-label={`Copy ${w.upi}`}
                          className="text-[#9C94B8] hover:text-white transition-colors cursor-pointer p-1 rounded"
                        >
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        Requested {formatDateTimeShort(w.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {w.st === 'Paid' ? (
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34D399]">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>Approved · Paid</span>
                        {w.ref ? (
                          <span className="font-mono text-[#9C94B8]">· UTR {w.ref}</span>
                        ) : null}
                      </div>
                    ) : w.st === 'Rejected' ? (
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FB7185]">
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                        <span>Rejected · Refunded</span>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FBBF24]">
                        <Clock className="w-4 h-4" aria-hidden="true" />
                        <span>Pending Review</span>
                      </div>
                    )}
                  </div>
                </div>

                {w.st === 'Pending' ? (
                  <div className="pt-4 border-t border-[#241D35] space-y-3">
                    <label className="block">
                      <span className="block text-xs font-medium text-[#9C94B8] mb-1.5">
                        Complete UPI transfer externally, then enter verified 12-digit UTR before approving
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={12}
                        value={utrValue}
                        onChange={(e) =>
                          setUtrInputs((prev) => ({ ...prev, [w.id]: e.target.value }))
                        }
                        placeholder="12-digit UTR number (e.g. 432198765432)"
                        className="w-full sm:max-w-md bg-[#050507] border border-[#241D35] rounded-lg px-3.5 py-2 text-sm font-mono text-white placeholder:text-[#5A5273] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
                      />
                    </label>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          const trimmed = utrValue.trim();
                          if (!/^\d{12}$/.test(trimmed)) {
                            onNotify('Enter a valid 12-digit UTR number before approving.');
                            return;
                          }
                          setApproveTarget({
                            withdrawal: w,
                            playerName,
                            utr: trimmed,
                          });
                        }}
                        className="bg-[#A855F7] hover:bg-[#9333EA] text-white text-sm font-bold px-4 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_0_20px_-6px_rgba(168,85,247,0.75)]"
                      >
                        Approve &amp; Mark Paid
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setRejectTarget({
                            withdrawal: w,
                            playerName,
                          })
                        }
                        className="text-sm font-semibold px-4 py-2 rounded-lg border border-[#241D35] text-white hover:border-[#FB7185]/70 hover:text-[#FB7185] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Reject &amp; Refund
                      </button>
                    </div>
                  </div>
                ) : w.processedAt ? (
                  <div className="pt-3 border-t border-[#241D35] text-xs text-[#9C94B8] tabular-nums">
                    Processed on {formatDateTimeShort(w.processedAt)}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {/* Transaction History Ledger */}
      <section className="bg-[#0B0B10] border border-[#241D35] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#241D35] flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2">
            <History className="w-4 h-4 text-[#C084FC]" aria-hidden="true" />
            <h2 className="text-sm sm:text-base font-semibold text-white">Transaction History</h2>
          </div>
          <span className="text-xs font-mono text-[#9C94B8] tabular-nums">
            {transactions.length} records
          </span>
        </div>

        {transactions.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#9C94B8]">
            No wallet transactions recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#241D35] text-xs font-medium text-[#9C94B8]">
                  <th className="py-3 px-5">Type</th>
                  <th className="py-3 px-4">Player</th>
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4">Details</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#241D35]/70 text-xs">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#13101D] transition-colors">
                    <td className="py-3 px-5 font-semibold whitespace-nowrap">
                      <span
                        className={
                          tx.kind === 'Payout'
                            ? 'text-[#34D399]'
                            : tx.kind === 'Refund'
                              ? 'text-[#FB7185]'
                              : tx.kind === 'Prize'
                                ? 'text-[#C084FC]'
                                : 'text-white'
                        }
                      >
                        {tx.kind}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-white whitespace-nowrap">
                      {tx.playerName}
                    </td>
                    <td className="py-3 px-4 font-mono text-[#9C94B8] whitespace-nowrap">
                      {tx.ref || '—'}
                    </td>
                    <td className="py-3 px-4 text-[#9C94B8]">{tx.note}</td>
                    <td className="py-3 px-4 text-[#9C94B8] whitespace-nowrap tabular-nums">
                      {formatDateTimeShort(tx.createdAt)}
                    </td>
                    <td className="py-3 px-5 text-right font-mono font-bold text-white whitespace-nowrap tabular-nums">
                      {formatINR(tx.amt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={approveTarget !== null}
        title="Confirm Withdrawal Approval"
        message={
          approveTarget
            ? `Mark ${formatINR(approveTarget.withdrawal.amt)} withdrawal for ${approveTarget.playerName} (${approveTarget.withdrawal.upi}) as Paid with verified UTR ${approveTarget.utr}? Duplicate payouts are locked once approved.`
            : ''
        }
        confirmLabel="Confirm Payout"
        onCancel={() => setApproveTarget(null)}
        onConfirm={() => {
          if (approveTarget) {
            onMarkPaid(approveTarget.withdrawal.id, approveTarget.utr);
            setApproveTarget(null);
          }
        }}
      />

      <ConfirmDialog
        open={rejectTarget !== null}
        title="Reject & Refund Withdrawal?"
        message={
          rejectTarget
            ? `Reject ${formatINR(rejectTarget.withdrawal.amt)} request from ${rejectTarget.playerName}? The requested balance will be refunded back to the player's coins and winnings.`
            : ''
        }
        confirmLabel="Reject & Refund"
        tone="danger"
        onCancel={() => setRejectTarget(null)}
        onConfirm={() => {
          if (rejectTarget) {
            onReject(rejectTarget.withdrawal.id);
            setRejectTarget(null);
          }
        }}
      />
    </div>
  );
}
