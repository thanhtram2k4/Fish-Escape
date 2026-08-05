import { describe, it, expect } from "vitest";
import { CatStateMachine, CatState } from "../../src/game/entities/cat/CatStateMachine";

describe("CatStateMachine", () => {
  it("starts in Dormant state", () => {
    const sm = new CatStateMachine();
    expect(sm.state).toBe(CatState.Dormant);
  });

  it("transitions Dormant -> Spawning", () => {
    const sm = new CatStateMachine();
    expect(sm.transition(CatState.Spawning)).toBe(true);
    expect(sm.state).toBe(CatState.Spawning);
  });

  it("transitions Spawning -> Chasing", () => {
    const sm = new CatStateMachine();
    sm.transition(CatState.Spawning);
    expect(sm.transition(CatState.Chasing)).toBe(true);
    expect(sm.state).toBe(CatState.Chasing);
  });

  it("transitions Spawning -> Blocked", () => {
    const sm = new CatStateMachine();
    sm.transition(CatState.Spawning);
    expect(sm.transition(CatState.Blocked)).toBe(true);
    expect(sm.state).toBe(CatState.Blocked);
  });

  it("transitions Chasing -> Blocked", () => {
    const sm = new CatStateMachine();
    sm.transition(CatState.Spawning);
    sm.transition(CatState.Chasing);
    expect(sm.transition(CatState.Blocked)).toBe(true);
  });

  it("transitions Blocked -> Chasing", () => {
    const sm = new CatStateMachine();
    sm.transition(CatState.Spawning);
    sm.transition(CatState.Blocked);
    expect(sm.transition(CatState.Chasing)).toBe(true);
  });

  it("transitions Chasing -> Catching", () => {
    const sm = new CatStateMachine();
    sm.transition(CatState.Spawning);
    sm.transition(CatState.Chasing);
    expect(sm.transition(CatState.Catching)).toBe(true);
  });

  it("transitions Catching -> Disabled", () => {
    const sm = new CatStateMachine();
    sm.transition(CatState.Spawning);
    sm.transition(CatState.Chasing);
    sm.transition(CatState.Catching);
    expect(sm.transition(CatState.Disabled)).toBe(true);
  });

  it("rejects invalid transitions", () => {
    const sm = new CatStateMachine();
    expect(sm.transition(CatState.Chasing)).toBe(false);
    expect(sm.state).toBe(CatState.Dormant);
  });

  it("resets to Dormant", () => {
    const sm = new CatStateMachine();
    sm.transition(CatState.Spawning);
    sm.transition(CatState.Chasing);
    sm.reset();
    expect(sm.state).toBe(CatState.Dormant);
  });

  it("Disabled -> Dormant for restart", () => {
    const sm = new CatStateMachine();
    sm.transition(CatState.Disabled);
    expect(sm.transition(CatState.Dormant)).toBe(true);
    expect(sm.state).toBe(CatState.Dormant);
  });

  it("any active state -> Disabled", () => {
    for (const state of [
      CatState.Dormant,
      CatState.Spawning,
      CatState.Chasing,
      CatState.Blocked,
      CatState.Catching,
    ]) {
      const sm = new CatStateMachine();
      // Get to the desired state
      if (state === CatState.Spawning) sm.transition(CatState.Spawning);
      else if (state === CatState.Chasing) {
        sm.transition(CatState.Spawning);
        sm.transition(CatState.Chasing);
      } else if (state === CatState.Blocked) {
        sm.transition(CatState.Spawning);
        sm.transition(CatState.Blocked);
      } else if (state === CatState.Catching) {
        sm.transition(CatState.Spawning);
        sm.transition(CatState.Chasing);
        sm.transition(CatState.Catching);
      }

      expect(sm.transition(CatState.Disabled)).toBe(true);
    }
  });
});
