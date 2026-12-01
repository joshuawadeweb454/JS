import { useState } from 'react';
import { Check, Coins, Gem, Heart, Lock, Sparkles, X } from 'lucide-react';
import { PET_CATALOG, type PetCatalogItem } from '../game/catalog';
import type { PlayerSaveData } from '../types/game';

interface PetModalProps {
  save: PlayerSaveData;
  onClose: () => void;
  onBuyOrEquipPet: (pet: PetCatalogItem) => void;
  onCarePet: (action: 'pet' | 'treat') => void;
  onRenamePet: (name: string) => void;
}

export function PetModal({
  save,
  onClose,
  onBuyOrEquipPet,
  onCarePet,
  onRenamePet,
}: PetModalProps) {
  const [petName, setPetName] = useState(save.pet.name);
  const owned = new Set(save.ownedItems);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border-4 border-teal-400 bg-slate-900 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-5 py-3.5">
          <div>
            <h2 className="font-display text-xl font-bold text-teal-300">Pet Pod Sanctuary</h2>
            <p className="text-xs text-slate-400">Adopt, name, and care for your 3D companion</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
              <span className="flex items-center gap-1 text-amber-300">
                <Coins className="h-4 w-4" />
                {save.coins}
              </span>
              <span className="flex items-center gap-1 text-cyan-300">
                <Gem className="h-4 w-4" />
                {save.gems}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-800 p-2 text-slate-300 hover:bg-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-5 overflow-y-auto p-5">
          {/* Active Companion Stats */}
          {save.pet.type !== 'none' && (
            <div className="rounded-2xl border-2 border-teal-500/40 bg-slate-800/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold uppercase text-teal-300">Active Companion</span>
                  <div className="font-display text-lg font-bold">
                    {save.pet.name} · Level {save.pet.level}
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-rose-300 tabular-nums">
                  <Heart className="h-4 w-4 fill-rose-400 text-rose-400" />
                  Happiness {save.pet.happiness}%
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onCarePet('pet')}
                  className="flex items-center gap-1.5 rounded-xl bg-teal-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-teal-400"
                >
                  <Heart className="h-3.5 w-3.5" />
                  Pet & Cheer (+5 Happiness)
                </button>
                <button
                  type="button"
                  onClick={() => onCarePet('treat')}
                  className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Star Treat (15c · Level Up!)
                </button>
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  maxLength={20}
                  value={petName}
                  onChange={(e) => setPetName(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white outline-none focus:border-teal-400"
                />
                <button
                  type="button"
                  onClick={() => onRenamePet(petName)}
                  className="rounded-xl bg-slate-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-600"
                >
                  Rename
                </button>
              </div>
            </div>
          )}

          {/* Adoptable Pets */}
          <div className="grid gap-3">
            {PET_CATALOG.map((pet) => {
              const isOwned = owned.has(pet.id);
              const isEquipped = save.pet.type === pet.type;
              return (
                <div
                  key={pet.id}
                  className={`flex items-center justify-between rounded-2xl border-2 p-4 ${
                    isEquipped
                      ? 'border-teal-400 bg-teal-500/15'
                      : 'border-slate-700 bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="h-11 w-11 rounded-xl border-2 border-white"
                      style={{ backgroundColor: pet.color }}
                    />
                    <div>
                      <div className="font-display text-base font-bold">{pet.label}</div>
                      <div className="text-xs text-slate-400">{pet.tagline}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onBuyOrEquipPet(pet)}
                    className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
                      isEquipped
                        ? 'bg-teal-400 text-slate-950'
                        : isOwned
                          ? 'bg-slate-700 text-white hover:bg-slate-600'
                          : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    }`}
                  >
                    {isEquipped ? (
                      <>
                        <Check className="h-4 w-4" />
                        Following
                      </>
                    ) : isOwned ? (
                      'Equip'
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        {pet.costCoins > 0 ? `${pet.costCoins} Coins` : `${pet.costGems} Gems`}
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
