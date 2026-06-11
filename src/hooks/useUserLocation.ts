import { useCallback, useEffect, useState } from "react";

export interface UserLocation {
  lat: number;
  lng: number;
}

interface State {
  location: UserLocation | null;
  loading: boolean;
  error: string | null;
}

const STORAGE_KEY = "foodshare_user_location";

/**
 * Reads / refreshes the user's geolocation.
 *   - On mount, restores the last known position from localStorage (instant).
 *   - Then asynchronously asks the browser for a fresh one.
 *   - `request()` re-prompts the user (e.g. when they click "use my location").
 */
export function useUserLocation(auto = true) {
  const [state, setState] = useState<State>(() => {
    const cached = localStorage.getItem(STORAGE_KEY);
    return {
      location: cached ? (JSON.parse(cached) as UserLocation) : null,
      loading: false,
      error: null,
    };
  });

  const request = useCallback(() => {
    if (!navigator.geolocation) {
      setState((s) => ({ ...s, error: "Geolocation is not supported by your browser" }));
      return;
    }
    setState((s) => ({ ...s, loading: true, error: null }));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(loc));
        setState({ location: loc, loading: false, error: null });
      },
      (err) => {
        setState((s) => ({ ...s, loading: false, error: err.message }));
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 }
    );
  }, []);

  useEffect(() => {
    if (auto) request();
  }, [auto, request]);

  return { ...state, request };
}
