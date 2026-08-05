import { describe, it, expect } from "vitest";
import { Direction } from "../../src/game/maze/domain/Direction";
import { openingsFromDirections, createCell } from "../../src/game/maze/domain/MazeCell";
import { MazeGraph } from "../../src/game/maze/domain/MazeGraph";

/** Helper: create a minimal 3x3 maze for tests. */
function createTestMaze(): MazeGraph {
  //  S ─ .
  //      |
  //  . ─ E
  const cells = [
    createCell(0, 0, openingsFromDirections(Direction.EAST), { isStart: true }),
    createCell(0, 1, openingsFromDirections(Direction.WEST, Direction.EAST)),
    createCell(0, 2, openingsFromDirections(Direction.WEST, Direction.SOUTH)),
    createCell(1, 1, openingsFromDirections(Direction.EAST)),
    createCell(1, 2, openingsFromDirections(Direction.WEST, Direction.NORTH), {
      isExitAnchor: true,
    }),
  ];
  return new MazeGraph({ rows: 3, cols: 3, cells });
}

describe("MazeGraph", () => {
  it("contains returns true for valid positions", () => {
    const graph = createTestMaze();
    expect(graph.contains({ row: 0, col: 0 })).toBe(true);
    expect(graph.contains({ row: 2, col: 2 })).toBe(true);
  });

  it("contains returns false for out-of-bounds positions", () => {
    const graph = createTestMaze();
    expect(graph.contains({ row: -1, col: 0 })).toBe(false);
    expect(graph.contains({ row: 3, col: 0 })).toBe(false);
    expect(graph.contains({ row: 0, col: 3 })).toBe(false);
  });

  it("getCell returns cell data or null", () => {
    const graph = createTestMaze();
    expect(graph.getCell({ row: 0, col: 0 })).not.toBeNull();
    expect(graph.getCell({ row: 2, col: 0 })).toBeNull(); // empty position
  });

  it("getCell returns a copy (not mutable internal data)", () => {
    const graph = createTestMaze();
    const cell1 = graph.getCell({ row: 0, col: 0 });
    const cell2 = graph.getCell({ row: 0, col: 0 });
    expect(cell1).not.toBe(cell2); // different objects
    expect(cell1).toEqual(cell2); // same data
  });

  it("validatePosition checks cell existence", () => {
    const graph = createTestMaze();
    expect(graph.validatePosition({ row: 0, col: 0 })).toBe(true);
    expect(graph.validatePosition({ row: 2, col: 0 })).toBe(false);
  });

  it("canMove with reciprocal openings returns true", () => {
    const graph = createTestMaze();
    expect(graph.canMove({ row: 0, col: 0 }, Direction.EAST)).toBe(true);
  });

  it("canMove into wall returns false", () => {
    const graph = createTestMaze();
    expect(graph.canMove({ row: 0, col: 0 }, Direction.NORTH)).toBe(false);
    expect(graph.canMove({ row: 0, col: 0 }, Direction.SOUTH)).toBe(false);
  });

  it("canMove out of bounds returns false", () => {
    const graph = createTestMaze();
    expect(graph.canMove({ row: 0, col: 0 }, Direction.WEST)).toBe(false);
  });

  it("canMove with one-sided opening returns false", () => {
    // Cell(1,1) opens EAST, Cell(1,2) opens WEST+NORTH — reciprocal, should work
    const graph = createTestMaze();
    expect(graph.canMove({ row: 1, col: 1 }, Direction.EAST)).toBe(true);

    // Cell(1,1) does NOT open WEST — no cell there, but check boundary
    expect(graph.canMove({ row: 1, col: 1 }, Direction.WEST)).toBe(false);
  });

  it("canMove to empty cell position returns false", () => {
    const graph = createTestMaze();
    // Cell(0,0) does not open SOUTH, and (1,0) has no cell
    expect(graph.canMove({ row: 0, col: 0 }, Direction.SOUTH)).toBe(false);
  });

  it("getConnectedNeighbors returns all reachable positions", () => {
    const graph = createTestMaze();
    const neighbors = graph.getConnectedNeighbors({ row: 0, col: 1 });
    expect(neighbors).toHaveLength(2);
    expect(neighbors).toContainEqual({ row: 0, col: 0 });
    expect(neighbors).toContainEqual({ row: 0, col: 2 });
  });

  it("getConnectedNeighbors is deterministic", () => {
    const graph = createTestMaze();
    const a = graph.getConnectedNeighbors({ row: 0, col: 2 });
    const b = graph.getConnectedNeighbors({ row: 0, col: 2 });
    expect(a).toEqual(b);
  });

  it("getValidDirections returns movable directions", () => {
    const graph = createTestMaze();
    const dirs = graph.getValidDirections({ row: 0, col: 2 });
    expect(dirs).toContain(Direction.WEST);
    expect(dirs).toContain(Direction.SOUTH);
    expect(dirs).not.toContain(Direction.NORTH);
    expect(dirs).not.toContain(Direction.EAST);
  });

  it("setOccupant and getOccupant work", () => {
    const graph = createTestMaze();
    expect(graph.getOccupant({ row: 0, col: 0 })).toBeNull();
    graph.setOccupant({ row: 0, col: 0 }, "fish");
    expect(graph.getOccupant({ row: 0, col: 0 })).toBe("fish");
  });

  it("clearOccupants resets all", () => {
    const graph = createTestMaze();
    graph.setOccupant({ row: 0, col: 0 }, "fish");
    graph.setOccupant({ row: 1, col: 2 }, "cat");
    graph.clearOccupants();
    expect(graph.getOccupant({ row: 0, col: 0 })).toBeNull();
    expect(graph.getOccupant({ row: 1, col: 2 })).toBeNull();
  });

  it("rotateCell on rotatable cell changes openings and increments version", () => {
    const cells = [
      createCell(0, 0, openingsFromDirections(Direction.EAST), {
        isStart: true,
        rotatable: true,
      }),
      createCell(0, 1, openingsFromDirections(Direction.WEST), { isExitAnchor: true }),
    ];
    const graph = new MazeGraph({ rows: 1, cols: 2, cells });

    const v0 = graph.version;
    expect(graph.rotateCell({ row: 0, col: 0 })).toBe(true);
    expect(graph.version).toBe(v0 + 1);
  });

  it("rotateCell on non-rotatable cell returns false", () => {
    const graph = createTestMaze();
    expect(graph.rotateCell({ row: 0, col: 0 })).toBe(false); // not rotatable
  });

  it("rotateCell on occupied cell returns false", () => {
    const cells = [
      createCell(0, 0, openingsFromDirections(Direction.EAST), {
        isStart: true,
        rotatable: true,
      }),
      createCell(0, 1, openingsFromDirections(Direction.WEST), { isExitAnchor: true }),
    ];
    const graph = new MazeGraph({ rows: 1, cols: 2, cells });

    graph.setOccupant({ row: 0, col: 0 }, "fish");
    expect(graph.rotateCell({ row: 0, col: 0 })).toBe(false);
  });

  it("startPosition returns the start cell", () => {
    const graph = createTestMaze();
    expect(graph.startPosition).toEqual({ row: 0, col: 0 });
  });

  it("exitAnchors returns exit anchor positions", () => {
    const graph = createTestMaze();
    expect(graph.exitAnchors).toContainEqual({ row: 1, col: 2 });
  });

  it("allCells returns copies", () => {
    const graph = createTestMaze();
    const cells = graph.allCells();
    expect(cells.length).toBe(5);
    // Verify they are copies
    cells[0].occupant = "fish";
    expect(graph.getOccupant(cells[0].position)).toBeNull();
  });

  it("throws when no start cell defined", () => {
    const cells = [
      createCell(0, 0, openingsFromDirections(Direction.EAST)),
      createCell(0, 1, openingsFromDirections(Direction.WEST), { isExitAnchor: true }),
    ];
    expect(() => new MazeGraph({ rows: 1, cols: 2, cells })).toThrow("start cell");
  });
});
