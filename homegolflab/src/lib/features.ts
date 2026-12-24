/**
 * Versión 1 solo con swing (decisión de Ryan, 24 dic 2026): Home Lab y Ball Tracking quedan para después.
 * El código se conserva; poner `SWING_ONLY` en false los vuelve a mostrar (antes, devolver a los términos su
 * sección «Home Lab», que está en el historial de git).
 */
export const SWING_ONLY: boolean = true;

/** Medallas que solo se pueden ganar con Home Lab o Ball Tracking. */
export const HIDDEN_FEATURE_BADGES: readonly string[] = ['first_homelab', 'homelab_10', 'first_tracking', 'shots_100', 'online_5', 'consistency_80'];
