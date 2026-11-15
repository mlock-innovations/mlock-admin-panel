'use client';

import 'leaflet/dist/leaflet.css';
import './stations-map.css';
import { useEffect, useRef, useState } from 'react';
import type { LayerGroup, Map as LeafletMap } from 'leaflet';
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  POINT_MAP_ZOOM,
  TILE_ATTRIBUTION,
  TILE_MAX_ZOOM,
  TILE_REFERRER_POLICY,
  TILE_URL_TEMPLATE,
} from '@/lib/map-config';
import { pinClassName } from '../lib/map-pin-style';
import type { MapPin, MapView } from '../lib/stations-map';

type LeafletLib = typeof import('leaflet');

interface StationsMapProps {
  pins: MapPin[];
  // Pass a memoised value (useMemo) so the map only moves when the view really changes.
  view: MapView;
  selectedId: string | null;
  onSelectPin: (stationId: string) => void;
  className?: string;
}

export function StationsMap({ pins, view, selectedId, onSelectPin, className }: StationsMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const layerRef = useRef<LayerGroup | null>(null);
  const libRef = useRef<LeafletLib | null>(null);
  const onSelectRef = useRef(onSelectPin);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onSelectRef.current = onSelectPin;
  }, [onSelectPin]);

  // Create the map once, in the browser only (Leaflet needs the page to exist).
  useEffect(() => {
    let cancelled = false;
    void import('leaflet').then((L) => {
      if (cancelled || !containerRef.current) return;
      const map = L.map(containerRef.current, { center: DEFAULT_MAP_CENTER, zoom: DEFAULT_MAP_ZOOM });
      L.tileLayer(TILE_URL_TEMPLATE, {
        attribution: TILE_ATTRIBUTION,
        maxZoom: TILE_MAX_ZOOM,
        referrerPolicy: TILE_REFERRER_POLICY,
      }).addTo(map);
      layerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      libRef.current = L;
      setReady(true);
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
      libRef.current = null;
    };
  }, []);

  // Leaflet measures its box once. If the box changes size later, tell it to measure again.
  useEffect(() => {
    const container = containerRef.current;
    const map = mapRef.current;
    if (!ready || !container || !map) return;
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(container);
    return () => observer.disconnect();
  }, [ready]);

  // Redraw the pins whenever the stations or the selection change.
  useEffect(() => {
    const L = libRef.current;
    const layer = layerRef.current;
    if (!ready || !L || !layer) return;
    layer.clearLayers();
    for (const pin of pins) {
      const selected = pin.id === selectedId;
      const marker = L.circleMarker([pin.latitude, pin.longitude], {
        radius: selected ? 11 : 8,
        className: pinClassName(pin.status, selected),
      });
      // Station names come from the database, so show them as plain text, never as HTML.
      const label = document.createElement('span');
      label.textContent = pin.name;
      marker.bindTooltip(label);
      marker.on('click', () => onSelectRef.current(pin.id));
      marker.addTo(layer);
    }
  }, [ready, pins, selectedId]);

  // Move the camera when the requested view changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    if (view.kind === 'default') map.setView(DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM);
    else if (view.kind === 'point') map.setView(view.center, POINT_MAP_ZOOM);
    else map.fitBounds([view.southWest, view.northEast], { padding: [40, 40], maxZoom: POINT_MAP_ZOOM });
  }, [ready, view]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Map of locker stations"
      className={className ?? 'h-80 w-full overflow-hidden rounded-2xl border border-border'}
    />
  );
}
