import React, { useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';

interface SettingsViewProps {
  whatsapp: string;
  rules: string;
  onSaveSettings: (wa: string, rules: string) => boolean;
  onResetDemo: () => void;
}

export function SettingsView({
  whatsapp,
  rules,
  onSaveSettings,
  onResetDemo,
}: SettingsViewProps) {
  const [waInput, setWaInput] = useState(whatsapp);
  const [rulesInput, setRulesInput] = useState(rules);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    setWaInput(whatsapp);
    setRulesInput(rules);
  }, [whatsapp, rules]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(waInput.trim(), rulesInput);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <form
        onSubmit={handleSubmit}
        className="bg-[#0B0B10] border border-[#241D35] rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div>
          <h2 className="text-base font-semibold text-white">Support &amp; Tournament Rules</h2>
          <p className="text-xs text-[#9C94B8] mt-0.5">
            Configuration is persisted directly to browser storage for this admin console.
          </p>
        </div>

        <label className="block">
          <span className="block text-xs font-medium text-[#9C94B8] mb-1.5">
            WhatsApp Support Number (12 digits with 91 prefix)
          </span>
          <input
            type="text"
            inputMode="numeric"
            maxLength={12}
            value={waInput}
            onChange={(e) => setWaInput(e.target.value)}
            placeholder="919876543210"
            className="w-full bg-[#050507] border border-[#241D35] rounded-lg px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-[#5A5273] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
          />
        </label>

        <label className="block">
          <span className="block text-xs font-medium text-[#9C94B8] mb-1.5">
            Tournament Rules
          </span>
          <textarea
            rows={7}
            value={rulesInput}
            onChange={(e) => setRulesInput(e.target.value)}
            className="w-full bg-[#050507] border border-[#241D35] rounded-lg px-3.5 py-2.5 text-sm text-white leading-relaxed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7] resize-y"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#241D35]">
          <button
            type="submit"
            className="inline-flex items-center gap-2 bg-[#A855F7] hover:bg-[#9333EA] text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_0_20px_-6px_rgba(168,85,247,0.75)]"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>Save Settings</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-2 text-xs font-semibold px-3.5 py-2.5 rounded-lg border border-[#241D35] text-[#9C94B8] hover:text-white hover:border-[#FB7185]/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Initial Data</span>
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset Admin Data?"
        message="This will restore matches, players, withdrawals, deposits, and rules back to the initial baseline records. Any unsaved changes will be lost."
        confirmLabel="Reset Data"
        tone="danger"
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          setConfirmResetOpen(false);
          onResetDemo();
        }}
      />
    </div>
  );
}
