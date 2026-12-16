import React, { useState } from 'react';
import { Lock, ArrowRight, Shield } from 'lucide-react';

interface PinGateProps {
  onUnlock: (pin: string) => boolean;
}

export function PinGate({ onUnlock }: PinGateProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = pin.trim();
    if (!trimmed) {
      setError('Please enter your Admin PIN.');
      return;
    }
    const ok = onUnlock(trimmed);
    if (!ok) {
      setError('Invalid PIN. Use demo PIN 1234 to continue.');
      setPin('');
    }
  };

  return (
    <div className="relative min-h-screen bg-[#050507] text-white flex items-center justify-center p-4 sm:p-6 overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[540px] h-[340px] rounded-full bg-[#A855F7]/15 blur-[120px]"
      />

      <div className="relative w-full max-w-md bg-[#0B0B10] border border-[#241D35] rounded-2xl p-6 sm:p-8 shadow-[0_24px_80px_-24px_rgba(168,85,247,0.3)]">
        <div className="flex items-center justify-between mb-5">
          <h1 className="font-display italic font-extrabold text-3xl tracking-wide text-white">
            BATTLE<span className="text-[#B64CFF]">ZONE</span>
          </h1>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C084FC]">
            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Admin Access</span>
          </span>
        </div>

        <p className="text-sm text-[#9C94B8] mb-6 leading-relaxed">
          Sign in with your Admin PIN to manage tournament schedules, room credentials, player accounts, and UPI payouts.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-pin"
              className="block text-xs font-medium text-[#9C94B8] mb-2"
            >
              Admin PIN
            </label>
            <div className="relative">
              <Lock
                className="w-4 h-4 text-[#9C94B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="admin-pin"
                type="password"
                inputMode="numeric"
                autoFocus
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter PIN (1234)"
                className="w-full bg-[#050507] border border-[#241D35] rounded-lg pl-10 pr-4 py-2.5 text-sm font-mono tracking-widest text-white placeholder:text-[#5A5273] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7] focus:border-[#A855F7] transition-colors"
              />
            </div>
            {error ? (
              <p className="mt-2 text-xs text-[#FB7185]" role="alert">
                {error}
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 bg-[#A855F7] hover:bg-[#9333EA] text-white font-semibold text-sm py-2.5 px-4 rounded-lg transition-all cursor-pointer shadow-[0_0_24px_-6px_rgba(168,85,247,0.75)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10] whitespace-nowrap"
          >
            <span>Unlock Admin Panel</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#241D35] flex items-center justify-between text-xs text-[#9C94B8]">
          <span>LocalStorage Persistence</span>
          <span className="font-mono text-[#D8B4FE]">Default PIN: 1234</span>
        </div>
      </div>
    </div>
  );
}
