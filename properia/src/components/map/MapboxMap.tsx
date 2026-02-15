"use client";

import dynamic from "next/dynamic";

type MapboxMapProps = {
  className?: string;
  center?: [number, number];
  zoom?: number;
  showMarker?: boolean;
  markerColor?: string;
  selectedMarkerId?: string | null;
  onMapClick?: (payload: {
    lat: number;
    lng: number;
    address?: string;
    city?: string;
    district?: string;
    council?: string;
  }) => void;
  onBoundsChanged?: (bounds: {
    north: number;
    south: number;
    east: number;
    west: number;
  } | null) => void;
  markers?: {
    id: string;
    coordinates: [number, number];
    label?: string;
    title?: string;
    price?: string;
    image?: string | null;
    images?: string[];
    href?: string;
    location?: string;
    offerLabel?: string;
    viewCount?: number;
    color?: string;
  }[];
};

const lisbonCenter: [number, number] = [-9.142685, 38.736946];

const GoogleMapClient = dynamic(
  () =>
    import("@/components/map/GoogleMapClient").then(
      (mod) => mod.GoogleMapClient
    ),
  { ssr: false }
);

export function MapboxMap({
  className,
  center = lisbonCenter,
  zoom = 10,
  showMarker = true,
  markerColor = "#0f766e",
  selectedMarkerId = null,
  onMapClick,
  onBoundsChanged,
  markers = [],
}: MapboxMapProps) {
  return (
    <GoogleMapClient
      className={className}
      center={center}
      zoom={zoom}
      showMarker={showMarker}
      markerColor={markerColor}
      selectedMarkerId={selectedMarkerId}
      onMapClick={onMapClick}
      onBoundsChanged={onBoundsChanged}
      markers={markers}
    />
  );
}
