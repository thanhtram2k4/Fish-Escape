import { describe, it, expect } from "vitest";
import { AStarPathfinder, PathStatus } from "../../src/game/ai/pathfinding";
import { MazeGraph } from "../../src/game/maze/domain/MazeGraph";
import { Direction } from "../../src/game/maze/domain/Direction";
import { createCell, openingsFromDirections } from "../../src/game/maze/domain/MazeCell";

const N = Direction.NORTH;
const E = Direction.EAST;
const S = Direction.SOUTH;
const W = Direction.WEST;

function c(row: number, col: number, openings: Direction[], opts?: { start?: boolean }) {
  return createCell(row, col, openingsFromDirections(...openings), {
    isStart: opts?.start,
  });
}

/** Simple 3x3 grid:
 *  S - .
 *  |   |
 *  . - .
 *  |
 *  .
 */
function makeSimpleGraph(): MazeGraph {
  return new MazeGraph({
    rows: 3,
    cols: 3,
    cells: [
      c(0, 0, [E, S], { start: true }),
      c(0, 1, [W, E]),
      c(0, 2, [W, S]),
      c(1, 0, [N, S]),
      c(1, 2, [N, S]),
      c(2, 0, [N]),
      c(2, 2, [N]),
    ],
  });
}

/** Linear 1x5:  S - . - . - . - . */
function makeLinearGraph(): MazeGraph {
  return new MazeGraph({
    rows: 1,
    cols: 5,
    cells: [
      c(0, 0, [E], { start: true }),
      c(0, 1, [W, E]),
      c(0, 2, [W, E]),
      c(0, 3, [W, E]),
      c(0, 4, [W]),
    ],
  });
}

/** Disconnected graph: two separate cells */
function makeDisconnectedGraph(): MazeGraph {
  return new MazeGraph({
    rows: 1,
    cols: 3,
    cells: [
      c(0, 0, [E], { start: true }),
      c(0, 1, [W]), // only connects to 0,0
      c(0, 2, []), // isolated
    ],
  });
}

/** Loop graph — two paths from start to target */
function makeLoopGraph(): MazeGraph {
  return new MazeGraph({
    rows: 2,
    cols: 3,
    cells: [
      c(0, 0, [E, S], { start: true }),
      c(0, 1, [W, E]),
      c(0, 2, [W, S]),
      c(1, 0, [N, E]),
      c(1, 1, [W, E]),
      c(1, 2, [W, N]),
    ],
  });
}

/** Graph with one-sided opening: (0,0) opens E, (0,1) does NOT open W */
function makeOneSidedGraph(): MazeGraph {
  return new MazeGraph({
    rows: 1,
    cols: 2,
    cells: [
      c(0, 0, [E], { start: true }),
      c(0, 1, []), // No W opening — not reciprocal
    ],
  });
}

describe("AStarPathfinder", () => {
  describe("basic cases", () => {
    it("start equals target returns StartEqualsTarget with single-node path", () => {
      const graph = makeSimpleGraph();
      const finder = new AStarPathfinder(graph);
      const result = finder.findPath({ row: 0, col: 0 }, { row: 0, col: 0 });
      expect(result.status).toBe(PathStatus.StartEqualsTarget);
      expect(result.path).toHaveLength(1);
      expect(result.path[0]).toEqual({ row: 0, col: 0 });
    });

    it("finds direct one-edge path", () => {
      const graph = makeSimpleGraph();
      const finder = new AStarPathfinder(graph);
      const result = finder.findPath({ row: 0, col: 0 }, { row: 0, col: 1 });
      expect(result.status).toBe(PathStatus.Found);
      expect(result.path).toHaveLength(2);
      expect(result.path[0]).toEqual({ row: 0, col: 0 });
      expect(result.path[1]).toEqual({ row: 0, col: 1 });
    });

    it("finds multi-step path", () => {
      const graph = makeLinearGraph();
      const finder = new AStarPathfinder(graph);
      const result = finder.findPath({ row: 0, col: 0 }, { row: 0, col: 4 });
      expect(result.status).toBe(PathStatus.Found);
      expect(result.path).toHaveLength(5);
      expect(result.path[0]).toEqual({ row: 0, col: 0 });
      expect(result.path[4]).toEqual({ row: 0, col: 4 });
    });
  });

  describe("determinism", () => {
    it("produces deterministic shortest path", () => {
      const graph = makeLoopGraph();
      const finder = new AStarPathfinder(graph);
      const r1 = finder.findPath({ row: 0, col: 0 }, { row: 0, col: 2 });
      const r2 = finder.findPath({ row: 0, col: 0 }, { row: 0, col: 2 });
      expect(r1.path).toEqual(r2.path);
      expect(r1.path).toHaveLength(3); // shortest is 3 cells
    });

    it("uses deterministic tie-breaking", () => {
      const graph = makeLoopGraph();
      const finder = new AStarPathfinder(graph);
      const result = finder.findPath({ row: 0, col: 0 }, { row: 1, col: 2 });
      // Both paths have length 4; tie-break should be deterministic
      const result2 = finder.findPath({ row: 0, col: 0 }, { row: 1, col: 2 });
      expect(result.path).toEqual(result2.path);
    });
  });

  describe("edge cases", () => {
    it("looped maze terminates correctly", () => {
      const graph = makeLoopGraph();
      const finder = new AStarPathfinder(graph);
      const result = finder.findPath({ row: 1, col: 2 }, { row: 0, col: 0 });
      expect(result.status).toBe(PathStatus.Found);
      expect(result.path.length).toBeGreaterThanOrEqual(3);
    });

    it("dead end handled correctly", () => {
      const graph = makeSimpleGraph();
      const finder = new AStarPathfinder(graph);
      const result = finder.findPath({ row: 2, col: 0 }, { row: 2, col: 2 });
      expect(result.status).toBe(PathStatus.Found);
      // Must go up and around
      expect(result.path.length).toBeGreaterThan(2);
    });

    it("returns NoPath when no path exists", () => {
      const graph = makeDisconnectedGraph();
      const finder = new AStarPathfinder(graph);
      const result = finder.findPath({ row: 0, col: 0 }, { row: 0, col: 2 });
      expect(result.status).toBe(PathStatus.NoPath);
      expect(result.path).toHaveLength(0);
    });

    it("returns InvalidStart for non-existent start", () => {
      const graph = makeSimpleGraph();
      const finder = new AStarPathfinder(graph);
      const result = finder.findPath({ row: 5, col: 5 }, { row: 0, col: 0 });
      expect(result.status).toBe(PathStatus.InvalidStart);
    });

    it("returns InvalidTarget for non-existent target", () => {
      const graph = makeSimpleGraph();
      const finder = new AStarPathfinder(graph);
      const result = finder.findPath({ row: 0, col: 0 }, { row: 5, col: 5 });
      expect(result.status).toBe(PathStatus.InvalidTarget);
    });

    it("returns InvalidStart for position with no cell", () => {
      const graph = makeSimpleGraph();
      const finder = new AStarPathfinder(graph);
      // (1,1) has no cell in the simple graph
      const result = finder.findPath({ row: 1, col: 1 }, { row: 0, col: 0 });
      expect(result.status).toBe(PathStatus.InvalidStart);
    });
  });

  describe("connectivity rules", () => {
    it("does not traverse one-sided opening", () => {
      const graph = makeOneSidedGraph();
      const finder = new AStarPathfinder(graph);
      const result = finder.findPath({ row: 0, col: 0 }, { row: 0, col: 1 });
      expect(result.status).toBe(PathStatus.NoPath);
    });

    it("path uses committed graph state", () => {
      const graph = makeSimpleGraph();
      const finder = new AStarPathfinder(graph);
      const versionBefore = graph.version;
      const result = finder.findPath({ row: 0, col: 0 }, { row: 2, col: 0 });
      expect(result.status).toBe(PathStatus.Found);
      // Graph version unchanged
      expect(graph.version).toBe(versionBefore);
    });

    it("does not mutate MazeGraph", () => {
      const graph = makeSimpleGraph();
      const finder = new AStarPathfinder(graph);
      const cellsBefore = graph.allCells().map((c) => ({ ...c, position: { ...c.position } }));
      finder.findPath({ row: 0, col: 0 }, { row: 2, col: 2 });
      const cellsAfter = graph.allCells().map((c) => ({ ...c, position: { ...c.position } }));
      expect(cellsAfter).toEqual(cellsBefore);
    });

    it("path changes after committed rotation", () => {
      // Create a graph where rotating a tile changes the optimal path
      const graph = new MazeGraph({
        rows: 1,
        cols: 3,
        cells: [
          c(0, 0, [E], { start: true }),
          createCell(0, 1, openingsFromDirections(W, E), { rotatable: true }),
          c(0, 2, [W]),
        ],
      });

      const finder = new AStarPathfinder(graph);
      const before = finder.findPath({ row: 0, col: 0 }, { row: 0, col: 2 });
      expect(before.status).toBe(PathStatus.Found);

      // Rotate cell (0,1): W,E -> N,S — breaks the path
      graph.rotateCell({ row: 0, col: 1 });

      const after = finder.findPath({ row: 0, col: 0 }, { row: 0, col: 2 });
      expect(after.status).toBe(PathStatus.NoPath);
    });
  });

  describe("path format", () => {
    it("path includes both start and target", () => {
      const graph = makeLinearGraph();
      const finder = new AStarPathfinder(graph);
      const result = finder.findPath({ row: 0, col: 0 }, { row: 0, col: 2 });
      expect(result.path[0]).toEqual({ row: 0, col: 0 });
      expect(result.path[result.path.length - 1]).toEqual({ row: 0, col: 2 });
    });

    it("path has no duplicate start node", () => {
      const graph = makeLinearGraph();
      const finder = new AStarPathfinder(graph);
      const result = finder.findPath({ row: 0, col: 0 }, { row: 0, col: 3 });
      // Check no duplicates
      const keys = result.path.map((p) => `${p.row},${p.col}`);
      expect(new Set(keys).size).toBe(keys.length);
    });
  });
});
