import { describe, it, expect } from "vitest";
import { Direction } from "../../src/game/maze/domain/Direction";
import { openingsFromDirections, createCell } from "../../src/game/maze/domain/MazeCell";
import { MazeGraph } from "../../src/game/maze/domain/MazeGraph";
import { decideFishMove } from "../../src/game/entities/fish/FishController";

function createLinearMaze(): MazeGraph {
  // S ─ . ─ E
  const cells = [
    createCell(0, 0, openingsFromDirections(Direction.EAST), { isStart: true }),
    createCell(0, 1, openingsFromDirections(Direction.WEST, Direction.EAST)),
    createCell(0, 2, openingsFromDirections(Direction.WEST), { isExitAnchor: true }),
  ];
  return new MazeGraph({ rows: 1, cols: 3, cells });
}

function createTShapeMaze(): MazeGraph {
  //     .
  //     |
  // S ─ + ─ E
  const cells = [
    createCell(0, 1, openingsFromDirections(Direction.SOUTH), { isExitAnchor: true }),
    createCell(1, 0, openingsFromDirections(Direction.EAST), { isStart: true }),
    createCell(1, 1, openingsFromDirections(Direction.WEST, Direction.EAST, Direction.NORTH)),
    createCell(1, 2, openingsFromDirections(Direction.WEST), { isExitAnchor: true }),
  ];
  return new MazeGraph({ rows: 2, cols: 3, cells });
}

describe("decideFishMove", () => {
  it("valid direction returns canMove=true with target position", () => {
    const graph = createLinearMaze();
    const result = decideFishMove(graph, { row: 0, col: 0 }, Direction.EAST);
    expect(result.canMove).toBe(true);
    expect(result.targetPosition).toEqual({ row: 0, col: 1 });
  });

  it("wall direction returns canMove=false", () => {
    const graph = createLinearMaze();
    const result = decideFishMove(graph, { row: 0, col: 0 }, Direction.NORTH);
    expect(result.canMove).toBe(false);
    expect(result.targetPosition).toBeNull();
  });

  it("boundary direction returns canMove=false", () => {
    const graph = createLinearMaze();
    const result = decideFishMove(graph, { row: 0, col: 0 }, Direction.WEST);
    expect(result.canMove).toBe(false);
    expect(result.targetPosition).toBeNull();
  });

  it("reverse direction works when connected", () => {
    const graph = createLinearMaze();
    const result = decideFishMove(graph, { row: 0, col: 1 }, Direction.WEST);
    expect(result.canMove).toBe(true);
    expect(result.targetPosition).toEqual({ row: 0, col: 0 });
  });

  it("intersection allows multiple valid directions", () => {
    const graph = createTShapeMaze();
    const center = { row: 1, col: 1 };

    expect(decideFishMove(graph, center, Direction.WEST).canMove).toBe(true);
    expect(decideFishMove(graph, center, Direction.EAST).canMove).toBe(true);
    expect(decideFishMove(graph, center, Direction.NORTH).canMove).toBe(true);
    expect(decideFishMove(graph, center, Direction.SOUTH).canMove).toBe(false);
  });

  it("movement from empty cell returns false", () => {
    const graph = createLinearMaze();
    const result = decideFishMove(graph, { row: 0, col: 5 }, Direction.EAST);
    expect(result.canMove).toBe(false);
  });
});
