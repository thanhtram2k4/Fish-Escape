import { describe, it, expect } from "vitest";
import { Direction } from "../../src/game/maze/domain/Direction";
import {
  openingsFromDirections,
  createCell,
  hasOpening,
} from "../../src/game/maze/domain/MazeCell";
import { MazeGraph } from "../../src/game/maze/domain/MazeGraph";
import {
  RotationCoordinator,
  TileRotationState,
  RotationRejection,
  type OccupancyQuery,
} from "../../src/game/maze/domain/RotationCoordinator";

const N = Direction.NORTH;
const E = Direction.EAST;
const S = Direction.SOUTH;
const W = Direction.WEST;

/** Create a minimal maze with one rotatable cell for testing. */
function createRotatableMaze() {
  const cells = [
    createCell(0, 0, openingsFromDirections(E), { isStart: true }),
    createCell(0, 1, openingsFromDirections(W, E), { rotatable: true }),
    createCell(0, 2, openingsFromDirections(W), { isExitAnchor: true }),
  ];
  return new MazeGraph({ rows: 1, cols: 3, cells });
}

/** Create a maze with multiple rotatable cells. */
function createMultiRotatableMaze() {
  //  S ─ R1 ─ R2 ─ E
  const cells = [
    createCell(0, 0, openingsFromDirections(E), { isStart: true }),
    createCell(0, 1, openingsFromDirections(W, E), { rotatable: true }),
    createCell(0, 2, openingsFromDirections(W, E), { rotatable: true }),
    createCell(0, 3, openingsFromDirections(W), { isExitAnchor: true }),
  ];
  return new MazeGraph({ rows: 1, cols: 4, cells });
}

function noOccupancy(): OccupancyQuery {
  return {
    isCellOccupiedOrTargeted: () => false,
    isEdgeTraversalConflict: () => false,
  };
}

function occupiedAt(row: number, col: number): OccupancyQuery {
  return {
    isCellOccupiedOrTargeted: (r, c) => r === row && c === col,
    isEdgeTraversalConflict: () => false,
  };
}

function edgeConflictAt(row: number, col: number): OccupancyQuery {
  return {
    isCellOccupiedOrTargeted: () => false,
    isEdgeTraversalConflict: (r, c) => r === row && c === col,
  };
}

describe("RotationCoordinator", () => {
  describe("rotation request validation", () => {
    it("accepts rotation on idle rotatable tile", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph);
      coordinator.setOccupancyQuery(noOccupancy());

      const result = coordinator.requestRotation({ row: 0, col: 1 });
      expect(result.accepted).toBe(true);
    });

    it("rejects rotation on static (non-rotatable) tile", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph);

      const result = coordinator.requestRotation({ row: 0, col: 0 });
      expect(result.accepted).toBe(false);
      if (!result.accepted) {
        expect(result.reason).toBe(RotationRejection.NotRotatable);
      }
    });

    it("rejects rotation on occupied tile", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph);
      coordinator.setOccupancyQuery(occupiedAt(0, 1));

      const result = coordinator.requestRotation({ row: 0, col: 1 });
      expect(result.accepted).toBe(false);
      if (!result.accepted) {
        expect(result.reason).toBe(RotationRejection.Occupied);
      }
    });

    it("rejects rotation during edge traversal conflict", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph);
      coordinator.setOccupancyQuery(edgeConflictAt(0, 1));

      const result = coordinator.requestRotation({ row: 0, col: 1 });
      expect(result.accepted).toBe(false);
      if (!result.accepted) {
        expect(result.reason).toBe(RotationRejection.InTransit);
      }
    });

    it("rejects rotation on already-rotating tile", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph);
      coordinator.setOccupancyQuery(noOccupancy());

      coordinator.requestRotation({ row: 0, col: 1 });

      const result2 = coordinator.requestRotation({ row: 0, col: 1 });
      expect(result2.accepted).toBe(false);
      if (!result2.accepted) {
        expect(result2.reason).toBe(RotationRejection.Rotating);
      }
    });

    it("rejects rotation during cooldown", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph, {
        rotationDurationMs: 10,
        cooldownDurationMs: 100,
      });
      coordinator.setOccupancyQuery(noOccupancy());

      coordinator.requestRotation({ row: 0, col: 1 });
      coordinator.update(10); // complete animation

      const result = coordinator.requestRotation({ row: 0, col: 1 });
      expect(result.accepted).toBe(false);
      if (!result.accepted) {
        expect(result.reason).toBe(RotationRejection.Cooldown);
      }
    });

    it("rejects rotation when game is not playing", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph);
      coordinator.setGamePlayingCheck(() => false);

      const result = coordinator.requestRotation({ row: 0, col: 1 });
      expect(result.accepted).toBe(false);
      if (!result.accepted) {
        expect(result.reason).toBe(RotationRejection.GameNotPlaying);
      }
    });

    it("rejects rotation at invalid position", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph);

      const result = coordinator.requestRotation({ row: 5, col: 5 });
      expect(result.accepted).toBe(false);
      if (!result.accepted) {
        expect(result.reason).toBe(RotationRejection.InvalidPosition);
      }
    });
  });

  describe("rotation lifecycle", () => {
    it("rejected request does not change openings", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph);
      coordinator.setOccupancyQuery(occupiedAt(0, 1));

      const cellBefore = graph.getCell({ row: 0, col: 1 });
      coordinator.requestRotation({ row: 0, col: 1 });
      const cellAfter = graph.getCell({ row: 0, col: 1 });

      expect(cellAfter!.openings).toBe(cellBefore!.openings);
    });

    it("rejected request does not increment graph version", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph);
      coordinator.setOccupancyQuery(occupiedAt(0, 1));

      const vBefore = graph.version;
      coordinator.requestRotation({ row: 0, col: 1 });
      expect(graph.version).toBe(vBefore);
    });

    it("animation start does not commit openings", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph, {
        rotationDurationMs: 100,
        cooldownDurationMs: 50,
      });
      coordinator.setOccupancyQuery(noOccupancy());

      const originalOpenings = graph.getCell({ row: 0, col: 1 })!.openings;
      coordinator.requestRotation({ row: 0, col: 1 });

      // Advance partially through animation
      coordinator.update(50);

      const midOpenings = graph.getCell({ row: 0, col: 1 })!.openings;
      expect(midOpenings).toBe(originalOpenings);
    });

    it("completion commits openings exactly once", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph, {
        rotationDurationMs: 100,
        cooldownDurationMs: 50,
      });
      coordinator.setOccupancyQuery(noOccupancy());

      const originalOpenings = graph.getCell({ row: 0, col: 1 })!.openings;
      coordinator.requestRotation({ row: 0, col: 1 });

      const completed = coordinator.update(100);
      expect(completed).toHaveLength(1);

      const newOpenings = graph.getCell({ row: 0, col: 1 })!.openings;
      expect(newOpenings).not.toBe(originalOpenings);

      // W,E rotated CW -> N,S
      expect(hasOpening(newOpenings, N)).toBe(true);
      expect(hasOpening(newOpenings, S)).toBe(true);
      expect(hasOpening(newOpenings, E)).toBe(false);
      expect(hasOpening(newOpenings, W)).toBe(false);
    });

    it("completion increments graph version exactly once", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph, {
        rotationDurationMs: 10,
        cooldownDurationMs: 5,
      });
      coordinator.setOccupancyQuery(noOccupancy());

      const v0 = graph.version;
      coordinator.requestRotation({ row: 0, col: 1 });
      coordinator.update(10);

      expect(graph.version).toBe(v0 + 1);
    });

    it("four completed rotations increment version four times", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph, {
        rotationDurationMs: 10,
        cooldownDurationMs: 5,
      });
      coordinator.setOccupancyQuery(noOccupancy());

      const v0 = graph.version;
      for (let i = 0; i < 4; i++) {
        coordinator.requestRotation({ row: 0, col: 1 });
        coordinator.update(10); // complete rotation
        coordinator.update(5); // complete cooldown
      }

      expect(graph.version).toBe(v0 + 4);
    });

    it("cooldown ends after configured duration", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph, {
        rotationDurationMs: 10,
        cooldownDurationMs: 50,
      });
      coordinator.setOccupancyQuery(noOccupancy());

      coordinator.requestRotation({ row: 0, col: 1 });
      coordinator.update(10); // complete rotation

      const state1 = coordinator.getCellState(0, 1);
      expect(state1?.state).toBe(TileRotationState.Cooldown);

      coordinator.update(50); // complete cooldown

      const state2 = coordinator.getCellState(0, 1);
      expect(state2?.state).toBe(TileRotationState.Idle);
    });

    it("four rotations restore original openings", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph, {
        rotationDurationMs: 10,
        cooldownDurationMs: 5,
      });
      coordinator.setOccupancyQuery(noOccupancy());

      const originalOpenings = graph.getCell({ row: 0, col: 1 })!.openings;

      for (let i = 0; i < 4; i++) {
        coordinator.requestRotation({ row: 0, col: 1 });
        coordinator.update(10);
        coordinator.update(5);
      }

      const finalOpenings = graph.getCell({ row: 0, col: 1 })!.openings;
      expect(finalOpenings).toBe(originalOpenings);
    });

    it("restart restores initial orientation and state", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph, {
        rotationDurationMs: 10,
        cooldownDurationMs: 5,
      });
      coordinator.setOccupancyQuery(noOccupancy());

      const originalOpenings = graph.getCell({ row: 0, col: 1 })!.openings;

      // Rotate twice
      coordinator.requestRotation({ row: 0, col: 1 });
      coordinator.update(10);
      coordinator.update(5);
      coordinator.requestRotation({ row: 0, col: 1 });
      coordinator.update(10);

      // Reset
      coordinator.reset();

      const cell = graph.getCell({ row: 0, col: 1 });
      expect(cell!.openings).toBe(originalOpenings);
      const state = coordinator.getCellState(0, 1);
      expect(state?.state).toBe(TileRotationState.Idle);
    });
  });

  describe("isCellBlocking", () => {
    it("returns true during rotation", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph, {
        rotationDurationMs: 100,
        cooldownDurationMs: 50,
      });
      coordinator.setOccupancyQuery(noOccupancy());

      coordinator.requestRotation({ row: 0, col: 1 });
      expect(coordinator.isCellBlocking(0, 1)).toBe(true);
    });

    it("returns false when idle", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph);
      expect(coordinator.isCellBlocking(0, 1)).toBe(false);
    });

    it("returns false for non-rotatable cells", () => {
      const graph = createRotatableMaze();
      const coordinator = new RotationCoordinator(graph);
      expect(coordinator.isCellBlocking(0, 0)).toBe(false);
    });
  });

  describe("unrelated tile rotation", () => {
    it("allows rotating a different tile while one is rotating", () => {
      const graph = createMultiRotatableMaze();
      const coordinator = new RotationCoordinator(graph, {
        rotationDurationMs: 100,
        cooldownDurationMs: 50,
      });
      coordinator.setOccupancyQuery(noOccupancy());

      const r1 = coordinator.requestRotation({ row: 0, col: 1 });
      expect(r1.accepted).toBe(true);

      const r2 = coordinator.requestRotation({ row: 0, col: 2 });
      expect(r2.accepted).toBe(true);
    });
  });
});
