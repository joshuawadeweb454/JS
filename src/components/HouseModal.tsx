import { Coins, Home, MousePointerClick, Trash2, X } from 'lucide-react';
import { COLOR_SWATCHES, FURNITURE_CATALOG, type FurnitureCatalogItem } from '../game/catalog';
import type { FurnitureKind, PlayerSaveData } from '../types/game';

interface HouseModalProps {
  save: PlayerSaveData;
  selectedKind: FurnitureKind;
  selectedColor: string;
  onSelectKind: (kind: FurnitureKind) => void;
  onSelectColor: (color: string) => void;
  onStartPlaceMode: () => void;
  onQuickPlaceCenter: (item: FurnitureCatalogItem) => void;
  onClearHouse: () => void;
  onClose: () => void;
}

export function HouseModal({
  save,
  selectedKind,
  selectedColor,
  onSelectKind,
  onSelectColor,
  onStartPlaceMode,
  onQuickPlaceCenter,
  onClearHouse,
  onClose,
}: HouseModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border-4 border-sky-400 bg-slate-900 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-5 py-3.5">
          <div>
            <h2 className="font-display text-xl font-bold text-sky-300">My Pod Decorator</h2>
            <p className="text-xs text-slate-400">
              Furniture placed: {save.houseItems.length}/40 · Saved automatically
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-xs font-bold text-amber-300 tabular-nums">
              <Coins className="h-4 w-4" />
              {save.coins}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-800 p-2 text-slate-300 hover:bg-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          {/* Furniture Catalog */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {FURNITURE_CATALOG.map((item) => {
              const selected = selectedKind === item.kind;
              return (
                <div
                  key={item.id}
                  onClick={() => onSelectKind(item.kind)}
                  className={`cursor-pointer rounded-2xl border-2 p-3 transition-colors ${
                    selected
                      ? 'border-sky-400 bg-sky-500/20'
                      : 'border-slate-700 bg-slate-800/80 hover:border-slate-500'
                  }`}
                >
                  <div className="font-display text-sm font-bold">{item.label}</div>
                  <div className="mt-1 text-xs font-bold text-amber-300 tabular-nums">
                    {item.costCoins} Coins
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickPlaceCenter(item);
                    }}
                    className="mt-2 w-full rounded-lg bg-slate-700 py-1 text-[11px] font-bold text-sky-200 hover:bg-sky-500 hover:text-slate-950"
                  >
                    Drop in Pod
                  </button>
                </div>
              );
            })}
          </div>

          {/* Color Picker */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Furniture Finish Color
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onSelectColor(hex)}
                  className={`h-8 w-8 rounded-lg border-2 ${
                    selectedColor === hex ? 'border-white scale-110' : 'border-slate-700'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Placement & Actions */}
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={onStartPlaceMode}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-400 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-300"
            >
              <MousePointerClick className="h-4 w-4" />
              Click-to-Place inside My Pod
            </button>
            <button
              type="button"
              onClick={onClearHouse}
              className="flex items-center gap-1.5 rounded-xl bg-rose-500/20 px-3.5 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-500/35"
            >
              <Trash2 className="h-4 w-4" />
              Clear All
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
            >
              <Home className="h-4 w-4" />
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
