import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  createDefaultSave,
  type AvatarConfig,
  type HouseItem,
  type PetConfig,
  type PlayerSaveData,
  type PlazaProfileData,
} from './types/game';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithGoogle(): Promise<User | null> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const VALID_HAIR = new Set(['spiky', 'bob', 'buns', 'cap', 'crown']);
const VALID_ACC = new Set(['none', 'jetpack', 'wings', 'backpack', 'visor']);
const VALID_PET = new Set(['none', 'robopup', 'bubblecat', 'stardragon']);

function sanitizeHex(color: string, fallback: string): string {
  return HEX_RE.test(color) ? color : fallback;
}

function sanitizeAvatar(avatar: AvatarConfig): AvatarConfig {
  return {
    skinColor: sanitizeHex(avatar.skinColor, '#f5c6a5'),
    hairStyle: VALID_HAIR.has(avatar.hairStyle) ? avatar.hairStyle : 'spiky',
    hairColor: sanitizeHex(avatar.hairColor, '#2563eb'),
    shirtColor: sanitizeHex(avatar.shirtColor, '#ff4d6d'),
    pantsColor: sanitizeHex(avatar.pantsColor, '#1e293b'),
    shoeColor: sanitizeHex(avatar.shoeColor, '#fbbf24'),
    accessory: VALID_ACC.has(avatar.accessory) ? avatar.accessory : 'none',
  };
}

function sanitizePet(pet: PetConfig): PetConfig {
  return {
    type: VALID_PET.has(pet.type) ? pet.type : 'none',
    name: (pet.name || 'Buddy').trim().slice(0, 20) || 'Buddy',
    level: Math.max(1, Math.min(99, Math.round(pet.level || 1))),
    happiness: Math.max(0, Math.min(100, Math.round(pet.happiness ?? 85))),
  };
}

function sanitizeHouseItems(items: HouseItem[]): HouseItem[] {
  return items.slice(0, 40).map((item) => ({
    id: String(item.id).slice(0, 48),
    kind: item.kind,
    x: Number(item.x.toFixed(2)),
    z: Number(item.z.toFixed(2)),
    rotY: Number(item.rotY.toFixed(2)),
    color: sanitizeHex(item.color, '#38bdf8'),
  }));
}

function sanitizeSavePayload(save: PlayerSaveData) {
  return {
    uid: save.uid,
    nickname: (save.nickname || 'SwisExplorer').trim().slice(0, 24) || 'SwisExplorer',
    coins: Math.max(0, Math.min(10000000, Math.round(save.coins))),
    gems: Math.max(0, Math.min(1000000, Math.round(save.gems))),
    xp: Math.max(0, Math.min(10000000, Math.round(save.xp))),
    avatar: sanitizeAvatar(save.avatar),
    pet: sanitizePet(save.pet),
    ownedItems: save.ownedItems
      .filter((s) => typeof s === 'string' && s.length > 0)
      .slice(0, 64)
      .map((s) => s.slice(0, 48)),
    houseItems: sanitizeHouseItems(save.houseItems),
    bestObbyTime:
      save.bestObbyTime === null
        ? null
        : Math.max(0, Math.min(3600, Number(save.bestObbyTime.toFixed(2)))),
    pizzasDelivered: Math.max(0, Math.min(1000000, Math.round(save.pizzasDelivered))),
  };
}

export async function loadOrCreateUserSave(
  uid: string,
  displayName?: string | null,
): Promise<PlayerSaveData> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as PlayerSaveData;
      return {
        uid,
        nickname: data.nickname || displayName?.slice(0, 24) || 'SwisExplorer',
        coins: typeof data.coins === 'number' ? data.coins : 250,
        gems: typeof data.gems === 'number' ? data.gems : 15,
        xp: typeof data.xp === 'number' ? data.xp : 0,
        avatar: sanitizeAvatar(data.avatar),
        pet: sanitizePet(data.pet),
        ownedItems: Array.isArray(data.ownedItems) ? data.ownedItems : [],
        houseItems: Array.isArray(data.houseItems) ? data.houseItems : [],
        bestObbyTime: typeof data.bestObbyTime === 'number' ? data.bestObbyTime : null,
        pizzasDelivered: typeof data.pizzasDelivered === 'number' ? data.pizzasDelivered : 0,
      };
    }

    const cleanName = (displayName || 'SwisExplorer').replace(/[^a-zA-Z0-9 _-]/g, '').trim() || 'SwisExplorer';
    const initial = createDefaultSave(uid, cleanName);
    const sanitized = sanitizeSavePayload(initial);
    await setDoc(ref, {
      ...sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProgress(save: PlayerSaveData): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== save.uid) return;
  const path = `users/${save.uid}`;
  const ref = doc(db, 'users', save.uid);
  const sanitized = sanitizeSavePayload(save);

  try {
    await updateDoc(ref, {
      nickname: sanitized.nickname,
      coins: sanitized.coins,
      gems: sanitized.gems,
      xp: sanitized.xp,
      avatar: sanitized.avatar,
      pet: sanitized.pet,
      ownedItems: sanitized.ownedItems,
      houseItems: sanitized.houseItems,
      bestObbyTime: sanitized.bestObbyTime,
      pizzasDelivered: sanitized.pizzasDelivered,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncPlazaProfile(
  save: PlayerSaveData,
  lastEmote = 'wave',
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== save.uid) return;
  const path = `plazaProfiles/${save.uid}`;
  const ref = doc(db, 'plazaProfiles', save.uid);
  const sanitized = sanitizeSavePayload(save);

  try {
    const snap = await getDoc(ref);
    const publicFields = {
      uid: sanitized.uid,
      nickname: sanitized.nickname,
      avatar: sanitized.avatar,
      petType: sanitized.pet.type,
      xp: sanitized.xp,
      bestObbyTime: sanitized.bestObbyTime,
      pizzasDelivered: sanitized.pizzasDelivered,
      lastEmote: lastEmote.slice(0, 20),
      isPublic: true,
    };

    if (snap.exists()) {
      await updateDoc(ref, {
        nickname: publicFields.nickname,
        avatar: publicFields.avatar,
        petType: publicFields.petType,
        xp: publicFields.xp,
        bestObbyTime: publicFields.bestObbyTime,
        pizzasDelivered: publicFields.pizzasDelivered,
        lastEmote: publicFields.lastEmote,
        isPublic: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...publicFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribePlazaProfiles(
  onProfiles: (profiles: PlazaProfileData[]) => void,
  onErr?: (err: Error) => void,
): Unsubscribe {
  const path = 'plazaProfiles';
  const q = query(
    collection(db, 'plazaProfiles'),
    where('isPublic', '==', true),
    limit(20),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const profiles: PlazaProfileData[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        profiles.push({
          uid: String(d.uid || docSnap.id),
          nickname: String(d.nickname || 'Explorer'),
          avatar: sanitizeAvatar(d.avatar),
          petType: VALID_PET.has(d.petType) ? d.petType : 'none',
          xp: typeof d.xp === 'number' ? d.xp : 0,
          bestObbyTime: typeof d.bestObbyTime === 'number' ? d.bestObbyTime : null,
          pizzasDelivered: typeof d.pizzasDelivered === 'number' ? d.pizzasDelivered : 0,
          lastEmote: String(d.lastEmote || 'wave'),
          isPublic: true,
        });
      });
      onProfiles(profiles);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onErr && wrapped instanceof Error) {
          onErr(wrapped);
        }
      }
    },
  );
}
