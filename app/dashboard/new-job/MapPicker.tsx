"use client";

import { useMemo } from "react";
import { MapContainer, TileLayer, Marker, Circle, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Leaflet's default marker icon paths don't resolve under Next.js's bundler —
// point them at a CDN instead of trying to bundle the image assets.
const markerIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

type LatLng = { lat: number; lng: number };

function ClickHandler({ onPick }: { onPick: (pos: LatLng) => void }) {
  useMapEvents({
    click(e) {
      onPick({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

export default function MapPicker({
  center,
  radiusMeters,
  onChange,
}: {
  center: LatLng;
  radiusMeters: number;
  onChange: (pos: LatLng) => void;
}) {
  const tileUrl = useMemo(() => {
    const key = process.env.NEXT_PUBLIC_MAPTILER_API_KEY;
    if (key) {
      return `https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${key}`;
    }
    // Dev-only fallback — not suitable for production, see .env.example.
    return "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
  }, []);

  return (
    <MapContainer center={[center.lat, center.lng]} zoom={13} style={{ height: 400, width: "100%" }}>
      <TileLayer url={tileUrl} attribution="&copy; OpenStreetMap contributors" />
      <ClickHandler onPick={onChange} />
      <Marker position={[center.lat, center.lng]} icon={markerIcon} />
      <Circle center={[center.lat, center.lng]} radius={radiusMeters} />
    </MapContainer>
  );
}
