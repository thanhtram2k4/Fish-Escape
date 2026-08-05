# Maze Connectivity Skill

## When to Use
When implementing or modifying maze graph, cells, or tile rotation.

## Rules

1. Each MazeCell has four edges: north, east, south, west.
2. An edge is either open (passable) or walled (blocked).
3. Two adjacent cells connect ONLY if BOTH share an open edge on their shared side:
   - Cell(r,c) south open AND Cell(r+1,c) north open = connected.
   - Cell(r,c) east open AND Cell(r,c+1) west open = connected.
4. Rotation shifts openings clockwise: N->E, E->S, S->W, W->N.
5. Rotation is rejected if the cell has an occupant (fish or cat).
6. After rotation completes, increment the graph version.
7. Graph version change signals pathfinder to recalculate.
8. All maze domain code is pure TypeScript — no Phaser imports.

## Verification
- Unit test every connectivity rule.
- Unit test rotation with and without occupants.
- Unit test graph version increment on rotation.
