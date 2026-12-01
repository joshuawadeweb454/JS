import type { AccessoryType, FurnitureKind, HairStyle, PetType } from '../types/game';

export interface StyleItemMeta {
  id: string;
  label: string;
  category: 'hair' | 'accessory';
  value: HairStyle | AccessoryType;
  costCoins: number;
  costGems: number;
}

export const HAIR_ITEMS: StyleItemMeta[] = [
  { id: 'hair_spiky', label: 'Spiky Pop', category: 'hair', value: 'spiky', costCoins: 0, costGems: 0 },
  { id: 'hair_bob', label: 'Smooth Bob', category: 'hair', value: 'bob', costCoins: 0, costGems: 0 },
  { id: 'hair_buns', label: 'Twin Buns', category: 'hair', value: 'buns', costCoins: 80, costGems: 0 },
  { id: 'hair_cap', label: 'Street Cap', category: 'hair', value: 'cap', costCoins: 120, costGems: 0 },
  { id: 'hair_crown', label: 'Star Crown', category: 'hair', value: 'crown', costCoins: 0, costGems: 10 },
];

export const ACCESSORY_ITEMS: StyleItemMeta[] = [
  { id: 'acc_none', label: 'None', category: 'accessory', value: 'none', costCoins: 0, costGems: 0 },
  { id: 'acc_backpack', label: 'Explorer Pack', category: 'accessory', value: 'backpack', costCoins: 0, costGems: 0 },
  { id: 'acc_visor', label: 'Cyber Visor', category: 'accessory', value: 'visor', costCoins: 90, costGems: 0 },
  { id: 'acc_wings', label: 'Sky Wings', category: 'accessory', value: 'wings', costCoins: 180, costGems: 0 },
  { id: 'acc_jetpack', label: 'Rocket Pack', category: 'accessory', value: 'jetpack', costCoins: 0, costGems: 12 },
];

export interface PetCatalogItem {
  id: string;
  type: PetType;
  label: string;
  tagline: string;
  costCoins: number;
  costGems: number;
  color: string;
}

export const PET_CATALOG: PetCatalogItem[] = [
  {
    id: 'pet_robopup',
    type: 'robopup',
    label: 'Robo-Pup',
    tagline: 'Loyal cyber hound with glowing visor',
    costCoins: 0,
    costGems: 0,
    color: '#38bdf8',
  },
  {
    id: 'pet_bubblecat',
    type: 'bubblecat',
    label: 'Bubble-Cat',
    tagline: 'Bouncy pastel kitty with golden bell',
    costCoins: 160,
    costGems: 0,
    color: '#f472b6',
  },
  {
    id: 'pet_stardragon',
    type: 'stardragon',
    label: 'Star-Dragon',
    tagline: 'Winged cosmic dragon companion',
    costCoins: 0,
    costGems: 14,
    color: '#a855f7',
  },
];

export interface FurnitureCatalogItem {
  id: string;
  kind: FurnitureKind;
  label: string;
  costCoins: number;
  defaultColor: string;
}

export const FURNITURE_CATALOG: FurnitureCatalogItem[] = [
  { id: 'furn_rug', kind: 'rug', label: 'Starlight Rug', costCoins: 40, defaultColor: '#38bdf8' },
  { id: 'furn_bed', kind: 'bed', label: 'Cloud Bed', costCoins: 90, defaultColor: '#fb7185' },
  { id: 'furn_beanbag', kind: 'beanbag', label: 'Cozy Beanbag', costCoins: 65, defaultColor: '#a855f7' },
  { id: 'furn_lamp', kind: 'lamp', label: 'Neon Orb Lamp', costCoins: 55, defaultColor: '#facc15' },
  { id: 'furn_plant', kind: 'plant', label: 'Potted Monstera', costCoins: 50, defaultColor: '#22c55e' },
  { id: 'furn_arcade', kind: 'arcade', label: 'SWIS Arcade', costCoins: 140, defaultColor: '#3b82f6' },
];

export const SKIN_SWATCHES = ['#f5c6a5', '#fde2c8', '#d99b66', '#9a613a', '#5c3824', '#a5f3fc'];
export const COLOR_SWATCHES = [
  '#ff4d6d',
  '#fb923c',
  '#facc15',
  '#22c55e',
  '#06b6d4',
  '#2563eb',
  '#8b5cf6',
  '#ec4899',
  '#1e293b',
  '#f8fafc',
];
