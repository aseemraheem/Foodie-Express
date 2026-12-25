'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Restaurant } from '@/lib/types';
import { formatCurrency, formatDistance } from '@/lib/format';
import { Crosshair, Plus, Minus } from 'lucide-react';

interface Props {
  restaurants: Restaurant[];
  userLat: number | null;
  userLng: number | null;
  radiusKm: number | null;
  selectedRestaurantId: string | null;
  onSelectRestaurant: (id: string) => void;
  onDetectLocation?: () => void;
  onMapCenterChange?: (lat: number, lng: number) => void;
}

const DEFAULT_CENTER: [number, number] = [30.3753, 69.3451]; // Center of Pakistan when no user location is set

export default function RestaurantMap({
  restaurants,
  userLat,
  userLng,
  radiusKm,
  selectedRestaurantId,
  onSelectRestaurant,
  onDetectLocation,
  onMapCenterChange,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Map<string, L.Marker>>(new Map());

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] =
      userLat != null && userLng != null ? [userLat, userLng] : DEFAULT_CENTER;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: userLat != null ? 13 : 5,
      zoomControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;
    userLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update customer pin & radius circle when location changes
  useEffect(() => {
    const map = mapRef.current;
    const layer = userLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (userLat != null && userLng != null) {
      const userIcon = L.divIcon({
        className: 'fe-user-marker',
        html: `<div class="fe-user-dot"></div><div class="fe-user-ring"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });
      L.marker([userLat, userLng], { icon: userIcon, zIndexOffset: 1000 })
        .bindPopup(`<div style="font-weight:800;font-size:13px;color:#111827">Your Delivery Location</div>`)
        .addTo(layer);

      if (radiusKm && radiusKm > 0) {
        L.circle([userLat, userLng], {
          radius: radiusKm * 1000,
          color: '#E21B70',
          weight: 1.5,
          dashArray: '6, 6',
          fillColor: '#E21B70',
          fillOpacity: 0.06,
        }).addTo(layer);
      }

      map.setView([userLat, userLng], radiusKm && radiusKm <= 5 ? 13 : 12, { animate: true });
    }
  }, [userLat, userLng, radiusKm]);

  // Render restaurant markers with restaurant name labels + popups
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    markerMapRef.current.clear();

    const bounds: [number, number][] = [];
    if (userLat != null && userLng != null) bounds.push([userLat, userLng]);

    for (const r of restaurants) {
      const branches = r.branches && r.branches.length > 0 ? r.branches : r.branch ? [r.branch] : [];
      for (const b of branches) {
        if (!Number.isFinite(Number(b.latitude)) || !Number.isFinite(Number(b.longitude))) continue;
        const pos: [number, number] = [Number(b.latitude), Number(b.longitude)];
        bounds.push(pos);

        const isSelected = selectedRestaurantId === r.id;
        const isOsm = r.source === 'osm_live';
        const outside = !isOsm && b.is_deliverable_here === false;
        const safeName = r.name.replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const safeBranch = (b.branch_name || b.city || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const ratingLabel = isOsm
          ? 'Live Map · OSM'
          : Number(r.review_count) > 0 && Number(r.rating) > 0
            ? `★ ${Number(r.rating).toFixed(1)} (${r.review_count})`
            : 'Partner Kitchen';
        const distLabel = b.distance_km != null ? formatDistance(b.distance_km) : '';
        const gmapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${pos[0]},${pos[1]}`)}`;
        const osmUrl = r.source_url || `https://www.openstreetmap.org/?mlat=${pos[0]}&mlon=${pos[1]}#map=17/${pos[0]}/${pos[1]}`;

        const icon = L.divIcon({
          className: 'fe-rest-marker-wrap',
          html: `<div class="fe-rest-pin ${isSelected ? 'active' : ''} ${outside ? 'outside' : ''}">
            <span class="fe-rest-dot" style="${isOsm ? 'background:#0284c7' : ''}"></span>
            <span class="fe-rest-label">${safeName}</span>
          </div>`,
          iconAnchor: [16, 16],
        });

        const popupHtml = isOsm
          ? `
          <div style="width:230px;font-family:system-ui,-apple-system,sans-serif">
            <img src="${r.image_url}" alt="${safeName}" style="width:100%;height:105px;object-fit:cover;border-radius:10px;margin-bottom:8px" />
            <div style="font-weight:800;font-size:14px;color:#111827;line-height:1.2">${safeName}</div>
            <div style="font-size:11px;color:#6B7280;margin-top:2px">${safeBranch}</div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:11px;font-weight:700">
              <span style="color:#0284c7">${ratingLabel}</span>
              ${distLabel ? `<span style="color:#E21B70">${distLabel}</span>` : ''}
            </div>
            <div style="font-size:11px;color:#475569;margin-top:4px">
              Menu not onboarded yet · Real OSM location
            </div>
            <div style="display:flex;gap:6px;margin-top:8px">
              <a href="${osmUrl}" target="_blank" rel="noreferrer" style="flex:1;text-align:center;background:#0284c7;color:#fff;padding:7px 8px;border-radius:8px;font-size:11px;font-weight:800;text-decoration:none">
                OpenStreetMap
              </a>
              <a href="${gmapsUrl}" target="_blank" rel="noreferrer" style="flex:1;text-align:center;background:#111827;color:#fff;padding:7px 8px;border-radius:8px;font-size:11px;font-weight:800;text-decoration:none">
                Directions
              </a>
            </div>
          </div>
        `
          : `
          <div style="width:220px;font-family:system-ui,-apple-system,sans-serif">
            <img src="${r.image_url}" alt="${safeName}" style="width:100%;height:110px;object-fit:cover;border-radius:10px;margin-bottom:8px" />
            <div style="font-weight:800;font-size:14px;color:#111827;line-height:1.2">${safeName}</div>
            <div style="font-size:11px;color:#6B7280;margin-top:2px">${safeBranch}</div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:11px;font-weight:700">
              <span style="color:#B45309">${ratingLabel}</span>
              ${distLabel ? `<span style="color:#E21B70">${distLabel}</span>` : ''}
            </div>
            <div style="font-size:11px;color:${outside ? '#DC2626' : '#059669'};font-weight:700;margin-top:4px">
              ${outside ? 'Outside delivery radius' : `Delivers here · ${formatCurrency(b.dynamic_delivery_fee ?? r.delivery_fee)}`}
            </div>
            <a href="/restaurants/${r.slug || r.id}?branch=${b.id}" style="display:block;text-align:center;background:#E21B70;color:#fff;padding:7px 10px;border-radius:8px;font-size:12px;font-weight:800;text-decoration:none;margin-top:8px">
              View Menu
            </a>
          </div>
        `;

        const marker = L.marker(pos, {
          icon,
          zIndexOffset: isSelected ? 900 : 100,
        })
          .bindPopup(popupHtml, { maxWidth: 250 })
          .on('click', () => {
            onSelectRestaurant(r.id);
          })
          .addTo(layer);

        if (!markerMapRef.current.has(r.id)) {
          markerMapRef.current.set(r.id, marker);
        }
      }
    }

    if (userLat == null && bounds.length > 0) {
      map.fitBounds(L.latLngBounds(bounds).pad(0.15), { maxZoom: 13 });
    }
  }, [restaurants, selectedRestaurantId, userLat, userLng, onSelectRestaurant]);

  // Focus & open popup when a card is clicked/selected externally
  useEffect(() => {
    if (!selectedRestaurantId || !mapRef.current) return;
    const marker = markerMapRef.current.get(selectedRestaurantId);
    if (marker) {
      const ll = marker.getLatLng();
      mapRef.current.panTo(ll, { animate: true });
      marker.openPopup();
    }
  }, [selectedRestaurantId]);

  const handleSearchCenter = () => {
    const map = mapRef.current;
    if (!map || !onMapCenterChange) return;
    const c = map.getCenter();
    onMapCenterChange(c.lat, c.lng);
  };

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 shadow-soft">
      <div ref={containerRef} className="h-full min-h-[380px] w-full z-0" />

      {/* Search This Area button */}
      {onMapCenterChange && (
        <button
          type="button"
          onClick={handleSearchCenter}
          className="absolute left-1/2 top-3 z-[400] -translate-x-1/2 rounded-full border border-gray-200 bg-white/95 px-4 py-1.5 text-xs font-extrabold text-ink-900 shadow-md backdrop-blur transition hover:border-brand-400 hover:text-brand-600"
        >
          Search This Area
        </button>
      )}

      {/* Custom Map Controls */}
      <div className="absolute bottom-4 right-3 z-[400] flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-ink-800 shadow hover:bg-gray-50"
          aria-label="Zoom in"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut()}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-ink-800 shadow hover:bg-gray-50"
          aria-label="Zoom out"
        >
          <Minus className="h-4 w-4" />
        </button>
        {onDetectLocation && (
          <button
            type="button"
            onClick={onDetectLocation}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white shadow-pink hover:bg-brand-600"
            title="Use current GPS location"
            aria-label="Use current GPS location"
          >
            <Crosshair className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
