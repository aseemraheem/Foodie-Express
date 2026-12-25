'use client';

import React, { useEffect, useState } from 'react';
import { X, Crosshair, MapPin, Search, Loader2, Navigation } from 'lucide-react';
import { useLocation } from '@/context/LocationContext';
import { apiRequest } from '@/lib/api';

interface SearchResult {
  label: string;
  city: string;
  neighborhood: string;
  lat: number;
  lng: number;
  source: string;
}

export function LocationPickerModal() {
  const {
    location,
    cities,
    pickerOpen,
    detecting,
    geoError,
    setPickerOpen,
    setManualLocation,
    detectLocation,
    clearLocation,
  } = useLocation();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedCity, setSelectedCity] = useState('');

  useEffect(() => {
    if (pickerOpen && location.city) {
      setSelectedCity(location.city);
    }
  }, [pickerOpen, location.city]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await apiRequest<{ results: SearchResult[] }>(
          `/locations/search?q=${encodeURIComponent(query.trim())}`,
          { auth: false }
        );
        setResults(res.results || []);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  if (!pickerOpen) return null;

  const activeCityObj = cities.find((c) => c.name.toLowerCase() === selectedCity.toLowerCase()) || cities[0];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl animate-pop-in">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink-900">
              <MapPin className="h-5 w-5 text-brand-500" /> Choose Delivery Location
            </h2>
            <p className="text-xs text-ink-500">
              We never assume your location without permission. Detect via GPS or pick manually.
            </p>
          </div>
          <button
            onClick={() => setPickerOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-ink-600 hover:bg-gray-200"
            aria-label="Close location picker"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* GPS Button */}
          <button
            type="button"
            onClick={detectLocation}
            disabled={detecting}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-brand-500 bg-brand-50 px-4 py-3.5 text-sm font-extrabold text-brand-600 transition hover:bg-brand-500 hover:text-white"
          >
            {detecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}
            {detecting ? 'Detecting your GPS location...' : 'Use My Current Location (GPS)'}
          </button>

          {geoError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800">
              {geoError}
            </div>
          )}

          {/* Address Search (Nominatim + local presets) */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-ink-500">
              Search ANY City, Town, Area or Street in Pakistan
            </label>
            <div className="relative mt-1.5">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type any city or area (e.g., Sukkur, Multan, Quetta, Gilgit, Peshawar, Hyderabad...)"
                className="input-field !pl-10"
              />
              {searching && (
                <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-brand-500" />
              )}
            </div>
            {results.length > 0 && (
              <div className="mt-2 divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white shadow-sm">
                {results.map((r, i) => (
                  <button
                    key={`${r.label}-${i}`}
                    type="button"
                    onClick={() =>
                      setManualLocation({
                        city: r.city,
                        neighborhood: r.neighborhood || r.city,
                        lat: r.lat,
                        lng: r.lng,
                        label: r.neighborhood ? `${r.neighborhood}, ${r.city}` : r.label.split(',').slice(0, 2).join(','),
                      })
                    }
                    className="flex w-full items-start gap-2.5 px-4 py-3 text-left transition hover:bg-brand-50"
                  >
                    <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink-900">
                        {r.neighborhood || r.city}
                      </p>
                      <p className="truncate text-xs text-ink-500">{r.label}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* City Selector */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-ink-500">
              Select City
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {cities.map((c) => {
                const active = selectedCity.toLowerCase() === c.name.toLowerCase();
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedCity(c.name)}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'bg-ink-900 text-white shadow'
                        : 'border border-gray-200 bg-white text-ink-700 hover:border-brand-300'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Neighborhoods */}
          {activeCityObj && (
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-ink-500">
                  Popular Areas in {activeCityObj.name}
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setManualLocation({
                      city: activeCityObj.name,
                      neighborhood: '',
                      lat: activeCityObj.lat,
                      lng: activeCityObj.lng,
                      label: `${activeCityObj.name} (Citywide)`,
                    })
                  }
                  className="text-xs font-bold text-brand-500 hover:underline"
                >
                  All {activeCityObj.name}
                </button>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {activeCityObj.neighborhoods.map((h) => (
                  <button
                    key={h.name}
                    type="button"
                    onClick={() =>
                      setManualLocation({
                        city: activeCityObj.name,
                        neighborhood: h.name,
                        lat: h.lat,
                        lng: h.lng,
                      })
                    }
                    className="flex items-center gap-2 rounded-xl border border-gray-200 px-3.5 py-2.5 text-left text-xs font-bold text-ink-800 transition hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700"
                  >
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-500" />
                    <span className="truncate">{h.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {location.source !== 'none' && (
            <button
              type="button"
              onClick={() => {
                clearLocation();
                setPickerOpen(false);
              }}
              className="w-full rounded-xl py-2 text-xs font-bold text-ink-500 hover:bg-gray-100 hover:text-ink-900"
            >
              Clear Location Filter (Browse All Cities)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
