import { LogIn, LogOut, MapPin, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { User } from 'firebase/auth';

interface PauseModalProps {
  user: User | null;
  muted: boolean;
  onResume: () => void;
  onTeleportPlaza: () => void;
  onToggleMute: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  user,
  muted,
  onResume,
  onTeleportPlaza,
  onToggleMute,
  onSignIn,
  onSignOut,
  onReturnTitle,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4">
      <div className="w-full max-w-sm rounded-3xl border-4 border-white bg-slate-900 p-6 text-white shadow-2xl">
        <h2 className="text-center font-display text-2xl font-bold text-amber-300">SWIS Menu</h2>
        <p className="mt-1 text-center text-xs text-slate-400">
          WASD Move · Space Jump · E Interact · Drag Look · H Hide Dock
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex items-center justify-center gap-2 rounded-xl bg-amber-400 py-2.5 font-display text-base font-bold text-slate-950 hover:bg-amber-300"
          >
            <Play className="h-4 w-4 fill-slate-950" />
            Resume Exploring
          </button>

          <button
            type="button"
            onClick={onTeleportPlaza}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-800 py-2.5 text-sm font-bold text-sky-200 hover:bg-slate-700"
          >
            <MapPin className="h-4 w-4" />
            Warp to Central Plaza
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-800 py-2.5 text-sm font-bold text-slate-200 hover:bg-slate-700"
          >
            {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-300" />}
            {muted ? 'Sound: Muted' : 'Sound: On'}
          </button>

          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="flex items-center justify-center gap-2 rounded-xl bg-slate-800 py-2.5 text-sm font-bold text-rose-300 hover:bg-slate-700"
            >
              <LogOut className="h-4 w-4" />
              Sign Out ({user.displayName || 'Google'})
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="flex items-center justify-center gap-2 rounded-xl bg-sky-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400"
            >
              <LogIn className="h-4 w-4" />
              Sign in with Google
            </button>
          )}

          <button
            type="button"
            onClick={onReturnTitle}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 py-2 text-xs font-bold text-slate-400 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Return to Title Screen
          </button>
        </div>
      </div>
    </div>
  );
}
