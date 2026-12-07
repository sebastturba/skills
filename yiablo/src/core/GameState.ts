/**
 * Estado de la partida en curso. `reset()` deja todo limpio para reiniciar
 * sin referencias colgadas. En la Fase 3 se persistirá con el SaveSystem.
 */
class GameStateStore {
  seed = 0;
  wave = 0;
  kills = 0;
  /** XP acumulada; los niveles llegan en la Fase 3. */
  xp = 0;

  reset(seed: number): void {
    this.seed = seed;
    this.wave = 0;
    this.kills = 0;
    this.xp = 0;
  }
}

export const GameState = new GameStateStore();
