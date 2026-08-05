/**
 * Game state machine — pure TypeScript, no Phaser dependency.
 */

export enum GamePhase {
  IDLE = "IDLE",
  COUNTDOWN = "COUNTDOWN",
  PLAYING = "PLAYING",
  CAT_ACTIVE = "CAT_ACTIVE",
  RESOLVED = "RESOLVED",
  PAUSED = "PAUSED",
}

export type GameOutcome = "water" | "soda" | "pan" | "caught" | null;

const VALID_TRANSITIONS: Record<GamePhase, GamePhase[]> = {
  [GamePhase.IDLE]: [GamePhase.COUNTDOWN],
  [GamePhase.COUNTDOWN]: [GamePhase.PLAYING, GamePhase.PAUSED],
  [GamePhase.PLAYING]: [GamePhase.CAT_ACTIVE, GamePhase.RESOLVED, GamePhase.PAUSED],
  [GamePhase.CAT_ACTIVE]: [GamePhase.RESOLVED, GamePhase.PAUSED],
  [GamePhase.RESOLVED]: [GamePhase.IDLE],
  [GamePhase.PAUSED]: [
    GamePhase.COUNTDOWN,
    GamePhase.PLAYING,
    GamePhase.CAT_ACTIVE,
    GamePhase.IDLE,
  ],
};

export class GameStateMachine {
  private _phase: GamePhase = GamePhase.IDLE;
  private _previousPhase: GamePhase = GamePhase.IDLE;
  private _outcome: GameOutcome = null;

  get phase(): GamePhase {
    return this._phase;
  }

  get previousPhase(): GamePhase {
    return this._previousPhase;
  }

  get outcome(): GameOutcome {
    return this._outcome;
  }

  canTransition(to: GamePhase): boolean {
    return VALID_TRANSITIONS[this._phase].includes(to);
  }

  transition(to: GamePhase): boolean {
    if (!this.canTransition(to)) {
      return false;
    }
    this._previousPhase = this._phase;
    this._phase = to;
    return true;
  }

  pause(): boolean {
    if (this._phase === GamePhase.RESOLVED || this._phase === GamePhase.PAUSED) {
      return false;
    }
    this._previousPhase = this._phase;
    this._phase = GamePhase.PAUSED;
    return true;
  }

  resume(): boolean {
    if (this._phase !== GamePhase.PAUSED) {
      return false;
    }
    this._phase = this._previousPhase;
    this._previousPhase = GamePhase.PAUSED;
    return true;
  }

  resolve(outcome: GameOutcome): boolean {
    if (this._phase !== GamePhase.PLAYING && this._phase !== GamePhase.CAT_ACTIVE) {
      return false;
    }
    this._outcome = outcome;
    this._previousPhase = this._phase;
    this._phase = GamePhase.RESOLVED;
    return true;
  }

  restart(): void {
    this._phase = GamePhase.IDLE;
    this._previousPhase = GamePhase.IDLE;
    this._outcome = null;
  }
}
