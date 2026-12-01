import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameHud } from './components/GameHud';
import { HouseModal } from './components/HouseModal';
import { PauseModal } from './components/PauseModal';
import { PetModal } from './components/PetModal';
import { SocialModal } from './components/SocialModal';
import { StyleShopModal } from './components/StyleShopModal';
import { TitleScreen } from './components/TitleScreen';
import {
  auth,
  loadOrCreateUserSave,
  saveUserProgress,
  signInWithGoogle,
  signOutUser,
  subscribePlazaProfiles,
  syncPlazaProfile,
} from './firebase';
import { swisAudio } from './game/audio';
import { FURNITURE_CATALOG, type FurnitureCatalogItem, type PetCatalogItem, type StyleItemMeta } from './game/catalog';
import { SwisWorld } from './game/SwisWorld';
import {
  createDefaultSave,
  type AvatarConfig,
  type EmoteId,
  type FurnitureKind,
  type HouseItem,
  type MiniGameHudState,
  type NearbyPrompt,
  type PlayerSaveData,
  type PlazaProfileData,
  type ToastMessage,
  type ZoneId,
} from './types/game';

type ActiveModal = 'none' | 'style' | 'pet' | 'house' | 'social' | 'pause';

function SwisAppContent() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<SwisWorld | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [save, setSave] = useState<PlayerSaveData>(() => createDefaultSave('guest', 'SwisExplorer'));
  const saveRef = useRef(save);
  saveRef.current = save;

  const [plazaProfiles, setPlazaProfiles] = useState<PlazaProfileData[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [dockOpen, setDockOpen] = useState(true);
  const [muted, setMuted] = useState(false);

  const [nearby, setNearby] = useState<NearbyPrompt | null>(null);
  const [miniGame, setMiniGame] = useState<MiniGameHudState>({
    activeGame: 'none',
    obbyRunning: false,
    obbyElapsed: 0,
    obbyCheckpoints: 0,
    pizzaTimer: 0,
    pizzaTargetName: '',
    pizzaHasBox: false,
    pizzaStreak: 0,
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastIdRef = useRef(1);

  const [decorateActive, setDecorateActive] = useState(false);
  const [selectedFurnKind, setSelectedFurnKind] = useState<FurnitureKind>('beanbag');
  const [selectedFurnColor, setSelectedFurnColor] = useState('#a855f7');

  const pushToast = useCallback((text: string, kind: ToastMessage['kind'] = 'info') => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev.slice(-2), { id, text, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2400);
  }, []);

  const persistTimerRef = useRef<number | null>(null);
  const scheduleSave = useCallback((nextSave: PlayerSaveData, emoteForPlaza?: string) => {
    if (!auth.currentUser || auth.currentUser.uid !== nextSave.uid) return;
    if (persistTimerRef.current) {
      window.clearTimeout(persistTimerRef.current);
    }
    persistTimerRef.current = window.setTimeout(() => {
      void saveUserProgress(nextSave);
      void syncPlazaProfile(nextSave, emoteForPlaza || 'wave');
    }, 550);
  }, []);

  const applySaveUpdate = useCallback(
    (updater: (prev: PlayerSaveData) => PlayerSaveData, emoteForPlaza?: string) => {
      setSave((prev) => {
        const next = updater(prev);
        saveRef.current = next;
        scheduleSave(next, emoteForPlaza);
        return next;
      });
    },
    [scheduleSave],
  );

  // Sync 3D avatar, pet, and house when save changes
  useEffect(() => {
    const world = worldRef.current;
    if (!world) return;
    world.updateAvatar(save.avatar);
    world.setPetType(save.pet.type);
    world.updateHouseItems(save.houseItems);
  }, [save.avatar, save.pet.type, save.houseItems]);

  // Sync remote Firestore visitors to 3D Plaza
  useEffect(() => {
    worldRef.current?.syncRemoteVisitors(plazaProfiles, user?.uid);
  }, [plazaProfiles, user?.uid]);

  // Sync decorator placement mode to 3D world
  useEffect(() => {
    worldRef.current?.setDecoratePlacement(decorateActive, selectedFurnKind, selectedFurnColor);
  }, [decorateActive, selectedFurnKind, selectedFurnColor]);

  // Firebase Auth listener & Firestore subscription (only when authenticated)
  useEffect(() => {
    let unsubPlaza: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (unsubPlaza) {
        unsubPlaza();
        unsubPlaza = null;
      }

      if (firebaseUser) {
        try {
          const loaded = await loadOrCreateUserSave(firebaseUser.uid, firebaseUser.displayName);
          setSave(loaded);
          saveRef.current = loaded;
          void syncPlazaProfile(loaded, 'wave');
          unsubPlaza = subscribePlazaProfiles((profiles) => {
            setPlazaProfiles(profiles);
          });
        } catch (err) {
          setAuthError(err instanceof Error ? err.message : 'Failed to load cloud save.');
        }
      } else {
        setPlazaProfiles([]);
      }
    });

    return () => {
      unsubAuth();
      if (unsubPlaza) unsubPlaza();
    };
  }, []);

  // Stable Three.js Canvas initialization (mounted once)
  const callbacksRef = useRef<{
    onReward: (coins: number, gems: number, xp: number, reason: string) => void;
    onPizzaDelivered: (streak: number) => void;
    onObbyComplete: (elapsedSec: number) => void;
    onOpenZone: (zone: ZoneId) => void;
    onPlaceHouseItem: (kind: FurnitureKind, x: number, z: number, color: string) => void;
  } | null>(null);

  callbacksRef.current = {
    onReward: (coins, gems, xp, reason) => {
      applySaveUpdate((prev) => ({
        ...prev,
        coins: prev.coins + coins,
        gems: prev.gems + gems,
        xp: prev.xp + xp,
      }));
      pushToast(reason, gems > 0 ? 'gem' : 'coin');
    },
    onPizzaDelivered: (streak) => {
      const bonus = Math.min(40, (streak - 1) * 10);
      const totalCoins = 45 + bonus;
      applySaveUpdate((prev) => ({
        ...prev,
        coins: prev.coins + totalCoins,
        gems: prev.gems + 2,
        xp: prev.xp + 25,
        pizzasDelivered: prev.pizzasDelivered + 1,
      }));
      pushToast(`Pizza Delivered! +${totalCoins} Coins & +2 Gems`, 'win');
    },
    onObbyComplete: (elapsedSec) => {
      const prevBest = saveRef.current.bestObbyTime;
      const isNewRecord = prevBest === null || elapsedSec < prevBest;
      applySaveUpdate((prev) => ({
        ...prev,
        coins: prev.coins + 80,
        gems: prev.gems + 4,
        xp: prev.xp + 50,
        bestObbyTime: isNewRecord ? elapsedSec : prev.bestObbyTime,
      }));
      pushToast(
        isNewRecord
          ? `Crazy Run Record ${elapsedSec.toFixed(2)}s! +80c +4g`
          : `Crazy Run Complete (${elapsedSec.toFixed(2)}s)! +80c +4g`,
        'win',
      );
    },
    onOpenZone: (zone) => {
      if (zone === 'style') setActiveModal('style');
      else if (zone === 'petpod') setActiveModal('pet');
      else if (zone === 'mypod') setActiveModal('house');
    },
    onPlaceHouseItem: (kind, x, z, color) => {
      const catalogItem = FURNITURE_CATALOG.find((f) => f.kind === kind);
      const cost = catalogItem?.costCoins ?? 50;
      const cur = saveRef.current;
      if (cur.houseItems.length >= 40) {
        pushToast('Pod is full (max 40 items)!', 'info');
        setDecorateActive(false);
        return;
      }
      if (cur.coins < cost) {
        pushToast(`Need ${cost} Coins for ${catalogItem?.label || kind}`, 'info');
        setDecorateActive(false);
        return;
      }
      const newItem: HouseItem = {
        id: `f_${Date.now().toString(36)}`,
        kind,
        x: Number(x.toFixed(2)),
        z: Number(z.toFixed(2)),
        rotY: 0,
        color,
      };
      applySaveUpdate((prev) => ({
        ...prev,
        coins: prev.coins - cost,
        houseItems: [...prev.houseItems, newItem],
      }));
      pushToast(`Placed ${catalogItem?.label || kind}! (-${cost}c)`, 'info');
    },
  };

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const world = new SwisWorld(
      container,
      saveRef.current.avatar,
      saveRef.current.pet.type,
      saveRef.current.houseItems,
      {
        onReward: (c, g, x, r) => callbacksRef.current?.onReward(c, g, x, r),
        onPizzaDelivered: (s) => callbacksRef.current?.onPizzaDelivered(s),
        onObbyComplete: (t) => callbacksRef.current?.onObbyComplete(t),
        onNearbyChange: (p) => setNearby(p),
        onMiniGameChange: (m) => setMiniGame(m),
        onOpenZone: (z) => callbacksRef.current?.onOpenZone(z),
        onPlaceHouseItem: (k, x, z, col) => callbacksRef.current?.onPlaceHouseItem(k, x, z, col),
      },
    );
    worldRef.current = world;

    return () => {
      world.dispose();
      worldRef.current = null;
    };
  }, []);

  // Global keyboard shortcuts (Escape, H, 1-4 Emotes)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        return;
      }
      if (!isPlaying) return;

      if (e.code === 'Escape') {
        if (decorateActive) {
          setDecorateActive(false);
        } else if (activeModal !== 'none') {
          setActiveModal('none');
        } else {
          setActiveModal('pause');
        }
      } else if (e.code === 'KeyH' && activeModal === 'none') {
        setDockOpen((v) => !v);
      } else if (activeModal === 'none') {
        const emoteMap: Record<string, EmoteId> = {
          Digit1: 'wave',
          Digit2: 'dance',
          Digit3: 'flip',
          Digit4: 'cheer',
        };
        const em = emoteMap[e.code];
        if (em) {
          worldRef.current?.triggerEmote(em);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPlaying, activeModal, decorateActive]);

  const handleStartGame = useCallback(() => {
    swisAudio.playClick();
    setIsPlaying(true);
    worldRef.current?.setPlaying(true);
  }, []);

  const handleSignIn = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
      pushToast('Signed in with Google!', 'win');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In was cancelled.');
    } finally {
      setAuthBusy(false);
    }
  }, [pushToast]);

  const handleSignOut = useCallback(async () => {
    await signOutUser();
    setSave(createDefaultSave('guest', 'SwisExplorer'));
    setActiveModal('none');
    pushToast('Signed out', 'info');
  }, [pushToast]);

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    swisAudio.setMuted(next);
  }, [muted]);

  const handleBuyStyleItem = useCallback(
    (item: StyleItemMeta) => {
      const cur = saveRef.current;
      if (cur.coins < item.costCoins || cur.gems < item.costGems) {
        pushToast('Not enough Coins or Gems yet!', 'info');
        return;
      }
      swisAudio.playGem();
      applySaveUpdate((prev) => ({
        ...prev,
        coins: prev.coins - item.costCoins,
        gems: prev.gems - item.costGems,
        ownedItems: prev.ownedItems.includes(item.id) ? prev.ownedItems : [...prev.ownedItems, item.id],
        avatar:
          item.category === 'hair'
            ? { ...prev.avatar, hairStyle: item.value as AvatarConfig['hairStyle'] }
            : { ...prev.avatar, accessory: item.value as AvatarConfig['accessory'] },
      }));
      pushToast(`Unlocked & equipped ${item.label}!`, 'win');
    },
    [applySaveUpdate, pushToast],
  );

  const handleBuyOrEquipPet = useCallback(
    (pet: PetCatalogItem) => {
      const cur = saveRef.current;
      const owned = cur.ownedItems.includes(pet.id);
      if (owned) {
        swisAudio.playPetChirp();
        applySaveUpdate((prev) => ({
          ...prev,
          pet: { ...prev.pet, type: pet.type },
        }));
        pushToast(`${pet.label} is following you!`, 'info');
        return;
      }
      if (cur.coins < pet.costCoins || cur.gems < pet.costGems) {
        pushToast('Not enough Coins or Gems for this pet!', 'info');
        return;
      }
      swisAudio.playWinFanfare();
      applySaveUpdate((prev) => ({
        ...prev,
        coins: prev.coins - pet.costCoins,
        gems: prev.gems - pet.costGems,
        ownedItems: [...prev.ownedItems, pet.id],
        pet: { type: pet.type, name: pet.label, level: 1, happiness: 100 },
      }));
      pushToast(`Adopted ${pet.label}!`, 'win');
    },
    [applySaveUpdate, pushToast],
  );

  const handleCarePet = useCallback(
    (action: 'pet' | 'treat') => {
      if (action === 'pet') {
        worldRef.current?.triggerPetHappy();
        applySaveUpdate((prev) => ({
          ...prev,
          xp: prev.xp + 5,
          pet: { ...prev.pet, happiness: Math.min(100, prev.pet.happiness + 5) },
        }));
      } else {
        if (saveRef.current.coins < 15) {
          pushToast('Need 15 Coins for a Star Treat!', 'info');
          return;
        }
        worldRef.current?.triggerPetHappy();
        applySaveUpdate((prev) => ({
          ...prev,
          coins: prev.coins - 15,
          xp: prev.xp + 15,
          pet: {
            ...prev.pet,
            level: Math.min(99, prev.pet.level + 1),
            happiness: 100,
          },
        }));
        pushToast('Pet leveled up!', 'win');
      }
    },
    [applySaveUpdate, pushToast],
  );

  const handleQuickPlaceFurniture = useCallback(
    (item: FurnitureCatalogItem) => {
      const angle = Math.random() * Math.PI * 2;
      const dist = 1.2 + Math.random() * 2.8;
      const x = Math.cos(angle) * dist;
      const z = -25 + Math.sin(angle) * dist;
      callbacksRef.current?.onPlaceHouseItem(item.kind, x, z, selectedFurnColor);
      swisAudio.playPlaceItem();
    },
    [selectedFurnColor],
  );

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Isolated WebGL Mount Container */}
      <div ref={canvasMountRef} className="fixed inset-0 h-full w-full" />

      {/* Title Screen */}
      {!isPlaying && (
        <TitleScreen
          user={user}
          authReady={authReady}
          authBusy={authBusy}
          authError={authError}
          onStartGame={handleStartGame}
          onSignIn={() => void handleSignIn()}
        />
      )}

      {/* Active Gameplay HUD */}
      {isPlaying && (
        <GameHud
          save={save}
          user={user}
          muted={muted}
          dockOpen={dockOpen}
          miniGame={miniGame}
          nearby={nearby}
          toasts={toasts}
          decorateActive={decorateActive}
          onToggleMute={handleToggleMute}
          onToggleDock={() => setDockOpen((v) => !v)}
          onPause={() => setActiveModal('pause')}
          onSignIn={() => void handleSignIn()}
          onEmote={(em) => {
            worldRef.current?.triggerEmote(em);
            if (user) void syncPlazaProfile(saveRef.current, em);
          }}
          onOpenModal={(m) => {
            setDecorateActive(false);
            setActiveModal(m);
          }}
          onTeleport={(z) => worldRef.current?.teleportToZone(z)}
          onInteract={() => worldRef.current?.triggerInteract()}
          onJump={() => worldRef.current?.triggerJump()}
          onJoystick={(x, y) => worldRef.current?.setJoystick(x, y)}
        />
      )}

      {/* Modals */}
      {isPlaying && activeModal === 'style' && (
        <StyleShopModal
          save={save}
          onClose={() => setActiveModal('none')}
          onUpdateNickname={(name) => {
            const clean = name.replace(/[^a-zA-Z0-9 _-]/g, '').trim().slice(0, 24) || 'SwisExplorer';
            applySaveUpdate((prev) => ({ ...prev, nickname: clean }));
            pushToast('Nickname updated!', 'info');
          }}
          onSelectAvatar={(avatar) => applySaveUpdate((prev) => ({ ...prev, avatar }))}
          onBuyItem={handleBuyStyleItem}
        />
      )}

      {isPlaying && activeModal === 'pet' && (
        <PetModal
          save={save}
          onClose={() => setActiveModal('none')}
          onBuyOrEquipPet={handleBuyOrEquipPet}
          onCarePet={handleCarePet}
          onRenamePet={(name) => {
            const clean = name.trim().slice(0, 20) || 'Buddy';
            applySaveUpdate((prev) => ({ ...prev, pet: { ...prev.pet, name: clean } }));
            pushToast(`Renamed pet to ${clean}!`, 'info');
          }}
        />
      )}

      {isPlaying && activeModal === 'house' && (
        <HouseModal
          save={save}
          selectedKind={selectedFurnKind}
          selectedColor={selectedFurnColor}
          onSelectKind={setSelectedFurnKind}
          onSelectColor={setSelectedFurnColor}
          onStartPlaceMode={() => {
            worldRef.current?.teleportToZone('mypod');
            setDecorateActive(true);
            setActiveModal('none');
          }}
          onQuickPlaceCenter={handleQuickPlaceFurniture}
          onClearHouse={() => {
            applySaveUpdate((prev) => ({ ...prev, houseItems: [] }));
            pushToast('Pod cleared!', 'info');
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {isPlaying && activeModal === 'social' && (
        <SocialModal
          user={user}
          save={save}
          profiles={plazaProfiles}
          onSignIn={() => void handleSignIn()}
          onClose={() => setActiveModal('none')}
        />
      )}

      {isPlaying && activeModal === 'pause' && (
        <PauseModal
          user={user}
          muted={muted}
          onResume={() => setActiveModal('none')}
          onTeleportPlaza={() => {
            worldRef.current?.teleportToZone('plaza');
            setActiveModal('none');
          }}
          onToggleMute={handleToggleMute}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
          onReturnTitle={() => {
            setActiveModal('none');
            setIsPlaying(false);
            worldRef.current?.setPlaying(false);
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SwisAppContent />
    </ErrorBoundary>
  );
}
