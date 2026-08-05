import { describe, it, expect } from "vitest";
import { CountdownController } from "../../src/game/entities/cat/CountdownController";

describe("CountdownController", () => {
  it("starts at configured duration", () => {
    const cd = new CountdownController(10000);
    expect(cd.remainingMs).toBe(10000);
    expect(cd.remainingSeconds).toBe(10);
  });

  it("does not activate early", () => {
    const cd = new CountdownController(10000);
    cd.start();
    cd.update(5000);
    expect(cd.hasActivated).toBe(false);
    expect(cd.remainingMs).toBe(5000);
  });

  it("activates exactly once at or after 10000 ms", () => {
    const cd = new CountdownController(10000);
    cd.start();

    // Advance to just before
    expect(cd.update(9999)).toBe(false);
    expect(cd.hasActivated).toBe(false);

    // Advance past threshold
    expect(cd.update(2)).toBe(true);
    expect(cd.hasActivated).toBe(true);
  });

  it("frame overshoot does not duplicate activation", () => {
    const cd = new CountdownController(10000);
    cd.start();

    // Big frame spike that overshoots
    expect(cd.update(15000)).toBe(true);
    expect(cd.hasActivated).toBe(true);

    // Subsequent updates should not re-fire
    expect(cd.update(1000)).toBe(false);
    expect(cd.update(1000)).toBe(false);
  });

  it("inactive state does not advance", () => {
    const cd = new CountdownController(10000);
    // Not started yet — update should not activate
    expect(cd.update(20000)).toBe(false);
    expect(cd.hasActivated).toBe(false);
  });

  it("restart restores full countdown", () => {
    const cd = new CountdownController(10000);
    cd.start();
    cd.update(10000);
    expect(cd.hasActivated).toBe(true);

    cd.reset();
    expect(cd.hasActivated).toBe(false);
    expect(cd.remainingMs).toBe(10000);
    expect(cd.state).toBe("waiting");

    cd.start();
    expect(cd.state).toBe("counting");
    expect(cd.update(5000)).toBe(false);
    expect(cd.remainingMs).toBe(5000);
  });

  it("shutdown disables updates", () => {
    const cd = new CountdownController(10000);
    cd.start();
    cd.update(5000);
    cd.disable();

    expect(cd.state).toBe("disabled");
    expect(cd.update(10000)).toBe(false);
    expect(cd.hasActivated).toBe(false);
  });

  it("remainingSeconds rounds up correctly", () => {
    const cd = new CountdownController(10000);
    cd.start();
    cd.update(100); // 9900ms remaining
    expect(cd.remainingSeconds).toBe(10); // ceil(9.9) = 10

    cd.update(1000); // 8900ms remaining
    expect(cd.remainingSeconds).toBe(9); // ceil(8.9) = 9
  });

  it("cannot start twice", () => {
    const cd = new CountdownController(10000);
    expect(cd.start()).toBe(true);
    expect(cd.start()).toBe(false);
  });
});
