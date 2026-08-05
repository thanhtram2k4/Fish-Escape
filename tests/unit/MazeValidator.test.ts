import { describe, it, expect } from "vitest";
import { Direction } from "../../src/game/maze/domain/Direction";
import { openingsFromDirections, createCell } from "../../src/game/maze/domain/MazeCell";
import { validateMazeLevel } from "../../src/game/maze/domain/MazeValidator";

describe("MazeValidator", () => {
  it("valid simple maze passes", () => {
    const cells = [
      createCell(0, 0, openingsFromDirections(Direction.EAST), { isStart: true }),
      createCell(0, 1, openingsFromDirections(Direction.WEST), { isExitAnchor: true }),
    ];
    const result = validateMazeLevel(1, 2, cells);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("duplicate cell fails", () => {
    const cells = [
      createCell(0, 0, openingsFromDirections(Direction.EAST), { isStart: true }),
      createCell(0, 0, openingsFromDirections(Direction.WEST), { isExitAnchor: true }),
    ];
    const result = validateMazeLevel(1, 2, cells);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("Duplicate"))).toBe(true);
  });

  it("out-of-bounds cell fails", () => {
    const cells = [
      createCell(5, 5, openingsFromDirections(), { isStart: true }),
      createCell(0, 0, openingsFromDirections(), { isExitAnchor: true }),
    ];
    const result = validateMazeLevel(2, 2, cells);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("outside grid"))).toBe(true);
  });

  it("opening outside grid boundary fails", () => {
    const cells = [
      createCell(0, 0, openingsFromDirections(Direction.NORTH), { isStart: true }),
      createCell(0, 1, openingsFromDirections(), { isExitAnchor: true }),
    ];
    const result = validateMazeLevel(1, 2, cells);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("outside grid boundary"))).toBe(true);
  });

  it("one-sided connection fails", () => {
    const cells = [
      createCell(0, 0, openingsFromDirections(Direction.EAST), { isStart: true }),
      createCell(0, 1, openingsFromDirections(Direction.EAST), { isExitAnchor: true }), // opens East, not West
    ];
    const result = validateMazeLevel(1, 2, cells);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("One-sided"))).toBe(true);
  });

  it("opening toward empty cell fails", () => {
    const cells = [
      createCell(0, 0, openingsFromDirections(Direction.EAST, Direction.SOUTH), { isStart: true }),
      createCell(0, 1, openingsFromDirections(Direction.WEST), { isExitAnchor: true }),
      // (1,0) is not defined but (0,0) opens SOUTH toward it
    ];
    const result = validateMazeLevel(2, 2, cells);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("no cell defined"))).toBe(true);
  });

  it("no start cell fails", () => {
    const cells = [
      createCell(0, 0, openingsFromDirections(Direction.EAST)),
      createCell(0, 1, openingsFromDirections(Direction.WEST), { isExitAnchor: true }),
    ];
    const result = validateMazeLevel(1, 2, cells);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("No start"))).toBe(true);
  });

  it("multiple start cells fails", () => {
    const cells = [
      createCell(0, 0, openingsFromDirections(Direction.EAST), { isStart: true }),
      createCell(0, 1, openingsFromDirections(Direction.WEST), {
        isStart: true,
        isExitAnchor: true,
      }),
    ];
    const result = validateMazeLevel(1, 2, cells);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("Multiple start"))).toBe(true);
  });

  it("no exit anchors fails", () => {
    const cells = [
      createCell(0, 0, openingsFromDirections(Direction.EAST), { isStart: true }),
      createCell(0, 1, openingsFromDirections(Direction.WEST)),
    ];
    const result = validateMazeLevel(1, 2, cells);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("No exit"))).toBe(true);
  });
});

describe("Phase 02 level validation", () => {
  it("Phase 02 level passes validation", async () => {
    const { createPhase02Level, PHASE_02_ROWS, PHASE_02_COLS } =
      await import("../../src/game/maze/domain/levels/phase02");
    const cells = createPhase02Level();
    const result = validateMazeLevel(PHASE_02_ROWS, PHASE_02_COLS, cells);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });
});
