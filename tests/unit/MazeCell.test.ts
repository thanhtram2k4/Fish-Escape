import { describe, it, expect } from "vitest";
import { Direction } from "../../src/game/maze/domain/Direction";
import {
  hasOpening,
  setOpening,
  rotateOpenings90CW,
  openingsFromDirections,
  getOpenDirections,
  createCell,
  cellOpensToward,
  areMutuallyConnected,
} from "../../src/game/maze/domain/MazeCell";

describe("OpeningsMask", () => {
  it("starts with no openings", () => {
    const mask = 0;
    expect(hasOpening(mask, Direction.NORTH)).toBe(false);
    expect(hasOpening(mask, Direction.EAST)).toBe(false);
    expect(hasOpening(mask, Direction.SOUTH)).toBe(false);
    expect(hasOpening(mask, Direction.WEST)).toBe(false);
  });

  it("sets and checks individual openings", () => {
    let mask = 0;
    mask = setOpening(mask, Direction.NORTH, true);
    expect(hasOpening(mask, Direction.NORTH)).toBe(true);
    expect(hasOpening(mask, Direction.EAST)).toBe(false);
  });

  it("clears individual openings", () => {
    let mask = openingsFromDirections(Direction.NORTH, Direction.EAST);
    mask = setOpening(mask, Direction.NORTH, false);
    expect(hasOpening(mask, Direction.NORTH)).toBe(false);
    expect(hasOpening(mask, Direction.EAST)).toBe(true);
  });

  it("openingsFromDirections creates correct mask", () => {
    const mask = openingsFromDirections(Direction.NORTH, Direction.SOUTH);
    expect(hasOpening(mask, Direction.NORTH)).toBe(true);
    expect(hasOpening(mask, Direction.SOUTH)).toBe(true);
    expect(hasOpening(mask, Direction.EAST)).toBe(false);
    expect(hasOpening(mask, Direction.WEST)).toBe(false);
  });

  it("getOpenDirections returns correct directions", () => {
    const mask = openingsFromDirections(Direction.EAST, Direction.WEST);
    const dirs = getOpenDirections(mask);
    expect(dirs).toHaveLength(2);
    expect(dirs).toContain(Direction.EAST);
    expect(dirs).toContain(Direction.WEST);
  });
});

describe("rotateOpenings90CW", () => {
  it("rotates N->E, E->S, S->W, W->N", () => {
    const north = openingsFromDirections(Direction.NORTH);
    expect(hasOpening(rotateOpenings90CW(north), Direction.EAST)).toBe(true);

    const east = openingsFromDirections(Direction.EAST);
    expect(hasOpening(rotateOpenings90CW(east), Direction.SOUTH)).toBe(true);

    const south = openingsFromDirections(Direction.SOUTH);
    expect(hasOpening(rotateOpenings90CW(south), Direction.WEST)).toBe(true);

    const west = openingsFromDirections(Direction.WEST);
    expect(hasOpening(rotateOpenings90CW(west), Direction.NORTH)).toBe(true);
  });

  it("four rotations returns to original", () => {
    const mask = openingsFromDirections(Direction.NORTH, Direction.EAST);
    let rotated = mask;
    for (let i = 0; i < 4; i++) {
      rotated = rotateOpenings90CW(rotated);
    }
    expect(rotated).toBe(mask);
  });

  it("rotates compound openings", () => {
    // N+E should become E+S
    const mask = openingsFromDirections(Direction.NORTH, Direction.EAST);
    const rotated = rotateOpenings90CW(mask);
    expect(hasOpening(rotated, Direction.EAST)).toBe(true);
    expect(hasOpening(rotated, Direction.SOUTH)).toBe(true);
    expect(hasOpening(rotated, Direction.NORTH)).toBe(false);
    expect(hasOpening(rotated, Direction.WEST)).toBe(false);
  });

  it("clockwise: North maps to East", () => {
    const mask = openingsFromDirections(Direction.NORTH);
    const rotated = rotateOpenings90CW(mask);
    expect(hasOpening(rotated, Direction.EAST)).toBe(true);
    expect(getOpenDirections(rotated)).toHaveLength(1);
  });

  it("clockwise: East maps to South", () => {
    const mask = openingsFromDirections(Direction.EAST);
    const rotated = rotateOpenings90CW(mask);
    expect(hasOpening(rotated, Direction.SOUTH)).toBe(true);
    expect(getOpenDirections(rotated)).toHaveLength(1);
  });

  it("clockwise: South maps to West", () => {
    const mask = openingsFromDirections(Direction.SOUTH);
    const rotated = rotateOpenings90CW(mask);
    expect(hasOpening(rotated, Direction.WEST)).toBe(true);
    expect(getOpenDirections(rotated)).toHaveLength(1);
  });

  it("clockwise: West maps to North", () => {
    const mask = openingsFromDirections(Direction.WEST);
    const rotated = rotateOpenings90CW(mask);
    expect(hasOpening(rotated, Direction.NORTH)).toBe(true);
    expect(getOpenDirections(rotated)).toHaveLength(1);
  });

  it("straight tile rotates correctly (E-W -> N-S)", () => {
    const mask = openingsFromDirections(Direction.EAST, Direction.WEST);
    const rotated = rotateOpenings90CW(mask);
    expect(hasOpening(rotated, Direction.NORTH)).toBe(true);
    expect(hasOpening(rotated, Direction.SOUTH)).toBe(true);
    expect(hasOpening(rotated, Direction.EAST)).toBe(false);
    expect(hasOpening(rotated, Direction.WEST)).toBe(false);
  });

  it("corner tile rotates correctly (N-E -> E-S)", () => {
    const mask = openingsFromDirections(Direction.NORTH, Direction.EAST);
    const rotated = rotateOpenings90CW(mask);
    expect(hasOpening(rotated, Direction.EAST)).toBe(true);
    expect(hasOpening(rotated, Direction.SOUTH)).toBe(true);
    expect(getOpenDirections(rotated)).toHaveLength(2);
  });

  it("T-junction rotates correctly (N-E-S -> E-S-W)", () => {
    const mask = openingsFromDirections(Direction.NORTH, Direction.EAST, Direction.SOUTH);
    const rotated = rotateOpenings90CW(mask);
    expect(hasOpening(rotated, Direction.EAST)).toBe(true);
    expect(hasOpening(rotated, Direction.SOUTH)).toBe(true);
    expect(hasOpening(rotated, Direction.WEST)).toBe(true);
    expect(hasOpening(rotated, Direction.NORTH)).toBe(false);
  });

  it("cross remains cross after rotation", () => {
    const mask = openingsFromDirections(
      Direction.NORTH,
      Direction.EAST,
      Direction.SOUTH,
      Direction.WEST,
    );
    const rotated = rotateOpenings90CW(mask);
    expect(rotated).toBe(mask);
  });

  it("empty remains empty after rotation", () => {
    const mask = 0;
    const rotated = rotateOpenings90CW(mask);
    expect(rotated).toBe(0);
  });

  it("four rotations restore original for all tile types", () => {
    const masks = [
      openingsFromDirections(Direction.NORTH), // dead-end
      openingsFromDirections(Direction.NORTH, Direction.SOUTH), // straight
      openingsFromDirections(Direction.NORTH, Direction.EAST), // corner
      openingsFromDirections(Direction.NORTH, Direction.EAST, Direction.SOUTH), // T
      openingsFromDirections(Direction.NORTH, Direction.EAST, Direction.SOUTH, Direction.WEST), // cross
      0, // empty
    ];

    for (const mask of masks) {
      let rotated = mask;
      for (let i = 0; i < 4; i++) {
        rotated = rotateOpenings90CW(rotated);
      }
      expect(rotated).toBe(mask);
    }
  });
});

describe("MazeCell", () => {
  it("createCell sets correct defaults", () => {
    const cell = createCell(3, 5, openingsFromDirections(Direction.NORTH));
    expect(cell.position.row).toBe(3);
    expect(cell.position.col).toBe(5);
    expect(cell.rotatable).toBe(false);
    expect(cell.occupant).toBeNull();
    expect(cell.isExitAnchor).toBe(false);
    expect(cell.isStart).toBe(false);
  });

  it("createCell respects options", () => {
    const cell = createCell(0, 0, 0, { rotatable: true, isStart: true });
    expect(cell.rotatable).toBe(true);
    expect(cell.isStart).toBe(true);
  });

  it("cellOpensToward checks openings", () => {
    const cell = createCell(0, 0, openingsFromDirections(Direction.EAST, Direction.SOUTH));
    expect(cellOpensToward(cell, Direction.EAST)).toBe(true);
    expect(cellOpensToward(cell, Direction.SOUTH)).toBe(true);
    expect(cellOpensToward(cell, Direction.NORTH)).toBe(false);
    expect(cellOpensToward(cell, Direction.WEST)).toBe(false);
  });

  it("areMutuallyConnected requires both sides open", () => {
    const cellA = createCell(0, 0, openingsFromDirections(Direction.EAST));
    const cellB = createCell(0, 1, openingsFromDirections(Direction.WEST));
    expect(areMutuallyConnected(cellA, Direction.EAST, cellB)).toBe(true);
  });

  it("areMutuallyConnected rejects one-sided connection", () => {
    const cellA = createCell(0, 0, openingsFromDirections(Direction.EAST));
    const cellB = createCell(0, 1, openingsFromDirections(Direction.EAST)); // opens East, not West
    expect(areMutuallyConnected(cellA, Direction.EAST, cellB)).toBe(false);
  });
});
