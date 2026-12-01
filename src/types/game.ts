export type HairStyle = 'spiky' | 'bob' | 'buns' | 'cap' | 'crown';
export type AccessoryType = 'none' | 'jetpack' | 'wings' | 'backpack' | 'visor';
export type PetType = 'none' | 'robopup' | 'bubblecat' | 'stardragon';
export type EmoteId = 'wave' | 'dance' | 'flip' | 'cheer';
export type ZoneId = 'plaza' | 'mypod' | 'style' | 'petpod' | 'pizza' | 'crazyrun';
export type FurnitureKind = 'bed' | 'arcade' | 'beanbag' | 'lamp' | 'plant' | 'rug';

export interface AvatarConfig {
  skinColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  shirtColor: string;
  pantsColor: string;
  shoeColor: string;
  accessory: AccessoryType;
}

export interface PetConfig {
  type: PetType;
  name: string;
  level: number;
  happiness: number;
}

export interface HouseItem {
  id: string;
  kind: FurnitureKind;
  x: number;
  z: number;
  rotY: number;
  color: string;
}

export interface PlayerSaveData {
  uid: string;
  nickname: string;
  coins: number;
  gems: number;
  xp: number;
  avatar: AvatarConfig;
  pet: PetConfig;
  ownedItems: string[];
  houseItems: HouseItem[];
  bestObbyTime: number | null;
  pizzasDelivered: number;
}

export interface PlazaProfileData {
  uid: string;
  nickname: string;
  avatar: AvatarConfig;
  petType: PetType;
  xp: number;
  bestObbyTime: number | null;
  pizzasDelivered: number;
  lastEmote: string;
  isPublic: boolean;
}

export interface MiniGameHudState {
  activeGame: 'none' | 'pizza' | 'obby';
  obbyRunning: boolean;
  obbyElapsed: number;
  obbyCheckpoints: number;
  pizzaTimer: number;
  pizzaTargetName: string;
  pizzaHasBox: boolean;
  pizzaStreak: number;
}

export interface NearbyPrompt {
  zone: ZoneId;
  label: string;
  actionText: string;
}

export interface ToastMessage {
  id: number;
  text: string;
  kind: 'coin' | 'gem' | 'info' | 'win';
}

export const DEFAULT_AVATAR: AvatarConfig = {
  skinColor: '#f5c6a5',
  hairStyle: 'spiky',
  hairColor: '#2563eb',
  shirtColor: '#ff4d6d',
  pantsColor: '#1e293b',
  shoeColor: '#fbbf24',
  accessory: 'backpack',
};

export const DEFAULT_PET: PetConfig = {
  type: 'robopup',
  name: 'Sparky',
  level: 1,
  happiness: 90,
};

export const DEFAULT_HOUSE_ITEMS: HouseItem[] = [
  { id: 'starter_rug', kind: 'rug', x: 0, z: -25, rotY: 0, color: '#38bdf8' },
  { id: 'starter_bed', kind: 'bed', x: -2.4, z: -26.2, rotY: 0.3, color: '#fb7185' },
  { id: 'starter_lamp', kind: 'lamp', x: 2.4, z: -26.2, rotY: 0, color: '#facc15' },
];

export const DEFAULT_OWNED_ITEMS: string[] = [
  'hair_spiky',
  'hair_bob',
  'acc_none',
  'acc_backpack',
  'pet_robopup',
  'furn_rug',
  'furn_bed',
  'furn_lamp',
];

export function createDefaultSave(uid: string, nickname = 'SwisExplorer'): PlayerSaveData {
  return {
    uid,
    nickname: nickname.slice(0, 24) || 'SwisExplorer',
    coins: 250,
    gems: 15,
    xp: 0,
    avatar: { ...DEFAULT_AVATAR },
    pet: { ...DEFAULT_PET },
    ownedItems: [...DEFAULT_OWNED_ITEMS],
    houseItems: DEFAULT_HOUSE_ITEMS.map((item) => ({ ...item })),
    bestObbyTime: null,
    pizzasDelivered: 0,
  };
}
