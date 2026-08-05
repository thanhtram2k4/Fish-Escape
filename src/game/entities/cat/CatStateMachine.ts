/**
 * Cat chase state machine — pure TypeScript, no Phaser dependency.
 */

export enum CatState {
  Dormant = "Dormant",
  Spawning = "Spawning",
  Chasing = "Chasing",
  Blocked = "Blocked",
  Catching = "Catching",
  Disabled = "Disabled",
}

const VALID_CAT_TRANSITIONS: Record<CatState, CatState[]> = {
  [CatState.Dormant]: [CatState.Spawning, CatState.Disabled],
  [CatState.Spawning]: [CatState.Chasing, CatState.Blocked, CatState.Disabled],
  [CatState.Chasing]: [CatState.Blocked, CatState.Catching, CatState.Disabled],
  [CatState.Blocked]: [CatState.Chasing, CatState.Catching, CatState.Disabled],
  [CatState.Catching]: [CatState.Disabled],
  [CatState.Disabled]: [CatState.Dormant],
};

export class CatStateMachine {
  private _state: CatState = CatState.Dormant;

  get state(): CatState {
    return this._state;
  }

  canTransition(to: CatState): boolean {
    return VALID_CAT_TRANSITIONS[this._state].includes(to);
  }

  transition(to: CatState): boolean {
    if (!this.canTransition(to)) return false;
    this._state = to;
    return true;
  }

  reset(): void {
    this._state = CatState.Dormant;
  }
}
