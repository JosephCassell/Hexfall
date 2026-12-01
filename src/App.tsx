import { useEffect } from 'react';
import { playSfx, startMusic, toggleMusic, unlockAudio } from './audio/audio';
import { ArtDefs } from './components/art/HeroArt';
import { AudioControls } from './components/ui/AudioControls';
import { BlessingScreen } from './components/BlessingScreen';
import { CombatScreen } from './components/combat/CombatScreen';
import { DevRoom } from './components/DevRoom';
import { DEV_TOOLS } from './devTools';
import { DraftModal } from './components/DraftModal';
import { EncounterScreen } from './components/EncounterScreen';
import { EndScreen } from './components/EndScreen';
import { PartySelect } from './components/PartySelect';
import { PathScreen } from './components/PathScreen';
import { TipHost } from './components/ui/TipHost';
import { useGame } from './store/gameStore';

export default function App() {
  const screen = useGame((s) => s.screen);

  // Browsers block audio until the first user gesture; start the music then.
  // Every enabled button also gets a soft click sound.
  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      unlockAudio();
      startMusic();
      const btn = (e.target as Element | null)?.closest?.('button');
      if (btn && !(btn as HTMLButtonElement).disabled) playSfx('ui');
    };
    const onKey = (e: KeyboardEvent) => {
      unlockAudio();
      startMusic();
      if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey) toggleMusic();
    };
    window.addEventListener('pointerdown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div className="h-full">
      {/* Shared SVG gradients for HTML-embedded portraits; must not be display:none. */}
      <svg width="0" height="0" className="absolute" aria-hidden>
        <ArtDefs />
      </svg>
      {screen !== 'combat' && (
        <div className="fixed right-4 top-4 z-50">
          <AudioControls />
        </div>
      )}
      {screen === 'select' && <PartySelect />}
      {screen === 'blessing' && <BlessingScreen />}
      {DEV_TOOLS && screen === 'dev' && <DevRoom />}
      {screen === 'combat' && <CombatScreen />}
      {screen === 'draft' && <DraftModal />}
      {screen === 'path' && <PathScreen />}
      {screen === 'encounter' && <EncounterScreen />}
      {screen === 'victory' && <EndScreen victory />}
      {screen === 'defeat' && <EndScreen victory={false} />}
      <TipHost />
    </div>
  );
}
