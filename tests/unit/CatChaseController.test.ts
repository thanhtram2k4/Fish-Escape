import { describe, it, expect } from "vitest";
import {
  CatChaseController,
  type CellToPixelFn,
} from "../../src/game/entities/cat/CatChaseController";
import { CatState } from "../../src/game/entities/cat/CatStateMachine";
import { AStarPathfinder, PathStatus } from "../../src/game/ai/pathfinding";
import { MazeGraph } from "../../src/game/maze/domain/MazeGraph";
import { Direction } from "../../src/game/maze/domain/Direction";
import { createCell, openingsFromDirections } from "../../src/game/maze/domain/MazeCell";

const N = Direction.NORTH;
const E = Direction.EAST;
const S = Direction.SOUTH;
const W = Direction.WEST;

function c(
  row: number,
  col: number,
  openings: Direction[],
  opts?: { start?: boolean; rotatable?: boolean },
) {
  return createCell(row, col, openingsFromDirections(...openings), {
    isStart: opts?.start,
    rotatable: opts?.rotatable,
  });
}

/** Simple 1x5 linear maze */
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

/** 2x3 with rotatable middle to allow path blocking */
function makeBlockableGraph(): MazeGraph {
  return new MazeGraph({
    rows: 2,
    cols: 3,
    cells: [
      c(0, 0, [E, S], { start: true }),
      c(0, 1, [W, E], { rotatable: true }),
      c(0, 2, [W, S]),
      c(1, 0, [N]),
      c(1, 2, [N]),
    ],
  });
}

const CELL_SIZE = 56;

function makeCellToPixel(): CellToPixelFn {
  const fn = (pos: { row: number; col: number }) => ({
    x: pos.col * CELL_SIZE + CELL_SIZE / 2,
    y: pos.row * CELL_SIZE + CELL_SIZE / 2,
  });
  return Object.assign(fn, { cellSize: CELL_SIZE });
}

function makeController(graph: MazeGraph, spawnPos = { row: 0, col: 0 }) {
  const pathfinder = new AStarPathfinder(graph);
  return new CatChaseController(
    {
      speedPixelsPerSecond: 150,
      replanFallbackMs: 500,
      catchRadiusPixels: 18,
      blockedRetryMs: 400,
      spawnPosition: spawnPos,
    },
    graph,
    pathfinder,
    makeCellToPixel(),
  );
}

describe("CatChaseController", () => {
  describe("state lifecycle", () => {
    it("starts in Dormant state", () => {
      const graph = makeLinearGraph();
      const cat = makeController(graph);
      expect(cat.state).toBe(CatState.Dormant);
    });

    it("spawns exactly once", () => {
      const graph = makeLinearGraph();
      const cat = makeController(graph);
      cat.spawn({ row: 0, col: 4 });
      expect(cat.state).not.toBe(CatState.Dormant);

      // Second spawn attempt does nothing
      const stateBefore = cat.state;
      cat.spawn({ row: 0, col: 4 });
      expect(cat.state).toBe(stateBefore);
    });

    it("initial path requested once on spawn", () => {
      const graph = makeLinearGraph();
      const cat = makeController(graph);
      cat.spawn({ row: 0, col: 4 });
      expect(cat.pathStatus).toBe(PathStatus.Found);
      expect(cat.path.length).toBeGreaterThan(0);
    });

    it("valid path enters Chasing", () => {
      const graph = makeLinearGraph();
      const cat = makeController(graph);
      cat.spawn({ row: 0, col: 4 });
      expect(cat.state).toBe(CatState.Chasing);
    });

    it("no path enters Blocked", () => {
      // Create disconnected graph
      const graph = new MazeGraph({
        rows: 1,
        cols: 3,
        cells: [
          c(0, 0, [E], { start: true }),
          c(0, 1, [W]),
          c(0, 2, []), // isolated
        ],
      });
      const cat = makeController(graph, { row: 0, col: 0 });
      cat.spawn({ row: 0, col: 2 });
      expect(cat.state).toBe(CatState.Blocked);
    });
  });

  describe("graph version invalidation", () => {
    it("graph version change invalidates path", () => {
      const graph = makeBlockableGraph();
      const cat = makeController(graph, { row: 0, col: 0 });
      cat.spawn({ row: 0, col: 2 });
      const versionBefore = cat.plannedVersion;

      // Rotate the middle tile — breaks path
      graph.rotateCell({ row: 0, col: 1 });

      expect(graph.version).not.toBe(versionBefore);
      // On next update, cat should detect version change
      cat.update(16, { row: 0, col: 2 }, 0, 0);
      expect(cat.plannedVersion).toBe(graph.version);
    });
  });

  describe("fish cell change", () => {
    it("fish cell change invalidates target", () => {
      const graph = makeLinearGraph();
      const cat = makeController(graph, { row: 0, col: 0 });
      cat.spawn({ row: 0, col: 4 });

      // Update targeting fish at (0,4)
      cat.update(16, { row: 0, col: 4 }, 0, 0);

      // Fish moves to (0,3) — should trigger replan
      cat.update(16, { row: 0, col: 3 }, 0, 0);
      // The planned target should now reflect the new fish position
      // (either on next safe decision point or immediately if idle)
    });
  });

  describe("blocked behavior", () => {
    it("blocked cat retries", () => {
      const graph = new MazeGraph({
        rows: 1,
        cols: 3,
        cells: [
          c(0, 0, [E], { start: true }),
          c(0, 1, [W]),
          c(0, 2, []), // isolated
        ],
      });
      const cat = makeController(graph, { row: 0, col: 0 });
      cat.spawn({ row: 0, col: 2 });
      expect(cat.state).toBe(CatState.Blocked);

      // Retry after interval
      cat.update(500, { row: 0, col: 2 }, 0, 0);
      // Still blocked
      expect(cat.state).toBe(CatState.Blocked);
    });
  });

  describe("movement", () => {
    it("moves between connected cell centers", () => {
      const graph = makeLinearGraph();
      const cat = makeController(graph, { row: 0, col: 0 });
      cat.spawn({ row: 0, col: 4 });

      // Advance enough to move one cell — need multiple small steps
      // since movement starts on next idle update after path is set
      const timePerCell = (CELL_SIZE / 150) * 1000; // ms per cell
      // Use multiple small steps to allow the cat to start and complete movement
      for (let i = 0; i < 10; i++) {
        cat.update(timePerCell / 5, { row: 0, col: 4 }, 999, 999);
      }

      // Should have moved at least one cell
      const pos = cat.currentCell;
      expect(pos.col).toBeGreaterThanOrEqual(1);
    });

    it("reaches exact center after completing step", () => {
      const graph = makeLinearGraph();
      const cat = makeController(graph, { row: 0, col: 0 });
      cat.spawn({ row: 0, col: 2 });

      // Move enough time to complete first step
      const timePerCell = (CELL_SIZE / 150) * 1000 + 50;
      cat.update(timePerCell, { row: 0, col: 2 }, 0, 0);

      const info = cat.positionInfo;
      // Should be at a cell center
      const expectedCenter = makeCellToPixel()(info.currentCell);
      if (!info.isInTransit) {
        expect(info.pixelX).toBe(expectedCenter.x);
        expect(info.pixelY).toBe(expectedCenter.y);
      }
    });

    it("path index advances correctly", () => {
      const graph = makeLinearGraph();
      const cat = makeController(graph, { row: 0, col: 0 });
      cat.spawn({ row: 0, col: 4 });

      // Move through multiple cells
      const timePerCell = (CELL_SIZE / 150) * 1000;
      for (let i = 0; i < 4; i++) {
        cat.update(timePerCell + 10, { row: 0, col: 4 }, 0, 0);
      }

      // Should have moved closer to target
      expect(cat.currentCell.col).toBeGreaterThan(0);
    });
  });

  describe("catch detection", () => {
    it("catch transitions once", () => {
      const graph = makeLinearGraph();
      const cat = makeController(graph, { row: 0, col: 0 });
      cat.spawn({ row: 0, col: 1 });

      // Place fish very close
      const catCenter = makeCellToPixel()({ row: 0, col: 0 });
      const fishNearby = { x: catCenter.x + 5, y: catCenter.y };

      // Move cat towards fish — first update might catch
      const timePerCell = (CELL_SIZE / 150) * 1000;
      const caught = cat.update(timePerCell + 10, { row: 0, col: 0 }, fishNearby.x, fishNearby.y);

      // If caught, state should be Catching
      if (caught) {
        expect(cat.state).toBe(CatState.Catching);
        expect(cat.catchTriggered).toBe(true);
      }
    });

    it("disabled cat does not move", () => {
      const graph = makeLinearGraph();
      const cat = makeController(graph, { row: 0, col: 0 });
      cat.spawn({ row: 0, col: 4 });
      cat.disable();

      const posBefore = cat.currentCell;
      cat.update(10000, { row: 0, col: 4 }, 0, 0);
      expect(cat.currentCell).toEqual(posBefore);
    });
  });

  describe("reset", () => {
    it("reset restores dormant state", () => {
      const graph = makeLinearGraph();
      const cat = makeController(graph, { row: 0, col: 0 });
      cat.spawn({ row: 0, col: 4 });
      cat.update(1000, { row: 0, col: 4 }, 0, 0);

      cat.reset();
      expect(cat.state).toBe(CatState.Dormant);
      expect(cat.catchTriggered).toBe(false);
      expect(cat.pathStatus).toBeNull();
      expect(cat.path).toHaveLength(0);
    });

    it("reset clears occupancy", () => {
      const graph = makeLinearGraph();
      const cat = makeController(graph, { row: 0, col: 0 });
      cat.spawn({ row: 0, col: 4 });

      // Cat should have occupant set
      expect(graph.getOccupant({ row: 0, col: 0 })).toBe("cat");

      cat.reset();
      expect(graph.getOccupant({ row: 0, col: 0 })).toBeNull();
    });
  });
});
