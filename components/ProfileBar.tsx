"use client";

import { useState } from "react";
import { useScoreActions, useScoreState } from "@/context/ScoreContext";
import { PRESET_PROFILES } from "@/lib/credit-engine";

export function ProfileBar() {
  const { profile } = useScoreState();
  const { selectPreset, updateProfile } = useScoreActions();
  const [editing, setEditing] = useState(false);

  return (
    <section className="border-b border-zinc-800 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-zinc-500">
            Select Scenario or Edit Numbers
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="text-xs font-mono text-zinc-300 underline decoration-zinc-600 underline-offset-4 hover:text-white"
        >
          {editing ? "Hide inputs" : "Customize inputs"}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {PRESET_PROFILES.map((preset) => {
          const active = preset.id === profile.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => selectPreset(preset)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "bg-lime-300 text-zinc-950"
                  : "border border-zinc-800 text-zinc-300 hover:border-zinc-600 hover:text-white"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {editing && (
        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-zinc-800/80 pt-5 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            <span>Has Bureau Score</span>
            <select
              value={profile.hasScore ? "yes" : "no"}
              onChange={(e) =>
                updateProfile({
                  hasScore: e.target.value === "yes",
                  score: e.target.value === "yes" ? profile.score || 720 : 0,
                })
              }
              className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100 outline-none focus:border-lime-300"
            >
              <option value="yes">Yes (Scored)</option>
              <option value="no">No Score Found</option>
            </select>
          </label>

          {profile.hasScore && (
            <label className="flex flex-col gap-1 text-xs text-zinc-400">
              <span>Current Score (300–900)</span>
              <input
                type="number"
                min={300}
                max={900}
                value={profile.score}
                onChange={(e) =>
                  updateProfile({
                    score: Math.min(
                      900,
                      Math.max(300, Number(e.target.value) || 300)
                    ),
                  })
                }
                className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100 outline-none focus:border-lime-300"
              />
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
              className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100 outline-none focus:border-lime-300"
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
              className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100 outline-none focus:border-lime-300"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            <span>Statement Day (1–28)</span>
            <input
              type="number"
              min={1}
              max={28}
              value={profile.statementDay}
              onChange={(e) =>
                updateProfile({
                  statementDay: Math.min(
                    28,
                    Math.max(1, Number(e.target.value) || 1)
                  ),
                })
              }
              className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100 outline-none focus:border-lime-300"
            />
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
              className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100 outline-none focus:border-lime-300"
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
                  activeOverdueAmount: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100 outline-none focus:border-lime-300"
            />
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
              className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100 outline-none focus:border-lime-300"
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
              className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100 outline-none focus:border-lime-300"
            />
          </label>

          {profile.hasHomeLoan && (
            <label className="flex flex-col gap-1 text-xs text-zinc-400">
              <span>Current Loan Rate (%)</span>
              <input
                type="number"
                min={5}
                max={18}
                step={0.05}
                value={profile.loanRate}
                onChange={(e) =>
                  updateProfile({
                    loanRate: Math.max(5, Number(e.target.value) || 8.5),
                  })
                }
                className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100 outline-none focus:border-lime-300"
              />
            </label>
          )}
        </div>
      )}
    </section>
  );
}
