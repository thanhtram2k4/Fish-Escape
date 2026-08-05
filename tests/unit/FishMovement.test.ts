import { describe, it, expect } from "vitest";
import { Direction } from "../../src/game/maze/domain/Direction";
import { openingsFromDirections, createCell } from "../../src/game/maze/domain/MazeCell";
import { MazeGraph } from "../../src/game/maze/domain/MazeGraph";
import { decideFishMove } from "../../src/game/entities/fish/FishController";
import {
  RotationCoordinator,
  RotationRejection,
} from "../../src/game/maze/domain/RotationCoordinator";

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

describe("Fish-rotation safety", () => {
  function createRotatableLinear() {
    // S ─ R ─ E (R is rotatable, straight E-W)
    const cells = [
      createCell(0, 0, openingsFromDirections(Direction.EAST), { isStart: true }),
      createCell(0, 1, openingsFromDirections(Direction.WEST, Direction.EAST), {
        rotatable: true,
      }),
      createCell(0, 2, openingsFromDirections(Direction.WEST), { isExitAnchor: true }),
    ];
    return new MazeGraph({ rows: 1, cols: 3, cells });
  }

  it("occupied cell cannot rotate (fish on it)", () => {
    const graph = createRotatableLinear();
    const coordinator = new RotationCoordinator(graph, {
      rotationDurationMs: 10,
      cooldownDurationMs: 5,
    });

    // Simulate fish occupying the rotatable cell
    coordinator.setOccupancyQuery({
      isCellOccupiedOrTargeted: (r, c) => r === 0 && c === 1,
      isEdgeTraversalConflict: () => false,
    });

    const result = coordinator.requestRotation({ row: 0, col: 1 });
    expect(result.accepted).toBe(false);
    if (!result.accepted) {
      expect(result.reason).toBe(RotationRejection.Occupied);
    }
  });

  it("target cell cannot rotate during fish movement toward it", () => {
    const graph = createRotatableLinear();
    const coordinator = new RotationCoordinator(graph, {
      rotationDurationMs: 10,
      cooldownDurationMs: 5,
    });

    // Fish is at (0,0) moving toward (0,1)
    coordinator.setOccupancyQuery({
      isCellOccupiedOrTargeted: (r, c) => r === 0 && c === 1,
      isEdgeTraversalConflict: () => false,
    });

    const result = coordinator.requestRotation({ row: 0, col: 1 });
    expect(result.accepted).toBe(false);
    if (!result.accepted) {
      expect(result.reason).toBe(RotationRejection.Occupied);
    }
  });

  it("edge traversal conflict rejects rotation", () => {
    const graph = createRotatableLinear();
    const coordinator = new RotationCoordinator(graph, {
      rotationDurationMs: 10,
      cooldownDurationMs: 5,
    });

    coordinator.setOccupancyQuery({
      isCellOccupiedOrTargeted: () => false,
      isEdgeTraversalConflict: (r, c) => r === 0 && c === 1,
    });

    const result = coordinator.requestRotation({ row: 0, col: 1 });
    expect(result.accepted).toBe(false);
    if (!result.accepted) {
      expect(result.reason).toBe(RotationRejection.InTransit);
    }
  });

  it("unrelated tile may rotate while fish is elsewhere", () => {
    const cells = [
      createCell(0, 0, openingsFromDirections(Direction.EAST), { isStart: true }),
      createCell(0, 1, openingsFromDirections(Direction.WEST, Direction.EAST), {
        rotatable: true,
      }),
      createCell(0, 2, openingsFromDirections(Direction.WEST, Direction.EAST), {
        rotatable: true,
      }),
      createCell(0, 3, openingsFromDirections(Direction.WEST), { isExitAnchor: true }),
    ];
    const graph = new MazeGraph({ rows: 1, cols: 4, cells });
    const coordinator = new RotationCoordinator(graph, {
      rotationDurationMs: 10,
      cooldownDurationMs: 5,
    });

    // Fish occupies (0,1) — can still rotate (0,2)
    coordinator.setOccupancyQuery({
      isCellOccupiedOrTargeted: (r, c) => r === 0 && c === 1,
      isEdgeTraversalConflict: () => false,
    });

    const result = coordinator.requestRotation({ row: 0, col: 2 });
    expect(result.accepted).toBe(true);
  });

  it("rotation that closes route blocks fish movement", () => {
    const graph = createRotatableLinear();
    const coordinator = new RotationCoordinator(graph, {
      rotationDurationMs: 10,
      cooldownDurationMs: 5,
    });
    coordinator.setOccupancyQuery({
      isCellOccupiedOrTargeted: () => false,
      isEdgeTraversalConflict: () => false,
    });

    // Before rotation: fish can move from start to rotatable
    expect(decideFishMove(graph, { row: 0, col: 0 }, Direction.EAST).canMove).toBe(true);

    // Rotate: E-W -> N-S
    coordinator.requestRotation({ row: 0, col: 1 });
    coordinator.update(10); // complete

    // After rotation: fish cannot move from start to rotatable
    expect(decideFishMove(graph, { row: 0, col: 0 }, Direction.EAST).canMove).toBe(false);
  });
});
