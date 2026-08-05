/**
 * Gameplay configuration values.
 * All tuning constants in one place — no magic numbers scattered through code.
 */

/** Fish movement speed in pixels per second. */
export const FISH_SPEED = 180;

/** Cat movement speed in pixels per second (slightly slower than fish). */
export const CAT_SPEED = 150;

/** Cat activation delay in milliseconds. */
export const CAT_DELAY_MS = 10000;

/** Cat replan fallback interval in milliseconds. */
export const CAT_REPLAN_FALLBACK_MS = 500;

/** Catch radius in pixels. */
export const CATCH_RADIUS_PIXELS = 18;

/** Cat blocked retry interval in milliseconds. */
export const CAT_BLOCKED_RETRY_MS = 400;

/** Direction buffer window in milliseconds. */
export const DIRECTION_BUFFER_MS = 150;

/** Rotation animation duration in milliseconds. */
export const ROTATION_DURATION_MS = 180;

/** Cooldown after rotation completes in milliseconds. */
export const ROTATION_COOLDOWN_MS = 350;
