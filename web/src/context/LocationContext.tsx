'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import type { CityPreset } from '@/lib/types';

export interface UserLocation {
  city: string;
  neighborhood: string;
  lat: number | null;
  lng: number | null;
  displayLabel: string;
  source: 'gps' | 'manual' | 'none';
}

interface LocationContextValue {
  location: UserLocation;
  radiusKm: number | null; // 3, 5, 10, 20 or null (all)
  cities: CityPreset[];
  pickerOpen: boolean;
  detecting: boolean;
  permissionState: 'idle' | 'granted' | 'denied' | 'error';
  geoError: string;
  setPickerOpen: (open: boolean) => void;
  setRadiusKm: (r: number | null) => void;
  setManualLocation: (loc: { city: string; neighborhood: string; lat: number | null; lng: number | null; label?: string }) => void;
  detectLocation: () => Promise<boolean>;
  clearLocation: () => void;
}

const STORAGE_KEY = 'fe_user_location_v2';

const DEFAULT_EMPTY_LOCATION: UserLocation = {
  city: '',
  neighborhood: '',
  lat: null,
  lng: null,
  displayLabel: 'Select delivery location',
  source: 'none',
};

const LocationContext = createContext<LocationContextValue | null>(null);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useState<UserLocation>(DEFAULT_EMPTY_LOCATION);
  const [radiusKm, setRadiusKm] = useState<number | null>(5);
  const [cities, setCities] = useState<CityPreset[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [permissionState, setPermissionState] = useState<'idle' | 'granted' | 'denied' | 'error'>('idle');
  const [geoError, setGeoError] = useState('');

  // Load city presets & persisted manual/granted location (never assumes exact location without user action!)
  useEffect(() => {
    apiRequest<{ cities: CityPreset[] }>('/locations/cities', { auth: false })
      .then((d) => setCities(d.cities || []))
      .catch(() => {});

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as UserLocation;
        if (parsed && parsed.city) {
          setLocation(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persist = (loc: UserLocation) => {
    setLocation(loc);
    try {
      if (loc.source === 'none') localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, JSON.stringify(loc));
    } catch {
      // ignore
    }
  };

  const setManualLocation = useCallback(
    ({
      city,
      neighborhood,
      lat,
      lng,
      label,
    }: {
      city: string;
      neighborhood: string;
      lat: number | null;
      lng: number | null;
      label?: string;
    }) => {
      const displayLabel = label || (neighborhood ? `${neighborhood}, ${city}` : city);
      persist({ city, neighborhood, lat, lng, displayLabel, source: 'manual' });
      setGeoError('');
      setPickerOpen(false);
    },
    []
  );

  const clearLocation = useCallback(() => {
    persist(DEFAULT_EMPTY_LOCATION);
    setGeoError('');
  }, []);

  const detectLocation = useCallback(async (): Promise<boolean> => {
    setGeoError('');
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setPermissionState('error');
      setGeoError('Geolocation is not supported by your browser. Please select your city manually.');
      return false;
    }

    setDetecting(true);
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setPermissionState('granted');
          try {
            const rev = await apiRequest<{
              city: string;
              neighborhood: string;
              display_name: string;
              supported_city_match: string | null;
            }>(`/locations/reverse?lat=${lat}&lng=${lng}`, { auth: false });
            const resolvedCity = rev.supported_city_match || rev.city || 'Detected Location';
            const hood = rev.neighborhood || '';
            persist({
              city: resolvedCity,
              neighborhood: hood,
              lat,
              lng,
              displayLabel: hood ? `${hood}, ${resolvedCity}` : resolvedCity,
              source: 'gps',
            });
            setRadiusKm((prev) => prev || 5);
            setPickerOpen(false);
            setDetecting(false);
            resolve(true);
          } catch {
            // NEVER pretend user is in Karachi if reverse-geocoding fails!
            persist({
              city: 'GPS Location',
              neighborhood: '',
              lat,
              lng,
              displayLabel: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
              source: 'gps',
            });
            setRadiusKm((prev) => prev || 5);
            setPickerOpen(false);
            setDetecting(false);
            resolve(true);
          }
        },
        (err) => {
          setDetecting(false);
          if (err.code === err.PERMISSION_DENIED) {
            setPermissionState('denied');
            setGeoError('Location permission was denied. Please choose your city and area manually.');
          } else {
            setPermissionState('error');
            setGeoError('Could not detect your exact location. Please select your city manually.');
          }
          resolve(false);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    });
  }, []);

  return (
    <LocationContext.Provider
      value={{
        location,
        radiusKm,
        cities,
        pickerOpen,
        detecting,
        permissionState,
        geoError,
        setPickerOpen,
        setRadiusKm,
        setManualLocation,
        detectLocation,
        clearLocation,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocation must be used inside LocationProvider');
  return ctx;
}
