"use client";

import { useMemo } from "react";
import { useScoreActions, useScoreState } from "@/context/ScoreContext";
import {
  PRESET_PROFILES,
  ProfileField,
  validateProfile,
} from "@/lib/credit-engine";

interface ScenarioDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function ScenarioDrawer({ open, onClose }: ScenarioDrawerProps) {
  const { profile } = useScoreState();
  const { selectPreset, updateProfile } = useScoreActions();

  const warningsByField = useMemo(() => {
    const map: Partial<Record<ProfileField, string>> = {};
    for (const w of validateProfile(profile)) {
      map[w.field] = w.message;
    }
    return map;
  }, [profile]);

  if (!open) return null;

  const warningCount = Object.keys(warningsByField).length;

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
                    onClick={() => selectPreset(preset)}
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
                  value={profile.hasScore ? "yes" : "no"}
                  onChange={(e) =>
                    updateProfile({
                      hasScore: e.target.value === "yes",
                      score:
                        e.target.value === "yes" ? profile.score || 720 : 0,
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

              {profile.hasScore && (
                <label className="flex flex-col gap-1 text-xs text-zinc-400">
                  <span>Current Score (300–900)</span>
                  <input
                    type="number"
                    min={300}
                    max={900}
                    value={profile.score || ""}
                    onChange={(e) =>
                      updateProfile({ score: Number(e.target.value) || 0 })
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
                  value={profile.cardLimit}
                  onChange={(e) =>
                    updateProfile({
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
                  value={profile.cardSpend}
                  onChange={(e) =>
                    updateProfile({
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
                  value={profile.statementDay || ""}
                  onChange={(e) =>
                    updateProfile({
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
                  value={profile.recentInquiries}
                  onChange={(e) =>
                    updateProfile({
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
                  value={profile.activeOverdueAmount}
                  onChange={(e) =>
                    updateProfile({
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
                  value={profile.hasUnresolvedSettled ? "yes" : "no"}
                  onChange={(e) =>
                    updateProfile({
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
                  value={profile.loanPrincipal}
                  onChange={(e) => {
                    const val = Math.max(0, Number(e.target.value) || 0);
                    updateProfile({
                      loanPrincipal: val,
                      hasHomeLoan: val > 0,
                      loanRate: profile.loanRate || 8.85,
                      loanRemainingYears: profile.loanRemainingYears || 15,
                    });
                  }}
                  className={inputClass()}
                />
              </label>

              {profile.hasHomeLoan && (
                <label className="flex flex-col gap-1 text-xs text-zinc-400">
                  <span>Current Loan Rate (%)</span>
                  <input
                    type="number"
                    min={6}
                    max={18}
                    step={0.05}
                    value={profile.loanRate || ""}
                    onChange={(e) =>
                      updateProfile({ loanRate: Number(e.target.value) || 0 })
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
      </div>
    </div>
  );
}
