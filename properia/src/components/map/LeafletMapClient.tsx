"use client";

import {
  CircleMarker,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import { type MutableRefObject, useEffect, useRef, useState } from "react";

import "leaflet/dist/leaflet.css";

import { cn } from "@/lib/utils";
import { ListingThumbCarousel } from "@/components/listings/ListingThumbCarousel";

type LeafletMapClientProps = {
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
  }[];
};

const toLatLng = ([lng, lat]: [number, number]) => [lat, lng] as [number, number];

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

function AutoFit({ markers }: { markers: LeafletMapClientProps["markers"] }) {
  const map = useMap();

  useEffect(() => {
    if (!markers || markers.length < 2) return;
    const bounds = markers.map((marker) => toLatLng(marker.coordinates));
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 });
  }, [map, markers]);

  return null;
}

function FocusOnMarker({
  selectedMarkerId,
  markerRefs,
}: {
  selectedMarkerId?: string | null;
  markerRefs: MutableRefObject<Map<string, L.Marker>>;
}) {
  const map = useMap();

  useEffect(() => {
    if (!selectedMarkerId) return;
    const marker = markerRefs.current.get(selectedMarkerId);
    if (!marker) return;
    const nextZoom = Math.max(map.getZoom(), 13);
    map.flyTo(marker.getLatLng(), nextZoom, { duration: 0.6 });
    marker.openPopup();
  }, [map, markerRefs, selectedMarkerId]);

  return null;
}

function InvalidateSizeOnLoad() {
  const map = useMap();
  useEffect(() => {
    const id = window.setTimeout(() => {
      map.invalidateSize();
    }, 200);
    return () => window.clearTimeout(id);
  }, [map]);
  return null;
}

function MapClickHandler({
  onMapClick,
}: {
  onMapClick?: LeafletMapClientProps["onMapClick"];
}) {
  useMapEvents({
    click: async (event) => {
      if (!onMapClick) return;
      const { lat, lng } = event.latlng;
      const payload = { lat, lng };
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1`,
          {
            headers: {
              Accept: "application/json",
            },
          }
        );
        if (!response.ok) {
          onMapClick(payload);
          return;
        }
        const data = await response.json();
        const address = data?.address ?? {};
        const road = address.road || address.pedestrian || address.footway || "";
        const number = address.house_number || "";
        const city =
          address.city ||
          address.town ||
          address.village ||
          address.municipality ||
          address.hamlet ||
          address.suburb ||
          "";
        const council =
          address.county || address.city_district || address.state_district || "";
        const district = address.state || address.region || "";
        const formattedAddress = [road, number].filter(Boolean).join(" ").trim();
        onMapClick({
          ...payload,
          address: formattedAddress || data?.display_name || undefined,
          city,
          council,
          district,
        });
      } catch {
        onMapClick(payload);
      }
    },
  });
  return null;
}

export function LeafletMapClient({
  className,
  center,
  zoom,
  showMarker,
  markerColor,
  selectedMarkerId = null,
  onMapClick,
  markers,
}: LeafletMapClientProps) {
  const mapCenter = toLatLng(center);
  const markerRefs = useRef<Map<string, L.Marker>>(new Map());
  const [ready, setReady] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerReady, setContainerReady] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (containerRef.current) {
      setContainerReady(true);
    }
  }, [ready]);

  useEffect(() => {
    if (!containerReady) return;
    let active = true;
    const check = () => {
      if (!active || !containerRef.current) return;
      const el = containerRef.current;
      const visible = Boolean(el.offsetParent) && el.clientHeight > 0 && el.clientWidth > 0;
      if (visible) {
        setIsVisible(true);
        return;
      }
      window.setTimeout(check, 200);
    };
    check();
    return () => {
      active = false;
    };
  }, [containerReady]);

  return (
    <div
      ref={containerRef}
      className={cn("overflow-hidden rounded-2xl", className)}
      style={{ height: "100%", width: "100%" }}
    >
      {!ready || !containerReady || !isVisible ? (
        <div className="h-full w-full bg-zinc-100" />
      ) : (
        <MapContainer
          center={mapCenter}
          zoom={zoom}
          className="h-full w-full"
          style={{ height: "100%", width: "100%" }}
          scrollWheelZoom
        >
          <InvalidateSizeOnLoad />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <AutoFit markers={markers} />
          <FocusOnMarker
            selectedMarkerId={selectedMarkerId}
            markerRefs={markerRefs}
          />
          <MapClickHandler onMapClick={onMapClick} />
          {showMarker ? (
            <CircleMarker
              center={mapCenter}
              pathOptions={{ color: markerColor, fillColor: markerColor }}
              radius={8}
            />
          ) : null}
          {markers.map((marker) => {
            const hasCard = Boolean(
              marker.title || marker.price || marker.image || marker.href
            );
            const priceLabel = compactPrice(marker.price ?? marker.label);
            const priceIcon = L.divIcon({
              className: "",
              html: `<div style="background:#0f766e;color:#fff;font-weight:600;font-size:12px;padding:6px 12px;border-radius:999px;box-shadow:0 6px 16px rgba(15,23,42,0.25);border:1px solid rgba(255,255,255,0.7);white-space:nowrap;min-width:54px;text-align:center;">${priceLabel}</div>`,
              iconSize: [80, 28],
              iconAnchor: [40, 14],
            });
            return (
              <Marker
                key={marker.id}
                position={toLatLng(marker.coordinates)}
                icon={priceIcon}
                ref={(ref) => {
                  if (ref) {
                    markerRefs.current.set(marker.id, ref);
                  } else {
                    markerRefs.current.delete(marker.id);
                  }
                }}
              >
                {marker.label || hasCard ? (
                  <Popup>
                    {hasCard ? (
                      <a
                        className="group flex max-w-[220px] items-center gap-2 text-xs text-zinc-700 no-underline"
                        href={marker.href ?? "#"}
                      >
                        <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                          {marker.images?.length ? (
                            <ListingThumbCarousel
                              images={marker.images}
                              title={marker.title ?? marker.label ?? "Imovel"}
                              className="h-16 w-20"
                              stretch
                              flat
                            />
                          ) : marker.image ? (
                            <img
                              src={marker.image}
                              alt={marker.title ?? marker.label ?? "Imovel"}
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="flex flex-1 flex-col gap-0.5">
                          <p className="line-clamp-2 text-[13px] font-semibold text-zinc-900">
                            {marker.title ?? marker.label ?? "Imovel"}
                          </p>
                          {marker.location ? (
                            <span className="text-[10px] text-zinc-500">
                              {marker.location}
                            </span>
                          ) : null}
                          <div className="flex flex-wrap items-center gap-2">
                            {marker.price ? (
                              <span className="text-[12px] font-semibold text-sky-700">
                                {marker.price}
                              </span>
                            ) : null}
                            {marker.offerLabel ? (
                              <span className="rounded-full border border-emerald-100 bg-emerald-50 px-2 py-0.5 text-[9px] font-semibold text-emerald-700">
                                {marker.offerLabel}
                              </span>
                            ) : null}
                          </div>
                          {typeof marker.viewCount === "number" ? (
                            <span className="text-[10px] text-zinc-500">
                              {marker.viewCount} visualizações
                            </span>
                          ) : null}
                          <span className="text-[10px] font-semibold text-sky-700 group-hover:underline">
                            Ver detalhes
                          </span>
                        </div>
                      </a>
                    ) : (
                      marker.label
                    )}
                  </Popup>
                ) : null}
              </Marker>
            );
          })}
        </MapContainer>
      )}
    </div>
  );
}
