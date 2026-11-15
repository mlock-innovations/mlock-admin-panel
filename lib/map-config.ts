// The single place that names the map tile provider.
// If you change TILE_URL_TEMPLATE to another host, also change the img-src host in next.config.ts
// (tests/security/map-csp.test.ts fails until the two agree).
export const TILE_URL_TEMPLATE = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const TILE_ATTRIBUTION = '© OpenStreetMap contributors';
export const TILE_MAX_ZOOM = 19;

// Indore, the same default centre the mobile app uses.
export const DEFAULT_MAP_CENTER: [number, number] = [22.7196, 75.8577];
export const DEFAULT_MAP_ZOOM = 11;
// How close to zoom when a city or a single station is selected.
export const POINT_MAP_ZOOM = 15;

// Some tile servers refuse requests with no referrer. The panel sends no referrer anywhere else
// (Referrer-Policy: no-referrer), so tile requests alone send just the panel's origin.
export const TILE_REFERRER_POLICY = 'origin';
