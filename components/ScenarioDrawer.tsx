"use client";

import { useMemo, useState } from "react";
import { useScoreActions, useScoreState } from "@/context/ScoreContext";
import {
  PRESET_PROFILES,
  ProfileField,
  UserCreditProfile,
  validateProfile,
} from "@/lib/credit-engine";

interface ScenarioDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function ScenarioDrawer({ open, onClose }: ScenarioDrawerProps) {
  const { profile } = useScoreState();

  if (!open) return null;

  return (
    <ScenarioDrawerBody
      key={profile.id}
      profile={profile}
      onClose={onClose}
    />
  );
}

interface ScenarioDrawerBodyProps {
  profile: UserCreditProfile;
  onClose: () => void;
}

function ScenarioDrawerBody({ profile, onClose }: ScenarioDrawerBodyProps) {
  const { selectPreset, updateProfile } = useScoreActions();
  const [draft, setDraft] = useState<UserCreditProfile>(profile);

  const warningsByField = useMemo(() => {
    const map: Partial<Record<ProfileField, string>> = {};
    for (const w of validateProfile(draft)) {
      map[w.field] = w.message;
    }
    return map;
  }, [draft]);

  const warningCount = Object.keys(warningsByField).length;
  const hasChanges = JSON.stringify(draft) !== JSON.stringify(profile);
  const canSave = hasChanges && warningCount === 0;

  function patchDraft(patch: Partial<UserCreditProfile>) {
    setDraft((prev) => ({ ...prev, ...patch }));
  }

  function handleSelectPreset(preset: UserCreditProfile) {
    selectPreset(preset);
    setDraft(preset);
  }

  function handleSave() {
    if (!canSave) return;
    updateProfile(draft);
    onClose();
  }

  const inputClass = (field?: ProfileField) =>
    `rounded border bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100 outline-none focus:border-lime-300 ${
      field && warningsByField[field]
        ? "border-amber-300/70"
        : "border-zinc-800"
    }`;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-start bg-black/70"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-r border-zinc-800 bg-zinc-950 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-lime-300">
              Demo Controls
            </p>
            <h2 className="mt-0.5 text-base font-semibold text-white">
              Scenario & Credit Inputs
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-mono text-zinc-400 hover:text-white"
          >
            Close [ESC]
          </button>
        </div>

        <div className="mt-5 flex-1 space-y-6 overflow-y-auto pr-1">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              Preset Profiles
            </p>
            <div className="mt-2.5 space-y-2">
              {PRESET_PROFILES.map((preset) => {
                const active = preset.id === profile.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`w-full border px-3 py-2.5 text-left transition-colors ${
                      active
                        ? "border-lime-300/60 bg-lime-300/10 text-white"
                        : "border-zinc-800 text-zinc-300 hover:border-zinc-600 hover:text-white"
                    }`}
                  >
                    <div className="text-xs font-medium">{preset.label}</div>
                    <div className="mt-0.5 text-[11px] text-zinc-400">
                      {preset.tagline}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-zinc-800/80 pt-5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                Customize Active Inputs
              </p>
              {warningCount > 0 && (
                <span className="font-mono text-[11px] text-amber-300">
                  {warningCount} warning{warningCount > 1 ? "s" : ""}
                </span>
              )}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3.5">
              <label className="flex flex-col gap-1 text-xs text-zinc-400">
                <span>Has Bureau Score</span>
                <select
                  value={draft.hasScore ? "yes" : "no"}
                  onChange={(e) =>
                    patchDraft({
                      hasScore: e.target.value === "yes",
                      score:
                        e.target.value === "yes" ? draft.score || 720 : 0,
                    })
                  }
                  className={inputClass("hasScore")}
                >
                  <option value="yes">Yes (Scored)</option>
                  <option value="no">No Score Found</option>
                </select>
                {warningsByField.hasScore && (
                  <span className="text-[11px] leading-snug text-amber-300">
                    {warningsByField.hasScore}
                  </span>
                )}
              </label>

              {draft.hasScore && (
                <label className="flex flex-col gap-1 text-xs text-zinc-400">
                  <span>Current Score (300–900)</span>
                  <input
                    type="number"
                    min={300}
                    max={900}
                    value={draft.score || ""}
                    onChange={(e) =>
                      patchDraft({ score: Number(e.target.value) || 0 })
                    }
                    className={inputClass("score")}
                  />
                  {warningsByField.score && (
                    <span className="text-[11px] leading-snug text-amber-300">
                      {warningsByField.score}
                    </span>
                  )}
                </label>
              )}

              <label className="flex flex-col gap-1 text-xs text-zinc-400">
                <span>Total Card Limit (₹)</span>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={draft.cardLimit}
                  onChange={(e) =>
                    patchDraft({
                      cardLimit: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={inputClass("cardLimit")}
                />
              </label>

              <label className="flex flex-col gap-1 text-xs text-zinc-400">
                <span>Current Card Spend (₹)</span>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={draft.cardSpend}
                  onChange={(e) =>
                    patchDraft({
                      cardSpend: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={inputClass("cardSpend")}
                />
                {warningsByField.cardSpend && (
                  <span className="text-[11px] leading-snug text-amber-300">
                    {warningsByField.cardSpend}
                  </span>
                )}
              </label>

              <label className="flex flex-col gap-1 text-xs text-zinc-400">
                <span>Statement Day (1–28)</span>
                <input
                  type="number"
                  min={1}
                  max={28}
                  value={draft.statementDay || ""}
                  onChange={(e) =>
                    patchDraft({
                      statementDay: Number(e.target.value) || 0,
                    })
                  }
                  className={inputClass("statementDay")}
                />
                {warningsByField.statementDay && (
                  <span className="text-[11px] leading-snug text-amber-300">
                    {warningsByField.statementDay}
                  </span>
                )}
              </label>

              <label className="flex flex-col gap-1 text-xs text-zinc-400">
                <span>Inquiries (Last 6 mo)</span>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={draft.recentInquiries}
                  onChange={(e) =>
                    patchDraft({
                      recentInquiries: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={inputClass()}
                />
              </label>

              <label className="flex flex-col gap-1 text-xs text-zinc-400">
                <span>Active Overdue EMI (₹)</span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={draft.activeOverdueAmount}
                  onChange={(e) =>
                    patchDraft({
                      activeOverdueAmount: Math.max(
                        0,
                        Number(e.target.value) || 0
                      ),
                    })
                  }
                  className={inputClass("activeOverdueAmount")}
                />
                {warningsByField.activeOverdueAmount && (
                  <span className="text-[11px] leading-snug text-amber-300">
                    {warningsByField.activeOverdueAmount}
                  </span>
                )}
              </label>

              <label className="flex flex-col gap-1 text-xs text-zinc-400">
                <span>&ldquo;Settled&rdquo; Tag on Report</span>
                <select
                  value={draft.hasUnresolvedSettled ? "yes" : "no"}
                  onChange={(e) =>
                    patchDraft({
                      hasUnresolvedSettled: e.target.value === "yes",
                    })
                  }
                  className={inputClass()}
                >
                  <option value="no">No</option>
                  <option value="yes">Yes (Unresolved)</option>
                </select>
              </label>

              <label className="flex flex-col gap-1 text-xs text-zinc-400">
                <span>Home Loan Balance (₹)</span>
                <input
                  type="number"
                  min={0}
                  step={100000}
                  value={draft.loanPrincipal}
                  onChange={(e) => {
                    const val = Math.max(0, Number(e.target.value) || 0);
                    patchDraft({
                      loanPrincipal: val,
                      hasHomeLoan: val > 0,
                      loanRate: draft.loanRate || 8.85,
                      loanRemainingYears: draft.loanRemainingYears || 15,
                    });
                  }}
                  className={inputClass()}
                />
              </label>

              {draft.hasHomeLoan && (
                <label className="flex flex-col gap-1 text-xs text-zinc-400">
                  <span>Current Loan Rate (%)</span>
                  <input
                    type="number"
                    min={6}
                    max={18}
                    step={0.05}
                    value={draft.loanRate || ""}
                    onChange={(e) =>
                      patchDraft({ loanRate: Number(e.target.value) || 0 })
                    }
                    className={inputClass("loanRate")}
                  />
                  {warningsByField.loanRate && (
                    <span className="text-[11px] leading-snug text-amber-300">
                      {warningsByField.loanRate}
                    </span>
                  )}
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Save footer — only applies when all values are valid */}
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-zinc-800 pt-4">
          <button
            type="button"
            onClick={() => setDraft(profile)}
            disabled={!hasChanges}
            className="font-mono text-xs text-zinc-400 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!canSave}
            className="rounded-full bg-lime-300 px-4 py-2 text-xs font-medium text-zinc-950 transition-colors hover:bg-lime-200 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
          >
            {warningCount > 0
              ? "Fix warnings to save"
              : hasChanges
                ? "Save changes"
                : "Saved"}
          </button>
        </div>
      </div>
    </div>
  );
}
