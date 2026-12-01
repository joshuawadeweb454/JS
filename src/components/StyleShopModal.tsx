import { useState } from 'react';
import { Check, Coins, Gem, Lock, X } from 'lucide-react';
import {
  ACCESSORY_ITEMS,
  COLOR_SWATCHES,
  HAIR_ITEMS,
  SKIN_SWATCHES,
  type StyleItemMeta,
} from '../game/catalog';
import type { AvatarConfig, PlayerSaveData } from '../types/game';

interface StyleShopModalProps {
  save: PlayerSaveData;
  onClose: () => void;
  onUpdateNickname: (name: string) => void;
  onSelectAvatar: (avatar: AvatarConfig) => void;
  onBuyItem: (item: StyleItemMeta) => void;
}

export function StyleShopModal({
  save,
  onClose,
  onUpdateNickname,
  onSelectAvatar,
  onBuyItem,
}: StyleShopModalProps) {
  const [nameInput, setNameInput] = useState(save.nickname);
  const owned = new Set(save.ownedItems);

  const handleItemClick = (item: StyleItemMeta) => {
    if (owned.has(item.id)) {
      if (item.category === 'hair') {
        onSelectAvatar({ ...save.avatar, hairStyle: item.value as AvatarConfig['hairStyle'] });
      } else {
        onSelectAvatar({ ...save.avatar, accessory: item.value as AvatarConfig['accessory'] });
      }
    } else {
      onBuyItem(item);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border-4 border-pink-400 bg-slate-900 text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-5 py-3.5">
          <div>
            <h2 className="font-display text-xl font-bold text-pink-300">Style Lab</h2>
            <p className="text-xs text-slate-400">Customize your avatar look & unlock gear</p>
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
              className="rounded-xl bg-slate-800 p-2 text-slate-300 hover:bg-slate-700 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-5 overflow-y-auto p-5">
          {/* Nickname */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Explorer Nickname
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                type="text"
                maxLength={24}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-pink-400"
              />
              <button
                type="button"
                onClick={() => onUpdateNickname(nameInput)}
                className="rounded-xl bg-pink-500 px-4 py-2 text-xs font-bold text-white hover:bg-pink-400"
              >
                Save Name
              </button>
            </div>
          </div>

          {/* Hair Styles */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Hair & Headwear</h3>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {HAIR_ITEMS.map((item) => {
                const isOwned = owned.has(item.id);
                const isEquipped = save.avatar.hairStyle === item.value;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleItemClick(item)}
                    className={`flex items-center justify-between rounded-xl border-2 px-3 py-2.5 text-left text-xs font-bold transition-colors ${
                      isEquipped
                        ? 'border-pink-400 bg-pink-500/20 text-white'
                        : 'border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isEquipped ? (
                      <Check className="h-4 w-4 text-pink-300" />
                    ) : isOwned ? (
                      <span className="text-[11px] text-emerald-300">Equip</span>
                    ) : (
                      <span className="flex items-center gap-1 text-amber-300 tabular-nums">
                        <Lock className="h-3 w-3" />
                        {item.costCoins > 0 ? `${item.costCoins}c` : `${item.costGems}g`}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accessories */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Backpacks & Gear</h3>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ACCESSORY_ITEMS.map((item) => {
                const isOwned = owned.has(item.id);
                const isEquipped = save.avatar.accessory === item.value;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleItemClick(item)}
                    className={`flex items-center justify-between rounded-xl border-2 px-3 py-2.5 text-left text-xs font-bold transition-colors ${
                      isEquipped
                        ? 'border-sky-400 bg-sky-500/20 text-white'
                        : 'border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isEquipped ? (
                      <Check className="h-4 w-4 text-sky-300" />
                    ) : isOwned ? (
                      <span className="text-[11px] text-emerald-300">Equip</span>
                    ) : (
                      <span className="flex items-center gap-1 text-amber-300 tabular-nums">
                        <Lock className="h-3 w-3" />
                        {item.costCoins > 0 ? `${item.costCoins}c` : `${item.costGems}g`}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Swatches */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Skin Tone</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {SKIN_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onSelectAvatar({ ...save.avatar, skinColor: hex })}
                    className={`h-8 w-8 rounded-lg border-2 ${
                      save.avatar.skinColor === hex ? 'border-white scale-110' : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Skin color ${hex}`}
                  />
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Hair Color</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onSelectAvatar({ ...save.avatar, hairColor: hex })}
                    className={`h-8 w-8 rounded-lg border-2 ${
                      save.avatar.hairColor === hex ? 'border-white scale-110' : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Hair color ${hex}`}
                  />
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Jacket Color</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onSelectAvatar({ ...save.avatar, shirtColor: hex })}
                    className={`h-8 w-8 rounded-lg border-2 ${
                      save.avatar.shirtColor === hex ? 'border-white scale-110' : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Jacket color ${hex}`}
                  />
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Pants & Shoes</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onSelectAvatar({ ...save.avatar, pantsColor: hex })}
                    className={`h-8 w-8 rounded-lg border-2 ${
                      save.avatar.pantsColor === hex ? 'border-white scale-110' : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Pants color ${hex}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
