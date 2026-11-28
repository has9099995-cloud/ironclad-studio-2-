import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import {
  CraftingModal,
  PauseModal,
  RunOutcomeModal,
  SecretsModal,
} from './components/GameModals';
import { TitleOverlay } from './components/TitleOverlay';
import { soundEngine } from './game/audio';
import { SandboxGameEngine } from './game/engine';
import { buildHotbarSlots, createInitialInventory } from './game/recipes';
import { EASTER_EGGS } from './game/secrets';
import type {
  GameScreenState,
  HudSnapshot,
  PlayerCosmetics,
  RunSummarySnapshot,
} from './game/types';

function createDefaultHud(): HudSnapshot {
  const counts = createInitialInventory();
  return {
    hp: 100,
    maxHp: 100,
    biome: 'Whispering Woods',
    timeLabel: 'Dawn',
    isNight: false,
    secretsFound: 0,
    totalSecrets: EASTER_EGGS.length,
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
    },
    blocksMined: 0,
    enemiesDefeated: 0,
    deepestRow: 42,
    elapsedSeconds: 0,
    nearbyPrompt: null,
    toastBanner: null,
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SandboxGameEngine | null>(null);

  const [screen, setScreen] = useState<GameScreenState>('title');
  const [hud, setHud] = useState<HudSnapshot>(() => createDefaultHud());
  const [runSummary, setRunSummary] = useState<RunSummarySnapshot | null>(null);
  const [activePanel, setActivePanel] = useState<'none' | 'craft' | 'secrets'>('none');
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new SandboxGameEngine(canvas, {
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
      engine.startGame();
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
      const k = e.key.toLowerCase();
      if (k === 'm') {
        handleToggleMute();
        return;
      }
      if (screen !== 'playing') return;
      if (k === 'c') {
        setActivePanel((p) => (p === 'craft' ? 'none' : 'craft'));
      } else if (k === 'j') {
        setActivePanel((p) => (p === 'secrets' ? 'none' : 'secrets'));
      } else if (k === 'r' && activePanel === 'none') {
        engineRef.current?.restartGame();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, activePanel, handleToggleMute]);

  const handleStart = () => {
    setRunSummary(null);
    setActivePanel('none');
    engineRef.current?.startGame();
    canvasRef.current?.focus();
  };

  const handleRestart = () => {
    setRunSummary(null);
    setActivePanel('none');
    engineRef.current?.restartGame();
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
      {/* Isolated Canvas Mount */}
      <div className="fixed inset-0 z-0">
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          tabIndex={0}
          className="block w-full h-full outline-none cursor-crosshair"
        />
      </div>

      {/* Title Screen */}
      {screen === 'title' && <TitleOverlay onStart={handleStart} />}

      {/* Active Playing HUD */}
      {screen === 'playing' && (
        <GameHud
          hud={hud}
          muted={muted}
          onSelectSlot={(idx) => engineRef.current?.selectSlot(idx)}
          onToggleCraft={() => setActivePanel((p) => (p === 'craft' ? 'none' : 'craft'))}
          onToggleSecrets={() => setActivePanel((p) => (p === 'secrets' ? 'none' : 'secrets'))}
          onToggleMute={handleToggleMute}
          onPause={() => engineRef.current?.togglePause()}
          onRestart={handleRestart}
          onInteractPrompt={() => engineRef.current?.interactNearbyProp()}
        />
      )}

      {/* Crafting Bench Modal */}
      {screen === 'playing' && activePanel === 'craft' && (
        <CraftingModal
          hud={hud}
          onCraft={(id) => engineRef.current?.craft(id)}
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
          onPlayAgain={handleRestart}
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
