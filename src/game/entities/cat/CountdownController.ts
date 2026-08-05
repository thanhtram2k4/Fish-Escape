/**
 * Countdown controller — manages the cat activation delay.
 * Pure TypeScript — no Phaser dependency.
 * Uses explicit delta advancement for deterministic testing.
 */

export type CountdownState = "waiting" | "counting" | "activated" | "disabled";

export class CountdownController {
  private readonly durationMs: number;
  private _elapsedMs: number = 0;
  private _state: CountdownState = "waiting";
  private _activated: boolean = false;

  constructor(durationMs: number) {
    this.durationMs = durationMs;
  }

  get state(): CountdownState {
    return this._state;
  }

  get elapsedMs(): number {
    return this._elapsedMs;
  }

  get remainingMs(): number {
    if (this._state !== "counting") return this.durationMs;
    return Math.max(0, this.durationMs - this._elapsedMs);
  }

  /** Remaining seconds, rounded up for display. */
  get remainingSeconds(): number {
    return Math.ceil(this.remainingMs / 1000);
  }

  /** Whether the countdown has fired activation exactly once. */
  get hasActivated(): boolean {
    return this._activated;
  }

  /** Start the countdown. Only transitions from waiting -> counting. */
  start(): boolean {
    if (this._state !== "waiting") return false;
    this._state = "counting";
    this._elapsedMs = 0;
    return true;
  }

  /**
   * Advance time. Returns true exactly once when activation occurs.
   * Frame overshoot does not cause duplicate activations.
   */
  update(deltaMs: number): boolean {
    if (this._state !== "counting") return false;

    this._elapsedMs += deltaMs;

    if (this._elapsedMs >= this.durationMs && !this._activated) {
      this._activated = true;
      this._state = "activated";
      return true;
    }

    return false;
  }

  /** Disable further updates (shutdown/escape). */
  disable(): void {
    this._state = "disabled";
  }

  /** Reset to initial state for restart. */
  reset(): void {
    this._elapsedMs = 0;
    this._state = "waiting";
    this._activated = false;
  }
}
