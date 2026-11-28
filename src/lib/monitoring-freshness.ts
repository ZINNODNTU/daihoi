/** Shared heartbeat/snapshot policy. SQL migration V90 uses the same online/active windows. */
export const MONITORING_HEARTBEAT_MIN_MS=25_000;
export const MONITORING_HEARTBEAT_BASE_MS=32_000;
export const MONITORING_HEARTBEAT_JITTER_MS=8_000;
export const MONITORING_ONLINE_WINDOW_MS=75_000;
export const MONITORING_ACTIVE_WINDOW_MS=60_000;
export const MONITORING_DASHBOARD_REFRESH_MS=10_000;
