import { describe, it, expect } from "vitest";
import { MazeGraph } from "../../src/game/maze/domain/MazeGraph";
import {
  RotationCoordinator,
  type OccupancyQuery,
} from "../../src/game/maze/domain/RotationCoordinator";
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

interface MockActor {
  currentCell: { row: number; col: number };
  targetCell: { row: number; col: number } | null;
  isInTransit: boolean;
}

function makeCombinedOccupancyQuery(fish: MockActor, cat: MockActor | null): OccupancyQuery {
  return {
    isCellOccupiedOrTargeted(row: number, col: number): boolean {
      if (fish.currentCell.row === row && fish.currentCell.col === col) return true;
      if (fish.targetCell?.row === row && fish.targetCell?.col === col) return true;
      if (cat) {
        if (cat.currentCell.row === row && cat.currentCell.col === col) return true;
        if (cat.targetCell?.row === row && cat.targetCell?.col === col) return true;
      }
      return false;
    },
    isEdgeTraversalConflict(row: number, col: number): boolean {
      if (fish.isInTransit) {
        if (fish.currentCell.row === row && fish.currentCell.col === col) return true;
        if (fish.targetCell?.row === row && fish.targetCell?.col === col) return true;
      }
      if (cat?.isInTransit) {
        if (cat.currentCell.row === row && cat.currentCell.col === col) return true;
        if (cat.targetCell?.row === row && cat.targetCell?.col === col) return true;
      }
      return false;
    },
  };
}

function makeTestGraph(): MazeGraph {
  return new MazeGraph({
    rows: 2,
    cols: 4,
    cells: [
      c(0, 0, [E, S], { start: true }),
      c(0, 1, [W, E], { rotatable: true }),
      c(0, 2, [W, E], { rotatable: true }),
      c(0, 3, [W, S]),
      c(1, 0, [N, E]),
      c(1, 1, [W, E], { rotatable: true }),
      c(1, 2, [W, E]),
      c(1, 3, [W, N]),
    ],
  });
}

describe("Cat and Fish Combined Occupancy", () => {
  it("cat current tile blocks rotation", () => {
    const graph = makeTestGraph();
    const coordinator = new RotationCoordinator(graph, {
      rotationDurationMs: 100,
      cooldownDurationMs: 100,
    });

    const query = makeCombinedOccupancyQuery(
      { currentCell: { row: 1, col: 3 }, targetCell: null, isInTransit: false },
      { currentCell: { row: 0, col: 1 }, targetCell: null, isInTransit: false },
    );
    coordinator.setOccupancyQuery(query);
    coordinator.setGamePlayingCheck(() => true);

    const result = coordinator.requestRotation({ row: 0, col: 1 });
    expect(result.accepted).toBe(false);
    if (!result.accepted) {
      expect(result.reason).toBe("Occupied");
    }
  });

  it("cat target tile blocks rotation", () => {
    const graph = makeTestGraph();
    const coordinator = new RotationCoordinator(graph, {
      rotationDurationMs: 100,
      cooldownDurationMs: 100,
    });

    const query = makeCombinedOccupancyQuery(
      { currentCell: { row: 1, col: 3 }, targetCell: null, isInTransit: false },
      { currentCell: { row: 0, col: 0 }, targetCell: { row: 0, col: 1 }, isInTransit: true },
    );
    coordinator.setOccupancyQuery(query);
    coordinator.setGamePlayingCheck(() => true);

    const result = coordinator.requestRotation({ row: 0, col: 1 });
    expect(result.accepted).toBe(false);
  });

  it("cat traversed edge blocks rotation", () => {
    const graph = makeTestGraph();
    const coordinator = new RotationCoordinator(graph, {
      rotationDurationMs: 100,
      cooldownDurationMs: 100,
    });

    const query = makeCombinedOccupancyQuery(
      { currentCell: { row: 1, col: 3 }, targetCell: null, isInTransit: false },
      { currentCell: { row: 0, col: 1 }, targetCell: { row: 0, col: 2 }, isInTransit: true },
    );
    coordinator.setOccupancyQuery(query);
    coordinator.setGamePlayingCheck(() => true);

    // Should block rotation of (0,1) — source of traversal
    const result1 = coordinator.requestRotation({ row: 0, col: 1 });
    expect(result1.accepted).toBe(false);

    // Should also block rotation of (0,2) — target of traversal
    const result2 = coordinator.requestRotation({ row: 0, col: 2 });
    expect(result2.accepted).toBe(false);
  });

  it("unrelated tile may rotate", () => {
    const graph = makeTestGraph();
    const coordinator = new RotationCoordinator(graph, {
      rotationDurationMs: 100,
      cooldownDurationMs: 100,
    });

    const query = makeCombinedOccupancyQuery(
      { currentCell: { row: 0, col: 0 }, targetCell: null, isInTransit: false },
      { currentCell: { row: 1, col: 3 }, targetCell: null, isInTransit: false },
    );
    coordinator.setOccupancyQuery(query);
    coordinator.setGamePlayingCheck(() => true);

    // (1,1) is rotatable and no actor is there
    const result = coordinator.requestRotation({ row: 1, col: 1 });
    expect(result.accepted).toBe(true);
  });

  it("fish and cat occupancy combine correctly", () => {
    const graph = makeTestGraph();
    const coordinator = new RotationCoordinator(graph, {
      rotationDurationMs: 100,
      cooldownDurationMs: 100,
    });

    const query = makeCombinedOccupancyQuery(
      { currentCell: { row: 0, col: 1 }, targetCell: null, isInTransit: false },
      { currentCell: { row: 0, col: 2 }, targetCell: null, isInTransit: false },
    );
    coordinator.setOccupancyQuery(query);
    coordinator.setGamePlayingCheck(() => true);

    // Both occupied tiles block rotation
    expect(coordinator.requestRotation({ row: 0, col: 1 }).accepted).toBe(false);
    expect(coordinator.requestRotation({ row: 0, col: 2 }).accepted).toBe(false);

    // Unoccupied tile is fine
    expect(coordinator.requestRotation({ row: 1, col: 1 }).accepted).toBe(true);
  });

  it("actor removal clears occupancy", () => {
    const graph = makeTestGraph();
    const coordinator = new RotationCoordinator(graph, {
      rotationDurationMs: 100,
      cooldownDurationMs: 100,
    });

    // Cat is on (0,1)
    const cat: MockActor = {
      currentCell: { row: 0, col: 1 },
      targetCell: null,
      isInTransit: false,
    };
    const query = makeCombinedOccupancyQuery(
      { currentCell: { row: 1, col: 3 }, targetCell: null, isInTransit: false },
      cat,
    );
    coordinator.setOccupancyQuery(query);
    coordinator.setGamePlayingCheck(() => true);

    expect(coordinator.requestRotation({ row: 0, col: 1 }).accepted).toBe(false);

    // Simulate cat removal: update query with null cat
    const queryNoCat = makeCombinedOccupancyQuery(
      { currentCell: { row: 1, col: 3 }, targetCell: null, isInTransit: false },
      null,
    );
    coordinator.setOccupancyQuery(queryNoCat);

    // Need to wait for cooldown from previous rejection... actually the rejection
    // didn't start a rotation, so we can try again immediately
    expect(coordinator.requestRotation({ row: 0, col: 1 }).accepted).toBe(true);
  });
});
