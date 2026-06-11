import { useEffect, useRef, useState } from "react";
import { MapPin, Navigation } from "lucide-react";
import { Input } from "@/components/Input";

interface LocationPickerProps {
  address: string;
  latitude: number;
  longitude: number;
  onChange: (loc: { address: string; latitude: number; longitude: number }) => void;
  error?: string;
}

/**
 * Lightweight location picker — no external map library required.
 * It does a free geocoding lookup via OpenStreetMap's Nominatim service
 * when the user types an address, and lets them fine-tune lat/lng manually.
 *
 * To swap in a real map (Leaflet / Google Maps), replace the right-hand
 * panel with a `<MapContainer>` and call `onChange` from the marker drag.
 */
export function LocationPicker({ address, latitude, longitude, onChange, error }: LocationPickerProps) {
  const [searching, setSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<{ displayName: string; lat: number; lng: number }[]>([]);
  const debounce = useRef<number | null>(null);

  useEffect(() => {
    if (!address || address.length < 4) {
      setSuggestions([]);
      return;
    }
    if (debounce.current) window.clearTimeout(debounce.current);
    debounce.current = window.setTimeout(async () => {
      setSearching(true);
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(address)}`;
        const res = await fetch(url, { headers: { Accept: "application/json" } });
        if (!res.ok) return;
        const data = (await res.json()) as { display_name: string; lat: string; lon: string }[];
        setSuggestions(
          data.map((d) => ({ displayName: d.display_name, lat: parseFloat(d.lat), lng: parseFloat(d.lon) }))
        );
      } catch {
        /* offline — silently ignore */
      } finally {
        setSearching(false);
      }
    }, 600);
    return () => {
      if (debounce.current) window.clearTimeout(debounce.current);
    };
  }, [address]);

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported in this browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({ address, latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      },
      (err) => alert("Could not get your location: " + err.message)
    );
  };

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-3">
          <Input
            label="Pickup address"
            placeholder="Type a street, city…"
            value={address}
            leftIcon={<MapPin className="h-4 w-4" />}
            onChange={(e) => onChange({ address: e.target.value, latitude, longitude })}
            error={error}
            autoComplete="off"
          />
        </div>
        <Input
          label="Latitude"
          type="number"
          step="any"
          value={latitude}
          onChange={(e) => onChange({ address, latitude: parseFloat(e.target.value) || 0, longitude })}
        />
        <Input
          label="Longitude"
          type="number"
          step="any"
          value={longitude}
          onChange={(e) => onChange({ address, latitude, longitude: parseFloat(e.target.value) || 0 })}
        />
        <div className="flex items-end">
          <button
            type="button"
            onClick={useMyLocation}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Navigation className="h-4 w-4" />
            Use my location
          </button>
        </div>
      </div>

      {/* Suggestions */}
      {(searching || suggestions.length > 0) && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {searching && (
            <p className="px-3 py-2 text-xs text-slate-500">Searching…</p>
          )}
          {suggestions.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onChange({ address: s.displayName, latitude: s.lat, longitude: s.lng })}
              className="block w-full border-t border-slate-100 px-3 py-2 text-left text-sm text-slate-700 first:border-t-0 hover:bg-slate-50"
            >
              <span className="line-clamp-1">{s.displayName}</span>
              <span className="text-xs text-slate-400">
                {s.lat.toFixed(4)}, {s.lng.toFixed(4)}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Simple visual fallback when coords are set */}
      {latitude !== 0 && longitude !== 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
          <div className="relative h-40 w-full">
            <iframe
              title="Map preview"
              className="h-full w-full"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${longitude - 0.01},${latitude - 0.01},${longitude + 0.01},${latitude + 0.01}&layer=mapnik&marker=${latitude},${longitude}`}
            />
          </div>
        </div>
      )}
    </div>
  );
}
