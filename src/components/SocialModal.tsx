import { LogIn, Pizza, Trophy, Users, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { PlayerSaveData, PlazaProfileData } from '../types/game';

interface SocialModalProps {
  user: User | null;
  save: PlayerSaveData;
  profiles: PlazaProfileData[];
  onSignIn: () => void;
  onClose: () => void;
}

export function SocialModal({
  user,
  save,
  profiles,
  onSignIn,
  onClose,
}: SocialModalProps) {
  const sorted = [...profiles].sort((a, b) => b.xp - a.xp);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
      <div className="flex max-h-[86vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border-4 border-amber-400 bg-slate-900 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-amber-300" />
            <div>
              <h2 className="font-display text-xl font-bold text-amber-300">SWIS Plaza & Leaderboard</h2>
              <p className="text-xs text-slate-400">Explorers synced across the island</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 p-2 text-slate-300 hover:bg-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          {!user ? (
            <div className="rounded-2xl border-2 border-sky-400/50 bg-slate-800 p-4 text-center">
              <p className="text-sm font-semibold text-sky-100">
                Sign in with Google to appear in the SWIS Plaza, sync your Pod House, and join the global leaderboard!
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-300"
              >
                <LogIn className="h-4 w-4" />
                Sign in with Google
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-2xl border border-emerald-500/40 bg-emerald-950/30 px-4 py-3 text-xs">
              <div>
                <span className="font-bold text-emerald-300">Your Plaza Card: </span>
                <span className="font-semibold text-white">{save.nickname}</span>
              </div>
              <div className="flex items-center gap-3 font-bold tabular-nums text-slate-200">
                <span>{save.xp} XP</span>
                <span>{save.pizzasDelivered} Pizzas</span>
                <span>{save.bestObbyTime ? `${save.bestObbyTime}s Obby` : 'No Obby Time'}</span>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {sorted.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-6 text-center text-xs text-slate-400">
                No synced plaza explorers yet. Sign in to claim the #1 spot on SWIS Island!
              </div>
            ) : (
              sorted.map((p, idx) => (
                <div
                  key={p.uid}
                  className="flex items-center justify-between rounded-2xl border border-slate-700 bg-slate-800/80 px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-center font-display text-base font-bold text-amber-300 tabular-nums">
                      #{idx + 1}
                    </span>
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-white font-display text-sm font-bold"
                      style={{ backgroundColor: p.avatar.shirtColor }}
                    >
                      {p.nickname.slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{p.nickname}</div>
                      <div className="text-[11px] text-slate-400">
                        Pet: {p.petType === 'none' ? 'None' : p.petType}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
                    <span className="text-indigo-300">{p.xp} XP</span>
                    <span className="flex items-center gap-1 text-rose-300">
                      <Pizza className="h-3.5 w-3.5" />
                      {p.pizzasDelivered}
                    </span>
                    {p.bestObbyTime !== null && (
                      <span className="flex items-center gap-1 text-amber-300">
                        <Trophy className="h-3.5 w-3.5" />
                        {p.bestObbyTime}s
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
