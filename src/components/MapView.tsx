import { useEffect, useRef } from "react";
import L from "leaflet";
import type { Surplus } from "@/types";
import { resolveMockPhoto } from "@/lib/api";
import { formatDistance } from "@/lib/geo";

// Replace Leaflet's default marker icon with an inline SVG so we don't
// depend on resolving image URLs through the bundler (Vite's single-file
// plugin inlines everything, which breaks the relative paths Leaflet uses).
const defaultIcon = L.divIcon({
  className: "foodshare-marker",
  html: `
    <svg viewBox="0 0 25 41" width="25" height="41" xmlns="http://www.w3.org/2000/svg">
      <path d="M12.5 0C5.6 0 0 5.6 0 12.5 0 22 12.5 41 12.5 41S25 22 25 12.5C25 5.6 19.4 0 12.5 0z"
            fill="#059669" stroke="white" stroke-width="2"/>
      <circle cx="12.5" cy="12.5" r="5" fill="white"/>
    </svg>
  `,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});
L.Marker.prototype.options.icon = defaultIcon;

// Custom icon for the "you are here" marker
const userIcon = L.divIcon({
  className: "",
  html: `<div style="
      width:18px;height:18px;border-radius:50%;
      background:#2563eb;border:3px solid white;
      box-shadow:0 0 0 2px #2563eb,0 4px 8px rgba(0,0,0,.25);
    "></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

interface MapViewProps {
  items: Surplus[];
  userLocation?: { lat: number; lng: number } | null;
  /** Optional id of the surplus to highlight / open its popup. */
  selectedId?: number;
  height?: string;
}

export function MapView({ items, userLocation, selectedId, height = "70vh" }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<number, L.Marker>>(new Map());

  // Initialize the map exactly once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const center: [number, number] = userLocation
      ? [userLocation.lat, userLocation.lng]
      : items.length > 0
        ? [items[0].latitude, items[0].longitude]
        : [33.5731, -7.5898]; // Casablanca fallback

    const map = L.map(containerRef.current, {
      center,
      zoom: 12,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    if (userLocation) {
      L.marker([userLocation.lat, userLocation.lng], { icon: userIcon, zIndexOffset: 1000 })
        .addTo(map)
        .bindPopup("📍 You are here");
    }

    mapRef.current = map;

    // Force a re-layout after mount (helps when the map is inside a tab/panel)
    setTimeout(() => map.invalidateSize(), 100);

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync markers with `items`
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Remove markers that are no longer in the list
    const currentIds = new Set(items.map((i) => i.id));
    markersRef.current.forEach((marker, id) => {
      if (!currentIds.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    });

    // Add new markers
    const newMarkers: L.Marker[] = [];
    items.forEach((item) => {
      if (markersRef.current.has(item.id)) return;
      const rawDistance = (item as Surplus & { _distance?: number })._distance;
      const distance = userLocation ? formatDistance(rawDistance) : null;
      const photo = resolveMockPhoto(item.photoUrl);
      const html = `
        <div style="min-width:200px">
          ${
            photo
              ? `<img src="${photo}" alt="" style="width:100%;height:90px;object-fit:cover;border-radius:8px;margin-bottom:6px"/>`
              : ""
          }
          <div style="font-weight:600;font-size:14px;color:#0f172a">${escapeHtml(item.title)}</div>
          <div style="font-size:12px;color:#64748b;margin-top:2px">
            ${escapeHtml(item.quantity)} · ${escapeHtml(item.pickupAddress)}
          </div>
          ${distance ? `<div style="font-size:11px;color:#10b981;margin-top:4px">📍 ${distance}</div>` : ""}
          <a href="/surplus/${item.id}"
             style="display:inline-block;margin-top:8px;background:#059669;color:white;
                    font-size:12px;font-weight:600;padding:6px 10px;border-radius:6px;
                    text-decoration:none">
            View details →
          </a>
        </div>
      `;
      const marker = L.marker([item.latitude, item.longitude])
        .addTo(map)
        .bindPopup(html, { maxWidth: 240 });
      markersRef.current.set(item.id, marker);
      newMarkers.push(marker);
    });

    // Fit bounds to the visible markers
    if (markersRef.current.size > 0) {
      const bounds = L.latLngBounds(
        Array.from(markersRef.current.values()).map((m) => m.getLatLng())
      );
      if (userLocation) {
        bounds.extend([userLocation.lat, userLocation.lng]);
      }
      if (markersRef.current.size === 1 && !userLocation) {
        map.setView(bounds.getCenter(), 14);
      } else {
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
      }
    }

    return () => {
      newMarkers.forEach((m) => m.remove());
    };
  }, [items, userLocation]);

  // Open the popup of a specific item when selectedId changes
  useEffect(() => {
    if (selectedId == null) return;
    const marker = markersRef.current.get(selectedId);
    if (marker) {
      marker.openPopup();
      mapRef.current?.setView(marker.getLatLng(), 14, { animate: true });
    }
  }, [selectedId]);

  return (
    <div
      ref={containerRef}
      style={{ height, width: "100%" }}
      className="overflow-hidden rounded-2xl border border-slate-200"
    />
  );
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
