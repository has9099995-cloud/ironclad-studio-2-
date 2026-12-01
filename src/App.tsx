import { useCallback, useEffect, useRef, useState } from 'react';
import { FunctionsModal } from './components/FunctionsModal';
import { GameHud } from './components/GameHud';
import {
  BiomesAtlasModal,
  CraftingModal,
  PauseModal,
  RunOutcomeModal,
  SecretsModal,
} from './components/GameModals';
import { TitleOverlay } from './components/TitleOverlay';
import { soundEngine } from './game/audio';
import { SandboxGameEngine3D } from './game/engine3d';
import { buildHotbarSlots, createInitialInventory } from './game/recipes';
import { EASTER_EGGS } from './game/secrets';
import {
  SPAWN_WORLD_X,
  SPAWN_WORLD_Y,
  SPAWN_WORLD_Z,
  type GameScreenState,
  type HudSnapshot,
  type PlayerCosmetics,
  type RunSummarySnapshot,
  type TerrainStyle,
} from './game/types';
import { BIOME_CATALOG, normalizeSeed } from './game/world3d';

function parseTerrainStyle(raw: string | null): TerrainStyle {
  if (raw === 'highlands' || raw === 'archipelago' || raw === 'mesas' || raw === 'valley') {
    return raw;
  }
  return 'valley';
}

function getInitialUrlParams(): { seedLabel: string; terrainStyle: TerrainStyle } {
  if (typeof window === 'undefined') {
    return { seedLabel: '4207', terrainStyle: 'valley' };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    seedLabel: params.get('seed')?.trim() || '4207',
    terrainStyle: parseTerrainStyle(params.get('terrain')),
  };
}

function createDefaultHud(): HudSnapshot {
  const counts = createInitialInventory();
  const { seedLabel, terrainStyle } = getInitialUrlParams();
  return {
    hp: 100,
    maxHp: 100,
    seed: normalizeSeed(seedLabel),
    seedLabel,
    terrainStyle,
    biome: 'Oakhaven Village',
    biomeId: 'oakhaven',
    biomesVisited: ['oakhaven'],
    totalBiomes: BIOME_CATALOG.length,
    playerPos: {
      x: Math.floor(SPAWN_WORLD_X),
      y: Math.floor(SPAWN_WORLD_Y),
      z: Math.floor(SPAWN_WORLD_Z),
    },
    timeLabel: 'Day',
    isNight: false,
    secretsFound: 0,
    totalSecrets: EASTER_EGGS.length,
    villagersMet: 0,
    totalVillagers: 7,
    selectedSlot: 0,
    hotbar: buildHotbarSlots(counts),
    inventoryCounts: counts,
    discoveredEggs: [],
    cosmetics: {
      rainbowTrail: false,
      duckHat: false,
      gnomeCap: false,
      devEspresso: false,
      moonBoots: false,
      windmillCharm: false,
    },
    sandboxModifiers: {
      moonGravity: false,
      superSpeed: false,
      turboMining: false,
      timeFreeze: false,
      godShield: false,
      infiniteBuild: false,
    },
    executedFunctionsCount: 0,
    lastFunctionId: null,
    lastFunctionName: null,
    blocksMined: 0,
    enemiesDefeated: 0,
    deepestDepth: 0,
    elapsedSeconds: 0,
    nearbyPrompt: null,
    toastBanner: null,
    dialogue: null,
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SandboxGameEngine3D | null>(null);

  const initialUrl = useRef(getInitialUrlParams());
  const [screen, setScreen] = useState<GameScreenState>('title');
  const [hud, setHud] = useState<HudSnapshot>(() => createDefaultHud());
  const [runSummary, setRunSummary] = useState<RunSummarySnapshot | null>(null);
  const [activePanel, setActivePanel] = useState<
    'none' | 'inventory' | 'craft' | 'atlas' | 'secrets' | 'functions'
  >('none');
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new SandboxGameEngine3D(canvas, {
      onStateChange: (next) => {
        setScreen(next);
        if (next !== 'playing') {
          setActivePanel('none');
        }
      },
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onRunEnd: (summary) => {
        setRunSummary(summary);
      },
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startGame({
        seed: initialUrl.current.seedLabel,
        terrainStyle: initialUrl.current.terrainStyle,
      });
    } else {
      document.body.dataset.state = 'title';
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = soundEngine.toggleMute();
    setMuted(next);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const k = e.key.toLowerCase();
      if (k === 'm') {
        handleToggleMute();
        return;
      }
      if (screen !== 'playing') return;
      if (k === 'i' || k === 'tab') {
        if (k === 'tab') e.preventDefault();
        setActivePanel((p) => (p === 'inventory' ? 'none' : 'inventory'));
      } else if (k === 'c') {
        setActivePanel((p) => (p === 'craft' ? 'none' : 'craft'));
      } else if (k === 'x') {
        setActivePanel((p) => (p === 'functions' ? 'none' : 'functions'));
      } else if (k === 'z' && activePanel === 'none') {
        engineRef.current?.repeatLastFunction();
      } else if (k === 'g') {
        setActivePanel((p) => (p === 'atlas' ? 'none' : 'atlas'));
      } else if (k === 'j') {
        setActivePanel((p) => (p === 'secrets' ? 'none' : 'secrets'));
      } else if (k === 'escape' && activePanel !== 'none') {
        setActivePanel('none');
      } else if (k === 'r' && activePanel === 'none') {
        engineRef.current?.restartGame();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, activePanel, handleToggleMute]);

  const handleStart = (options?: { seed?: string; terrainStyle?: TerrainStyle }) => {
    setRunSummary(null);
    setActivePanel('none');
    engineRef.current?.startGame(options);
    canvasRef.current?.focus();
  };

  const handleRestart = (options?: { seed?: string; terrainStyle?: TerrainStyle }) => {
    setRunSummary(null);
    setActivePanel('none');
    engineRef.current?.restartGame(options);
    canvasRef.current?.focus();
  };

  const handleQuitToTitle = () => {
    setRunSummary(null);
    setActivePanel('none');
    engineRef.current?.setScreenState('title');
  };

  const handleToggleCosmetic = (key: keyof PlayerCosmetics) => {
    engineRef.current?.toggleCosmetic(key);
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#131b18]">
      {/* Isolated 3D WebGL Canvas Mount */}
      <div className="fixed inset-0 z-0">
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          tabIndex={0}
          className="block w-full h-full outline-none cursor-crosshair"
        />
      </div>

      {/* Title Screen */}
      {screen === 'title' && (
        <TitleOverlay
          initialSeed={hud.seedLabel}
          initialTerrain={hud.terrainStyle}
          onStart={handleStart}
        />
      )}

      {/* Active Playing HUD */}
      {screen === 'playing' && (
        <GameHud
          hud={hud}
          muted={muted}
          onSelectSlot={(idx) => engineRef.current?.selectSlot(idx)}
          onToggleInventory={() => setActivePanel((p) => (p === 'inventory' ? 'none' : 'inventory'))}
          onToggleCraft={() => setActivePanel((p) => (p === 'craft' ? 'none' : 'craft'))}
          onToggleFunctions={() => setActivePanel((p) => (p === 'functions' ? 'none' : 'functions'))}
          onToggleAtlas={() => setActivePanel((p) => (p === 'atlas' ? 'none' : 'atlas'))}
          onToggleSecrets={() => setActivePanel((p) => (p === 'secrets' ? 'none' : 'secrets'))}
          onToggleMute={handleToggleMute}
          onPause={() => engineRef.current?.togglePause()}
          onRestart={() => handleRestart()}
          onInteractPrompt={() => engineRef.current?.interactNearby()}
        />
      )}

      {/* 900 Sandbox Functions Modal */}
      {screen === 'playing' && activePanel === 'functions' && (
        <FunctionsModal
          hud={hud}
          onExecute={(fnId) => engineRef.current?.executeFunction(fnId)}
          onClose={() => {
            setActivePanel('none');
            canvasRef.current?.focus();
          }}
        />
      )}

      {/* Inventory Pack & Crafting Bench Modal */}
      {screen === 'playing' && (activePanel === 'craft' || activePanel === 'inventory') && (
        <CraftingModal
          key={activePanel}
          hud={hud}
          initialTab={activePanel === 'inventory' ? 'armory' : 'all'}
          onCraft={(id) => engineRef.current?.craft(id)}
          onEquip={(itemId) => engineRef.current?.equipItemToActiveSlot(itemId)}
          onClose={() => {
            setActivePanel('none');
            canvasRef.current?.focus();
          }}
        />
      )}

      {/* 20-Biome World Atlas Modal */}
      {screen === 'playing' && activePanel === 'atlas' && (
        <BiomesAtlasModal
          hud={hud}
          onFastTravel={(biomeId) => {
            engineRef.current?.fastTravelToBiome(biomeId);
            setActivePanel('none');
            canvasRef.current?.focus();
          }}
          onClose={() => {
            setActivePanel('none');
            canvasRef.current?.focus();
          }}
        />
      )}

      {/* Secrets & Easter Eggs Journal Modal */}
      {screen === 'playing' && activePanel === 'secrets' && (
        <SecretsModal
          hud={hud}
          onToggleCosmetic={handleToggleCosmetic}
          onClose={() => {
            setActivePanel('none');
            canvasRef.current?.focus();
          }}
        />
      )}

      {/* Pause Modal */}
      {screen === 'paused' && (
        <PauseModal
          hud={hud}
          onResume={() => {
            engineRef.current?.togglePause();
            canvasRef.current?.focus();
          }}
          onRestart={handleRestart}
          onQuitToTitle={handleQuitToTitle}
        />
      )}

      {/* Victory / Game Over Modal */}
      {(screen === 'victory' || screen === 'gameover') && runSummary && (
        <RunOutcomeModal
          summary={runSummary}
          onPlayAgain={() => handleRestart()}
          onContinueSandbox={
            screen === 'victory'
              ? () => {
                  setRunSummary(null);
                  engineRef.current?.setScreenState('playing');
                }
              : undefined
          }
          onTitle={handleQuitToTitle}
        />
      )}
    </main>
  );
}
