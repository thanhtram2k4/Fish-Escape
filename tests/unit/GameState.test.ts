import { describe, it, expect, beforeEach } from "vitest";
import { GameStateMachine, GamePhase } from "../../src/game/core/GameState";

describe("GameStateMachine", () => {
  let sm: GameStateMachine;

  beforeEach(() => {
    sm = new GameStateMachine();
  });

  it("starts in IDLE phase", () => {
    expect(sm.phase).toBe(GamePhase.IDLE);
  });

  it("starts with null outcome", () => {
    expect(sm.outcome).toBeNull();
  });

  it("transitions IDLE -> COUNTDOWN", () => {
    expect(sm.transition(GamePhase.COUNTDOWN)).toBe(true);
    expect(sm.phase).toBe(GamePhase.COUNTDOWN);
  });

  it("transitions COUNTDOWN -> PLAYING", () => {
    sm.transition(GamePhase.COUNTDOWN);
    expect(sm.transition(GamePhase.PLAYING)).toBe(true);
    expect(sm.phase).toBe(GamePhase.PLAYING);
  });

  it("transitions PLAYING -> CAT_ACTIVE", () => {
    sm.transition(GamePhase.COUNTDOWN);
    sm.transition(GamePhase.PLAYING);
    expect(sm.transition(GamePhase.CAT_ACTIVE)).toBe(true);
    expect(sm.phase).toBe(GamePhase.CAT_ACTIVE);
  });

  it("rejects invalid transition IDLE -> PLAYING", () => {
    expect(sm.transition(GamePhase.PLAYING)).toBe(false);
    expect(sm.phase).toBe(GamePhase.IDLE);
  });

  it("rejects invalid transition IDLE -> CAT_ACTIVE", () => {
    expect(sm.transition(GamePhase.CAT_ACTIVE)).toBe(false);
    expect(sm.phase).toBe(GamePhase.IDLE);
  });

  it("rejects invalid transition IDLE -> RESOLVED", () => {
    expect(sm.transition(GamePhase.RESOLVED)).toBe(false);
    expect(sm.phase).toBe(GamePhase.IDLE);
  });

  it("resolves from PLAYING with outcome", () => {
    sm.transition(GamePhase.COUNTDOWN);
    sm.transition(GamePhase.PLAYING);
    expect(sm.resolve("water")).toBe(true);
    expect(sm.phase).toBe(GamePhase.RESOLVED);
    expect(sm.outcome).toBe("water");
  });

  it("resolves from CAT_ACTIVE with outcome", () => {
    sm.transition(GamePhase.COUNTDOWN);
    sm.transition(GamePhase.PLAYING);
    sm.transition(GamePhase.CAT_ACTIVE);
    expect(sm.resolve("caught")).toBe(true);
    expect(sm.phase).toBe(GamePhase.RESOLVED);
    expect(sm.outcome).toBe("caught");
  });

  it("rejects resolve from IDLE", () => {
    expect(sm.resolve("water")).toBe(false);
    expect(sm.phase).toBe(GamePhase.IDLE);
  });

  it("rejects resolve from COUNTDOWN", () => {
    sm.transition(GamePhase.COUNTDOWN);
    expect(sm.resolve("water")).toBe(false);
  });

  it("pauses from PLAYING", () => {
    sm.transition(GamePhase.COUNTDOWN);
    sm.transition(GamePhase.PLAYING);
    expect(sm.pause()).toBe(true);
    expect(sm.phase).toBe(GamePhase.PAUSED);
  });

  it("pauses from CAT_ACTIVE", () => {
    sm.transition(GamePhase.COUNTDOWN);
    sm.transition(GamePhase.PLAYING);
    sm.transition(GamePhase.CAT_ACTIVE);
    expect(sm.pause()).toBe(true);
    expect(sm.phase).toBe(GamePhase.PAUSED);
  });

  it("rejects pause from RESOLVED", () => {
    sm.transition(GamePhase.COUNTDOWN);
    sm.transition(GamePhase.PLAYING);
    sm.resolve("water");
    expect(sm.pause()).toBe(false);
  });

  it("rejects pause from PAUSED", () => {
    sm.transition(GamePhase.COUNTDOWN);
    sm.transition(GamePhase.PLAYING);
    sm.pause();
    expect(sm.pause()).toBe(false);
  });

  it("resumes to previous phase", () => {
    sm.transition(GamePhase.COUNTDOWN);
    sm.transition(GamePhase.PLAYING);
    sm.pause();
    expect(sm.resume()).toBe(true);
    expect(sm.phase).toBe(GamePhase.PLAYING);
  });

  it("rejects resume when not paused", () => {
    sm.transition(GamePhase.COUNTDOWN);
    sm.transition(GamePhase.PLAYING);
    expect(sm.resume()).toBe(false);
  });

  it("restart resets to IDLE with null outcome", () => {
    sm.transition(GamePhase.COUNTDOWN);
    sm.transition(GamePhase.PLAYING);
    sm.resolve("soda");
    sm.restart();
    expect(sm.phase).toBe(GamePhase.IDLE);
    expect(sm.outcome).toBeNull();
    expect(sm.previousPhase).toBe(GamePhase.IDLE);
  });

  it("canTransition returns correct values", () => {
    expect(sm.canTransition(GamePhase.COUNTDOWN)).toBe(true);
    expect(sm.canTransition(GamePhase.PLAYING)).toBe(false);
    expect(sm.canTransition(GamePhase.RESOLVED)).toBe(false);
  });

  it("RESOLVED -> IDLE via transition for restart flow", () => {
    sm.transition(GamePhase.COUNTDOWN);
    sm.transition(GamePhase.PLAYING);
    sm.resolve("pan");
    expect(sm.transition(GamePhase.IDLE)).toBe(true);
    expect(sm.phase).toBe(GamePhase.IDLE);
  });
});
