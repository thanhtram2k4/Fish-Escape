/**
 * A* pathfinder — pure TypeScript, no Phaser dependency.
 * Operates on MazeGraph using reciprocal openings.
 * Deterministic: fixed neighbor order (N, E, S, W) and tie-breaking by position.
 */

import { type CellPosition, type MazeGraph } from "../../maze/domain";

export enum PathStatus {
  Found = "Found",
  NoPath = "NoPath",
  InvalidStart = "InvalidStart",
  InvalidTarget = "InvalidTarget",
  StartEqualsTarget = "StartEqualsTarget",
}

export interface PathResult {
  /** Ordered path from start to target (inclusive of both). Empty if no path. */
  readonly path: readonly CellPosition[];
  readonly status: PathStatus;
}

export interface IPathfinder {
  findPath(start: CellPosition, target: CellPosition): PathResult;
}

interface AStarNode {
  pos: CellPosition;
  g: number;
  h: number;
  f: number;
  parent: AStarNode | null;
}

function posKey(pos: CellPosition): string {
  return `${pos.row},${pos.col}`;
}

function manhattan(a: CellPosition, b: CellPosition): number {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
}

export class AStarPathfinder implements IPathfinder {
  private readonly graph: MazeGraph;

  constructor(graph: MazeGraph) {
    this.graph = graph;
  }

  findPath(start: CellPosition, target: CellPosition): PathResult {
    // Validate start
    if (!this.graph.validatePosition(start)) {
      return { path: [], status: PathStatus.InvalidStart };
    }

    // Validate target
    if (!this.graph.validatePosition(target)) {
      return { path: [], status: PathStatus.InvalidTarget };
    }

    // Start equals target
    if (start.row === target.row && start.col === target.col) {
      return { path: [{ ...start }], status: PathStatus.StartEqualsTarget };
    }

    // A* search
    const openSet: AStarNode[] = [];
    const closedSet = new Set<string>();
    const gScores = new Map<string, number>();

    const startNode: AStarNode = {
      pos: { ...start },
      g: 0,
      h: manhattan(start, target),
      f: manhattan(start, target),
      parent: null,
    };

    openSet.push(startNode);
    gScores.set(posKey(start), 0);

    while (openSet.length > 0) {
      // Find node with lowest f, breaking ties by lower h, then by position (row, col)
      let bestIdx = 0;
      for (let i = 1; i < openSet.length; i++) {
        const a = openSet[bestIdx];
        const b = openSet[i];
        if (
          b.f < a.f ||
          (b.f === a.f && b.h < a.h) ||
          (b.f === a.f && b.h === a.h && b.pos.row < a.pos.row) ||
          (b.f === a.f && b.h === a.h && b.pos.row === a.pos.row && b.pos.col < a.pos.col)
        ) {
          bestIdx = i;
        }
      }

      const current = openSet[bestIdx];
      openSet.splice(bestIdx, 1);

      const currentKey = posKey(current.pos);

      // Reached target
      if (current.pos.row === target.row && current.pos.col === target.col) {
        return { path: this.reconstructPath(current), status: PathStatus.Found };
      }

      closedSet.add(currentKey);

      // Expand neighbors (deterministic order from getConnectedNeighbors)
      const neighbors = this.graph.getConnectedNeighbors(current.pos);

      for (const neighborPos of neighbors) {
        const neighborKey = posKey(neighborPos);
        if (closedSet.has(neighborKey)) continue;

        const tentativeG = current.g + 1;
        const existingG = gScores.get(neighborKey);

        if (existingG !== undefined && tentativeG >= existingG) continue;

        gScores.set(neighborKey, tentativeG);
        const h = manhattan(neighborPos, target);

        const neighborNode: AStarNode = {
          pos: { ...neighborPos },
          g: tentativeG,
          h,
          f: tentativeG + h,
          parent: current,
        };

        // Remove old entry in openSet if exists
        const existingIdx = openSet.findIndex(
          (n) => n.pos.row === neighborPos.row && n.pos.col === neighborPos.col,
        );
        if (existingIdx !== -1) {
          openSet.splice(existingIdx, 1);
        }

        openSet.push(neighborNode);
      }
    }

    return { path: [], status: PathStatus.NoPath };
  }

  private reconstructPath(node: AStarNode): CellPosition[] {
    const path: CellPosition[] = [];
    let current: AStarNode | null = node;
    while (current !== null) {
      path.unshift({ ...current.pos });
      current = current.parent;
    }
    return path;
  }
}
