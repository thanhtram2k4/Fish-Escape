import { describe, it, expect } from "vitest";
import {
  Direction,
  ALL_DIRECTIONS,
  oppositeDirection,
  rowDelta,
  colDelta,
  directionName,
} from "../../src/game/maze/domain/Direction";

describe("Direction utilities", () => {
  describe("oppositeDirection", () => {
    it("NORTH opposite is SOUTH", () => {
      expect(oppositeDirection(Direction.NORTH)).toBe(Direction.SOUTH);
    });
    it("SOUTH opposite is NORTH", () => {
      expect(oppositeDirection(Direction.SOUTH)).toBe(Direction.NORTH);
    });
    it("EAST opposite is WEST", () => {
      expect(oppositeDirection(Direction.EAST)).toBe(Direction.WEST);
    });
    it("WEST opposite is EAST", () => {
      expect(oppositeDirection(Direction.WEST)).toBe(Direction.EAST);
    });
    it("double opposite returns original", () => {
      for (const dir of ALL_DIRECTIONS) {
        expect(oppositeDirection(oppositeDirection(dir))).toBe(dir);
      }
    });
  });

  describe("rowDelta", () => {
    it("NORTH is -1", () => expect(rowDelta(Direction.NORTH)).toBe(-1));
    it("SOUTH is +1", () => expect(rowDelta(Direction.SOUTH)).toBe(1));
    it("EAST is 0", () => expect(rowDelta(Direction.EAST)).toBe(0));
    it("WEST is 0", () => expect(rowDelta(Direction.WEST)).toBe(0));
  });

  describe("colDelta", () => {
    it("EAST is +1", () => expect(colDelta(Direction.EAST)).toBe(1));
    it("WEST is -1", () => expect(colDelta(Direction.WEST)).toBe(-1));
    it("NORTH is 0", () => expect(colDelta(Direction.NORTH)).toBe(0));
    it("SOUTH is 0", () => expect(colDelta(Direction.SOUTH)).toBe(0));
  });

  describe("directionName", () => {
    it("returns human-readable names", () => {
      expect(directionName(Direction.NORTH)).toBe("NORTH");
      expect(directionName(Direction.EAST)).toBe("EAST");
      expect(directionName(Direction.SOUTH)).toBe("SOUTH");
      expect(directionName(Direction.WEST)).toBe("WEST");
    });
  });

  describe("ALL_DIRECTIONS", () => {
    it("contains exactly four directions", () => {
      expect(ALL_DIRECTIONS).toHaveLength(4);
    });
    it("is deterministic order NESW", () => {
      expect(ALL_DIRECTIONS).toEqual([
        Direction.NORTH,
        Direction.EAST,
        Direction.SOUTH,
        Direction.WEST,
      ]);
    });
  });
});
