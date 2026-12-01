import { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Coins,
  Gem,
  Heart,
  Home,
  LogIn,
  MapPin,
  Pause,
  Pizza,
  Shirt,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  EmoteId,
  MiniGameHudState,
  NearbyPrompt,
  PlayerSaveData,
  ToastMessage,
  ZoneId,
} from '../types/game';

interface GameHudProps {
  save: PlayerSaveData;
  user: User | null;
  muted: boolean;
  dockOpen: boolean;
  miniGame: MiniGameHudState;
  nearby: NearbyPrompt | null;
  toasts: ToastMessage[];
  decorateActive: boolean;
  onToggleMute: () => void;
  onToggleDock: () => void;
  onPause: () => void;
  onSignIn: () => void;
  onEmote: (emote: EmoteId) => void;
  onOpenModal: (modal: 'style' | 'pet' | 'house' | 'social') => void;
  onTeleport: (zone: ZoneId) => void;
  onInteract: () => void;
  onJump: () => void;
  onJoystick: (x: number, y: number) => void;
}

export function GameHud({
  save,
  user,
  muted,
  dockOpen,
  miniGame,
  nearby,
  toasts,
  decorateActive,
  onToggleMute,
  onToggleDock,
  onPause,
  onSignIn,
  onEmote,
  onOpenModal,
  onTeleport,
  onInteract,
  onJump,
  onJoystick,
}: GameHudProps) {
  const level = Math.floor(save.xp / 100) + 1;
  const [teleportOpen, setTeleportOpen] = useState(false);
  const [joyActive, setJoyActive] = useState(false);
  const [joyOffset, setJoyOffset] = useState({ x: 0, y: 0 });
  const joyOrigin = useRef({ x: 0, y: 0 });

  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOrigin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    setJoyActive(true);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyActive) return;
    e.stopPropagation();
    const maxR = 36;
    const dx = e.clientX - joyOrigin.current.x;
    const dy = e.clientY - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const ox = Math.cos(angle) * clamped;
    const oy = Math.sin(angle) * clamped;
    setJoyOffset({ x: ox, y: oy });
    onJoystick(ox / maxR, oy / maxR);
  };

  const handleJoyEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyActive) return;
    e.stopPropagation();
    setJoyActive(false);
    setJoyOffset({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Perimeter Bar */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left Player & Currency Cluster */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border-2 border-white/80 bg-slate-900/90 px-3 py-2 text-white shadow-xl">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-white font-display text-base font-bold text-white"
            style={{ backgroundColor: save.avatar.shirtColor }}
          >
            {save.nickname.slice(0, 1).toUpperCase()}
          </div>
          <div className="pr-2">
            <div className="flex items-center gap-1.5 text-sm font-bold leading-tight">
              <span>{save.nickname}</span>
              <span className="rounded-md bg-indigo-500 px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums">
                LV {level}
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-3 text-xs font-bold tabular-nums">
              <span className="flex items-center gap-1 text-amber-300">
                <Coins className="h-3.5 w-3.5" />
                {save.coins}
              </span>
              <span className="flex items-center gap-1 text-cyan-300">
                <Gem className="h-3.5 w-3.5" />
                {save.gems}
              </span>
            </div>
          </div>

          {!user && (
            <button
              type="button"
              onClick={onSignIn}
              className="flex items-center gap-1 rounded-xl bg-sky-500 px-2.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-400"
              title="Sign in with Google to save progress"
            >
              <LogIn className="h-3.5 w-3.5" />
              Save
            </button>
          )}
        </div>

        {/* Center-Top Active Mini-Game or Decorator Status */}
        {miniGame.activeGame === 'pizza' && miniGame.pizzaHasBox && (
          <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border-2 border-amber-300 bg-rose-700/95 px-4 py-2 text-white shadow-xl">
            <Pizza className="h-5 w-5 text-amber-300" />
            <div className="text-xs sm:text-sm">
              <div className="font-bold">Deliver to {miniGame.pizzaTargetName}</div>
              <div className="font-semibold text-amber-200 tabular-nums">
                Time: {miniGame.pizzaTimer.toFixed(1)}s · Streak: {miniGame.pizzaStreak}
              </div>
            </div>
          </div>
        )}

        {miniGame.activeGame === 'obby' && miniGame.obbyRunning && (
          <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border-2 border-violet-300 bg-violet-900/95 px-4 py-2 text-white shadow-xl">
            <Trophy className="h-5 w-5 text-amber-300" />
            <div className="text-xs sm:text-sm">
              <div className="font-bold">Crazy Run</div>
              <div className="font-semibold text-violet-200 tabular-nums">
                {miniGame.obbyElapsed.toFixed(2)}s · CP {miniGame.obbyCheckpoints}/3
              </div>
            </div>
          </div>
        )}

        {decorateActive && (
          <div className="pointer-events-auto rounded-2xl border-2 border-sky-300 bg-sky-900/95 px-4 py-2 text-xs font-bold text-white shadow-xl sm:text-sm">
            Decorator Mode: Click My Pod floor to place furniture
          </div>
        )}

        {/* Top-Right Quick Utility Buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border-2 border-white/80 bg-slate-900/90 p-1.5 text-white shadow-xl">
          <button
            type="button"
            onClick={onToggleMute}
            className="rounded-xl p-2 text-slate-200 hover:bg-slate-800"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-300" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700"
          >
            <Pause className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Menu</span>
          </button>
        </div>
      </div>

      {/* Reward Toasts (Top-Center under bar, non-blocking) */}
      <div className="pointer-events-none flex flex-col items-center gap-1.5">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="rounded-xl border-2 border-white/80 bg-slate-900/90 px-3.5 py-1.5 text-xs font-extrabold text-amber-300 shadow-lg"
          >
            {t.text}
          </div>
        ))}
      </div>

      {/* Bottom Controls & Collapsible Action Dock */}
      <div className="flex flex-col items-center gap-2">
        {/* Contextual Nearby Zone Prompt */}
        {nearby && (
          <button
            type="button"
            onClick={onInteract}
            className="pointer-events-auto flex items-center gap-2 rounded-2xl border-2 border-white bg-amber-400 px-4 py-2 font-display text-sm font-bold text-slate-950 shadow-xl hover:bg-amber-300"
          >
            <Sparkles className="h-4 w-4" />
            <span>
              [E] {nearby.label}: {nearby.actionText}
            </span>
          </button>
        )}

        {/* Teleport Quick Popover */}
        {teleportOpen && dockOpen && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-white/80 bg-slate-900/95 p-2 text-xs font-bold text-white shadow-2xl">
            {(
              [
                ['plaza', 'Plaza'],
                ['mypod', 'My Pod'],
                ['style', 'Style Lab'],
                ['petpod', 'Pet Pod'],
                ['pizza', 'Pizza Parlor'],
                ['crazyrun', 'Crazy Run'],
              ] as Array<[ZoneId, string]>
            ).map(([zone, label]) => (
              <button
                key={zone}
                type="button"
                onClick={() => {
                  onTeleport(zone);
                  setTeleportOpen(false);
                }}
                className="rounded-xl bg-slate-800 px-3 py-1.5 text-sky-200 hover:bg-sky-500 hover:text-slate-950"
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {/* Touch Virtual Joystick + Jump on Mobile/Small Screens */}
        <div className="flex w-full items-end justify-between px-1 sm:hidden">
          <div
            onPointerDown={handleJoyStart}
            onPointerMove={handleJoyMove}
            onPointerUp={handleJoyEnd}
            onPointerCancel={handleJoyEnd}
            className="pointer-events-auto relative flex h-24 w-24 items-center justify-center rounded-full border-2 border-white/70 bg-slate-900/65"
          >
            <div
              className="h-10 w-10 rounded-full border-2 border-white bg-sky-400 shadow-md"
              style={{ transform: `translate(${joyOffset.x}px, ${joyOffset.y}px)` }}
            />
          </div>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onJump();
            }}
            className="pointer-events-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-white bg-amber-400 font-display text-sm font-bold text-slate-950 shadow-xl active:scale-95"
          >
            JUMP
          </button>
        </div>

        {/* Collapsible Bottom Dock */}
        <div className="pointer-events-auto flex flex-col items-center">
          <button
            type="button"
            onClick={onToggleDock}
            className="flex items-center gap-1 rounded-t-xl border-x-2 border-t-2 border-white/75 bg-slate-900/90 px-3 py-1 text-[11px] font-bold text-slate-200 hover:text-white"
          >
            {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            {dockOpen ? 'Hide Dock (H)' : 'Show Dock (H)'}
          </button>

          {dockOpen && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-white/80 bg-slate-900/92 px-2.5 py-2 text-xs font-bold text-white shadow-2xl">
              {/* Emote Triggers */}
              <div className="flex items-center gap-1 border-r border-slate-700 pr-2">
                {(
                  [
                    ['wave', 'Wave'],
                    ['dance', 'Dance'],
                    ['flip', 'Flip'],
                    ['cheer', 'Cheer'],
                  ] as Array<[EmoteId, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onEmote(id)}
                    className="rounded-xl bg-slate-800 px-2.5 py-1.5 text-slate-100 hover:bg-pink-500 hover:text-white"
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* PK XD Style Feature Buttons */}
              <button
                type="button"
                onClick={() => onOpenModal('style')}
                className="flex items-center gap-1.5 rounded-xl bg-pink-500 px-3 py-1.5 text-white hover:bg-pink-400"
              >
                <Shirt className="h-3.5 w-3.5" />
                Style
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('pet')}
                className="flex items-center gap-1.5 rounded-xl bg-teal-500 px-3 py-1.5 text-slate-950 hover:bg-teal-400"
              >
                <Heart className="h-3.5 w-3.5" />
                Pets
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('house')}
                className="flex items-center gap-1.5 rounded-xl bg-sky-400 px-3 py-1.5 text-slate-950 hover:bg-sky-300"
              >
                <Home className="h-3.5 w-3.5" />
                My Pod
              </button>
              <button
                type="button"
                onClick={() => setTeleportOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-xl bg-violet-500 px-3 py-1.5 text-white hover:bg-violet-400"
              >
                <MapPin className="h-3.5 w-3.5" />
                Go To
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('social')}
                className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-slate-950 hover:bg-amber-300"
              >
                <Users className="h-3.5 w-3.5" />
                Plaza
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
