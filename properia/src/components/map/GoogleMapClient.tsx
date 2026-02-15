"use client";

import {
  GoogleMap,
  MarkerF,
  OverlayView,
  useLoadScript,
} from "@react-google-maps/api";
import { useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { ListingThumbCarousel } from "@/components/listings/ListingThumbCarousel";

type GoogleMapClientProps = {
  className?: string;
  center: [number, number];
  zoom: number;
  showMarker: boolean;
  markerColor: string;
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
  markers: {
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

const toLatLng = ([lng, lat]: [number, number]) => ({ lat, lng });
const normalizeBounds = (bounds: google.maps.LatLngBounds) => {
  const northEast = bounds.getNorthEast();
  const southWest = bounds.getSouthWest();
  return {
    north: northEast.lat(),
    south: southWest.lat(),
    east: northEast.lng(),
    west: southWest.lng(),
  };
};

const compactPrice = (value?: string) => {
  if (!value) return "";
  const numeric = Number(value.replace(/[^\d]/g, ""));
  if (!numeric) return value;
  if (numeric >= 1_000_000) {
    return `€${Math.round(numeric / 100_000) / 10}M`;
  }
  if (numeric >= 1_000) {
    return `€${Math.round(numeric / 1000)}k`;
  }
  return `€${numeric}`;
};

export function GoogleMapClient({
  className,
  center,
  zoom,
  showMarker,
  markerColor,
  selectedMarkerId = null,
  onMapClick,
  onBoundsChanged,
  markers,
}: GoogleMapClientProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
  const { isLoaded } = useLoadScript({
    googleMapsApiKey: apiKey,
  });
  const mapRef = useRef<google.maps.Map | null>(null);
  const lastBoundsRef = useRef<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const mapCenter = useMemo(() => toLatLng(center), [center]);

  useEffect(() => {
    if (!selectedMarkerId) return;
    const target = markers.find((marker) => marker.id === selectedMarkerId);
    if (!target || !mapRef.current) return;
    const position = toLatLng(target.coordinates);
    mapRef.current.panTo(position);
    const nextZoom = Math.max(mapRef.current.getZoom() ?? zoom, 13);
    mapRef.current.setZoom(nextZoom);
    setActiveId(selectedMarkerId);
  }, [markers, selectedMarkerId, zoom]);

  const activeMarker = markers.find((marker) => marker.id === activeId) ?? null;

  const parseAddressParts = (components: google.maps.GeocoderAddressComponent[]) => {
    const find = (type: string) =>
      components.find((item) => item.types.includes(type))?.long_name ?? "";
    const street = find("route");
    const number = find("street_number");
    const city =
      find("locality") ||
      find("postal_town") ||
      find("administrative_area_level_3") ||
      find("sublocality") ||
      find("sublocality_level_1");
    const council = find("administrative_area_level_2");
    const district = find("administrative_area_level_1");
    const address = [street, number].filter(Boolean).join(" ").trim();
    return { address, city, council, district };
  };

  if (!isLoaded) {
    return (
      <div className={cn("h-[60vh] w-full bg-zinc-100", className)} />
    );
  }

  return (
    <div className={cn("h-[60vh] w-full overflow-hidden", className)}>
      <GoogleMap
        center={mapCenter}
        zoom={zoom}
        mapContainerStyle={{ width: "100%", height: "100%" }}
        options={{
          fullscreenControl: false,
          mapTypeControl: false,
          streetViewControl: false,
          clickableIcons: false,
          scrollwheel: true,
          gestureHandling: "greedy",
        }}
        onLoad={(map) => {
          mapRef.current = map;
        }}
        onIdle={() => {
          if (!mapRef.current || !onBoundsChanged) return;
          const bounds = mapRef.current.getBounds();
          if (!bounds) return;
          const next = normalizeBounds(bounds);
          const signature = `${next.north.toFixed(5)}:${next.south.toFixed(
            5
          )}:${next.east.toFixed(5)}:${next.west.toFixed(5)}`;
          if (lastBoundsRef.current === signature) return;
          lastBoundsRef.current = signature;
          onBoundsChanged(next);
        }}
        onClick={(event) => {
          setActiveId(null);
          if (!onMapClick || !event.latLng) return;
          const lat = event.latLng.lat();
          const lng = event.latLng.lng();
          const payload = { lat, lng };
          if (!google?.maps?.Geocoder) {
            onMapClick(payload);
            return;
          }
          const geocoder = new google.maps.Geocoder();
          geocoder.geocode({ location: { lat, lng } }, (results, status) => {
            if (status !== "OK" || !results?.length) {
              onMapClick(payload);
              return;
            }
            const parts = parseAddressParts(results[0].address_components);
            onMapClick({
              ...payload,
              address: parts.address || results[0].formatted_address,
              city: parts.city,
              council: parts.council,
              district: parts.district,
            });
          });
        }}
      >
        {showMarker ? (
          <MarkerF
            position={mapCenter}
            icon={{
              path: google.maps.SymbolPath.CIRCLE,
              fillColor: markerColor,
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 2,
              scale: 6,
            }}
          />
        ) : null}
        {markers.map((marker) => {
          const position = toLatLng(marker.coordinates);
          const isActive = marker.id === activeId;
          const markerColor = marker.color ?? null;
          return (
            <OverlayView
              key={marker.id}
              position={position}
              mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
            >
              <button
                type="button"
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-semibold shadow-[0_8px_18px_rgba(15,23,42,0.18)]",
                  isActive
                    ? "border-slate-900 bg-slate-900 text-white"
                    : markerColor
                      ? "text-white"
                      : "border-white bg-white text-slate-900"
                )}
                style={
                  !isActive && markerColor
                    ? { backgroundColor: markerColor, borderColor: markerColor }
                    : undefined
                }
                onClick={(event) => {
                  event.stopPropagation();
                  setActiveId(marker.id);
                }}
              >
                {compactPrice(marker.price ?? marker.label)}
              </button>
            </OverlayView>
          );
        })}
        {activeMarker ? (
          <OverlayView
            position={toLatLng(activeMarker.coordinates)}
            mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
          >
            <div className="pointer-events-auto -translate-x-1/2 -translate-y-[330px]">
              <div className="relative w-[320px] overflow-hidden rounded-2xl bg-white shadow-[0_24px_60px_rgba(15,23,42,0.25)]">
                <button
                  type="button"
                  className="absolute left-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-zinc-600 shadow-sm"
                  aria-label="Fechar"
                  onClick={(event) => {
                    event.stopPropagation();
                    setActiveId(null);
                  }}
                >
                  ×
                </button>
                <button
                  type="button"
                  className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-zinc-600 shadow-sm"
                  aria-label="Favoritar"
                  onClick={(event) => event.stopPropagation()}
                >
                  ♡
                </button>
                <a
                  href={activeMarker.href ?? "#"}
                  className="block"
                  onClick={(event) => {
                    if (!activeMarker.href) {
                      event.preventDefault();
                    }
                  }}
                >
                  <div className="relative h-44 w-full overflow-hidden">
                    {activeMarker.images?.length ? (
                      <ListingThumbCarousel
                        images={activeMarker.images}
                        title={activeMarker.title ?? activeMarker.label ?? "Imovel"}
                        className="h-44 w-full"
                        stretch
                        showArrowsOnHover
                      />
                    ) : activeMarker.image ? (
                      <img
                        src={activeMarker.image}
                        alt={activeMarker.title ?? activeMarker.label ?? "Imovel"}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="space-y-2 p-4 text-sm text-zinc-700">
                    <p className="text-base font-semibold text-zinc-900">
                      {activeMarker.title ?? activeMarker.label ?? "Imovel"}
                    </p>
                    {activeMarker.location ? (
                      <p className="text-xs text-zinc-500">
                        {activeMarker.location}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap items-center gap-2">
                      {activeMarker.price ? (
                        <span className="text-xl font-semibold text-zinc-900">
                          {activeMarker.price}
                        </span>
                      ) : null}
                      {activeMarker.offerLabel ? (
                        <span className="rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          {activeMarker.offerLabel}
                        </span>
                      ) : null}
                    </div>
                    {typeof activeMarker.viewCount === "number" ? (
                      <p className="text-xs text-zinc-500">
                        {activeMarker.viewCount} visualizações
                      </p>
                    ) : null}
                    <span className="text-xs font-semibold text-sky-700 underline">
                      Ver detalhes
                    </span>
                  </div>
                </a>
              </div>
            </div>
          </OverlayView>
        ) : null}
      </GoogleMap>
    </div>
  );
}
