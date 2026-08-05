/**
 * Gameplay configuration values.
 * All tuning constants in one place — no magic numbers scattered through code.
 */

/** Fish movement speed in pixels per second. */
export const FISH_SPEED = 180;

/** Cat movement speed in pixels per second (slightly slower than fish). */
export const CAT_SPEED = 150;

/** Cat activation delay in seconds. */
export const CAT_DELAY_SECONDS = 10;

/** Direction buffer window in milliseconds. */
export const DIRECTION_BUFFER_MS = 150;

/** Rotation animation duration in milliseconds. */
export const ROTATION_DURATION_MS = 180;

/** Cooldown after rotation completes in milliseconds. */
export const ROTATION_COOLDOWN_MS = 350;
