import { useEffect } from 'react';
import { LogIn, Play, Sparkles } from 'lucide-react';
import type { User } from 'firebase/auth';
import { SwisLogo } from './SwisLogo';

interface TitleScreenProps {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  onStartGame: () => void;
  onSignIn: () => void;
}

export function TitleScreen({
  user,
  authReady,
  authBusy,
  authError,
  onStartGame,
  onSignIn,
}: TitleScreenProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStartGame();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStartGame]);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10">
      {/* Top calm sky lockup */}
      <div className="flex flex-col items-center pt-2 text-center">
        <SwisLogo />
        <p className="mt-3 rounded-xl bg-slate-900/80 px-4 py-1.5 text-sm font-semibold text-sky-100 shadow-lg">
          Build Your Pod · Adopt Pets · Race Crazy Run · Deliver Pizzas
        </p>
      </div>

      {/* Bottom CTA panel keeping center 3D island panoramic */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-md flex-col items-center gap-3 rounded-3xl border-4 border-white bg-slate-900/90 p-5 text-white shadow-2xl">
        <button
          type="button"
          onClick={onStartGame}
          className="flex w-full items-center justify-center gap-2.5 rounded-2xl border-b-4 border-amber-600 bg-amber-400 px-6 py-3.5 font-display text-xl font-bold text-slate-950 transition-transform active:translate-y-0.5 hover:bg-amber-300"
        >
          <Play className="h-6 w-6 fill-slate-950" />
          Enter SWIS Island
        </button>

        {authReady && !user && (
          <button
            type="button"
            disabled={authBusy}
            onClick={onSignIn}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-sky-400 bg-sky-500/20 px-5 py-2.5 text-sm font-bold text-sky-200 transition-colors hover:bg-sky-500/35 disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            {authBusy ? 'Connecting Google...' : 'Sign in with Google to Save Progress'}
          </button>
        )}

        {user && (
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
            <Sparkles className="h-4 w-4" />
            Signed in as {user.displayName || 'SWIS Explorer'} · Cloud Save Ready
          </div>
        )}

        {authError && (
          <p className="text-center text-xs font-semibold text-rose-300">{authError}</p>
        )}

        <p className="text-center text-xs font-medium tracking-wide text-slate-300">
          WASD Move · Space Jump · E Interact · Drag Look · Esc Pause
        </p>
      </div>
    </div>
  );
}
