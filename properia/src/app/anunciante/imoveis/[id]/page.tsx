"use client";

import type { DragEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useParams, useRouter } from "next/navigation";

const LeafletMapClient = dynamic(
  () => import("@/components/map/LeafletMapClient").then((mod) => mod.LeafletMapClient),
  { ssr: false }
);
const ReactSelect = dynamic(() => import("react-select"), { ssr: false });

const propertyOptions = [
  { value: "Apartamento", label: "Apartamento" },
  { value: "Moradia", label: "Moradia" },
  { value: "Estúdio", label: "Estúdio" },
  { value: "Quinta", label: "Quinta" },
  { value: "Terreno", label: "Terreno" },
];
const offerOptions = [
  { value: "Venda", label: "Venda" },
  { value: "Arrendamento", label: "Arrendamento" },
];

const selectStyles = {
  control: (base: any) => ({
    ...base,
    minHeight: 38,
    borderColor: "#dde6e9",
    boxShadow: "none",
    ":hover": { borderColor: "#cfd8dc" },
  }),
  valueContainer: (base: any) => ({ ...base, padding: "0 0.75rem" }),
  input: (base: any) => ({ ...base, margin: 0, padding: 0 }),
  indicatorsContainer: (base: any) => ({ ...base, height: 38 }),
  menu: (base: any) => ({ ...base, zIndex: 20 }),
};

const toNumber = (value: string) => {
  const cleaned = value.replace(/[^\d.-]/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
};

const sanitizeInt = (value: string, min?: number, max?: number, allowNegative = false) => {
  const cleaned = value.replace(allowNegative ? /[^\d-]/g : /\D/g, "");
  if (!cleaned) return "";
  let num = Number(cleaned);
  if (!Number.isFinite(num)) return "";
  if (!allowNegative && num < 0) num = Math.abs(num);
  if (typeof min === "number") num = Math.max(min, num);
  if (typeof max === "number") num = Math.min(max, num);
  return String(num);
};

const sanitizeIntInput = (value: string, allowNegative = false) => {
  const cleaned = value.replace(allowNegative ? /[^\d-]/g : /\D/g, "");
  if (!cleaned) return "";
  let num = Number(cleaned);
  if (!Number.isFinite(num)) return "";
  if (!allowNegative && num < 0) num = Math.abs(num);
  return String(num);
};

const clampIntValue = (value: string, min?: number, max?: number) => {
  if (!value) return "";
  let num = Number(value);
  if (!Number.isFinite(num)) return "";
  if (typeof min === "number") num = Math.max(min, num);
  if (typeof max === "number") num = Math.min(max, num);
  return String(num);
};

const sanitizeDecimal = (value: string) => {
  let cleaned = value.replace(/[^\d.-]/g, "");
  const firstDot = cleaned.indexOf(".");
  if (firstDot !== -1) {
    cleaned =
      cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, "");
  }
  const firstMinus = cleaned.indexOf("-");
  if (firstMinus > 0) {
    cleaned = cleaned.replace(/-/g, "");
  } else if (firstMinus === 0) {
    cleaned = "-" + cleaned.slice(1).replace(/-/g, "");
  }
  return cleaned;
};

const formatCurrencyInput = (value: string) => {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `€ ${grouped}`;
};

const formatCurrencyValue = (value?: number | null) => {
  if (typeof value !== "number" || !Number.isFinite(value)) return "";
  return `€ ${value.toLocaleString("pt-PT")}`;
};

const parseLocation = (location?: string | null) => {
  if (!location) return { city: "", council: "", district: "" };
  const parts = location.split("•").map((part) => part.trim()).filter(Boolean);
  return {
    city: parts[0] ?? "",
    council: parts[1] ?? "",
    district: parts[2] ?? "",
  };
};

const buildDetails = (roomsValue: string, bathsValue: string, areaValue: string) => {
  const parts: string[] = [];
  const roomsNum = toNumber(roomsValue);
  const bathsNum = toNumber(bathsValue);
  const areaNum = toNumber(areaValue);
  if (roomsNum) parts.push(`T${roomsNum}`);
  if (bathsNum) parts.push(`${bathsNum} banhos`);
  if (areaNum) parts.push(`${areaNum} m2`);
  return parts.join(", ");
};

const normalizeFeature = (value: string) => value.trim().toLowerCase();

const parseDetails = (details?: string | null) => {
  if (!details) return { rooms: "", baths: "", area: "" };
  const roomsMatch = details.match(/T\s?(\d+)/i) ?? details.match(/(\d+)\s*quartos?/i);
  const bathsMatch =
    details.match(/(\d+)\s*banhos?/i) ?? details.match(/(\d+)\s*wc/i);
  const areaMatch = details.match(/(\d+)\s*m2/i);
  return {
    rooms: roomsMatch?.[1] ?? "",
    baths: bathsMatch?.[1] ?? "",
    area: areaMatch?.[1] ?? "",
  };
};

export default function EditListingPage() {
  const params = useParams();
  const listingId = Array.isArray(params?.id) ? params?.id[0] : (params?.id as string | undefined);
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [council, setCouncil] = useState("");
  const [district, setDistrict] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [price, setPrice] = useState("");
  const [rooms, setRooms] = useState("");
  const [baths, setBaths] = useState("");
  const [area, setArea] = useState("");
  const [title, setTitle] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [offerType, setOfferType] = useState("");
  const [isPetFriendly, setIsPetFriendly] = useState(false);
  const [condoFee, setCondoFee] = useState("");
  const [imi, setImi] = useState("");
  const [yearBuilt, setYearBuilt] = useState("");
  const [floor, setFloor] = useState("");
  const [description, setDescription] = useState("");
  const [features, setFeatures] = useState<string[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [photoFiles, setPhotoFiles] = useState<Map<string, File>>(new Map());
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [inputVersion, setInputVersion] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPreview, setShowPreview] = useState(false);
  const [pois, setPois] = useState<
    { name: string; type: string; distance: number; lat: number; lng: number }[]
  >([]);
  const [poisLoading, setPoisLoading] = useState(false);
  const [loadingListing, setLoadingListing] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [gptSignals, setGptSignals] = useState<Record<string, unknown> | null>(null);
  const [gptSignalsLoading, setGptSignalsLoading] = useState(false);
  const [gptSignalsError, setGptSignalsError] = useState("");
  const router = useRouter();

  const mapCenter = useMemo<[number, number]>(() => {
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [38.736946, -9.142685];
    return [lat, lng];
  }, [latitude, longitude]);

  const selectedFeatureSet = useMemo(() => {
    return new Set(features.map(normalizeFeature));
  }, [features]);

  useEffect(() => {
    if (!listingId) return;
    let active = true;
    const loadListing = async () => {
      setLoadingListing(true);
      setLoadError("");
      try {
        const response = await fetch(`/api/listings/${listingId}`);
        if (!response.ok) {
          setLoadError("Não foi possível carregar o imóvel.");
          return;
        }
        const data = await response.json();
        const listing = data?.listing;
        if (!listing || !active) return;
        const locationParts = parseLocation(listing.location);
        const detailsParts = parseDetails(listing.details);
        setTitle(listing.title ?? "");
        setPropertyType(listing.propertyType ?? "");
        setOfferType(listing.offerType ?? "");
        setIsPetFriendly(Boolean(listing.isPetFriendly));
        setRooms(
          typeof listing.rooms === "number" && listing.rooms >= 0
            ? String(listing.rooms)
            : detailsParts.rooms
        );
        setBaths(
          typeof listing.baths === "number" && listing.baths >= 0
            ? String(listing.baths)
            : detailsParts.baths
        );
        setArea(
          typeof listing.area === "number" && listing.area >= 0
            ? String(listing.area)
            : detailsParts.area
        );
        setYearBuilt(listing.yearBuilt ? String(listing.yearBuilt) : "");
        setFloor(
          typeof listing.floor === "number"
            ? String(listing.floor)
            : listing.floor
              ? String(listing.floor)
              : ""
        );
        setPrice(typeof listing.price === "string" ? listing.price : formatCurrencyValue(listing.price));
        setCondoFee(
          typeof listing.condoFee === "string"
            ? listing.condoFee
            : formatCurrencyValue(listing.condoFee)
        );
        setImi(typeof listing.imi === "string" ? listing.imi : formatCurrencyValue(listing.imi));
        setAddress(listing.address ?? "");
        setCity(locationParts.city);
        setCouncil(locationParts.council);
        setDistrict(locationParts.district);
        if (Array.isArray(listing.coordinates) && listing.coordinates.length === 2) {
          const [lng, lat] = listing.coordinates;
          if (typeof lat === "number") setLatitude(lat.toFixed(6));
          if (typeof lng === "number") setLongitude(lng.toFixed(6));
        } else {
          setLatitude(
            typeof listing.latitude === "number" ? listing.latitude.toFixed(6) : ""
          );
          setLongitude(
            typeof listing.longitude === "number" ? listing.longitude.toFixed(6) : ""
          );
        }
        setDescription(listing.description ?? "");
        setFeatures(Array.isArray(listing.features) ? listing.features : []);
        setPreviewUrls(Array.isArray(listing.images) ? listing.images : []);
        setGptSignalsLoading(true);
        setGptSignalsError("");
        try {
          const enrichmentResponse = await fetch(
            `/api/advertiser/listings/${listingId}/enrichment`
          );
          if (enrichmentResponse.ok) {
            const enrichment = await enrichmentResponse.json();
            setGptSignals(
              enrichment?.signals ? (enrichment.signals as Record<string, unknown>) : null
            );
          } else {
            setGptSignals(null);
          }
        } catch {
          setGptSignalsError("Não foi possível carregar sinais GPT.");
        } finally {
          setGptSignalsLoading(false);
        }
        if (Array.isArray(listing.coordinates) && listing.coordinates.length === 2) {
          const [lng, lat] = listing.coordinates;
          if (typeof lat === "number" && typeof lng === "number") {
            fetchPois(lat, lng);
          }
        } else if (typeof listing.latitude === "number" && typeof listing.longitude === "number") {
          fetchPois(listing.latitude, listing.longitude);
        }
      } catch {
        if (active) setLoadError("Erro ao carregar o imóvel.");
      } finally {
        if (active) setLoadingListing(false);
      }
    };
    loadListing();
    return () => {
      active = false;
    };
  }, [listingId]);

  const handleMapClick = (payload: {
    lat: number;
    lng: number;
    address?: string;
    city?: string;
    council?: string;
    district?: string;
  }) => {
    setLatitude(payload.lat.toFixed(6));
    setLongitude(payload.lng.toFixed(6));
    if (payload.address) setAddress(payload.address);
    if (payload.city) setCity(payload.city);
    if (payload.council) setCouncil(payload.council);
    if (payload.district) setDistrict(payload.district);
    fetchPois(payload.lat, payload.lng);
  };

  const addFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const nextUrls: string[] = [];
    const nextMap = new Map(photoFiles);
    Array.from(files).forEach((file) => {
      const url = URL.createObjectURL(file);
      nextUrls.push(url);
      nextMap.set(url, file);
    });
    setPhotoFiles(nextMap);
    setPreviewUrls((prev) => Array.from(new Set([...prev, ...nextUrls])));
    setInputVersion((prev) => prev + 1);
    setErrors((prev) => {
      if (!prev.photos) return prev;
      const { photos, ...rest } = prev;
      return rest;
    });
  };

  const removePhoto = (url: string) => {
    setPreviewUrls((prev) => prev.filter((item) => item !== url));
    setPhotoFiles((prev) => {
      const next = new Map(prev);
      if (next.has(url)) {
        URL.revokeObjectURL(url);
        next.delete(url);
      }
      return next;
    });
  };

  const uploadPhotos = async () => {
    if (!photoFiles.size) return [];
    setUploadingPhotos(true);
    try {
      const files = Array.from(photoFiles.entries()).map(([url, file]) => ({
        url,
        file,
      }));
      const response = await fetch("/api/uploads/listings/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId,
          files: files.map(({ file }) => ({ name: file.name, type: file.type })),
        }),
      });
      if (!response.ok) return [];
      const data = await response.json();
      const items = Array.isArray(data?.items) ? data.items : [];

      await Promise.all(
        items.map(async (item: any, index: number) => {
          const file = files[index]?.file;
          if (!file) return;
          await fetch(item.uploadUrl, {
            method: "PUT",
            headers: {
              "Content-Type": file.type || "image/jpeg",
              "Cache-Control": "public, max-age=31536000, immutable",
            },
            body: file,
          });
        })
      );

      return items.map((item: any) => item.cdnUrl).filter(Boolean);
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    addFiles(event.dataTransfer.files);
  };

  const fetchPois = async (lat: number, lng: number) => {
    setPoisLoading(true);
    try {
      const response = await fetch(`/api/pois?lat=${lat}&lng=${lng}`);
      if (!response.ok) {
        setPois([]);
        return;
      }
      const data = await response.json();
      setPois(Array.isArray(data?.pois) ? data.pois : []);
    } catch {
      setPois([]);
    } finally {
      setPoisLoading(false);
    }
  };

  const formatDistance = (distanceKm: number) => {
    if (!Number.isFinite(distanceKm)) return "";
    const meters = Math.round(distanceKm * 1000);
    if (meters < 1000) return `${meters} m`;
    return `${(distanceKm).toFixed(1)} km`;
  };

  useEffect(() => {
    const $ = (window as any).jQuery as any;
    if (!$ || !$.fn?.chosen) return;
    const init = () => {
      const selects = $(".chosen-select");
      if (selects.length) selects.chosen({ width: "100%" });
    };
    const timer = window.setTimeout(init, 0);
    return () => {
      window.clearTimeout(timer);
      if ($ && $.fn?.chosen) {
        $(".chosen-select").chosen("destroy");
      }
    };
  }, []);

  const toggleFeature = (value: string) => {
    const normalized = normalizeFeature(value);
    setFeatures((prev) => {
      const hasItem = prev.some((item) => normalizeFeature(item) === normalized);
      if (hasItem) {
        return prev.filter((item) => normalizeFeature(item) !== normalized);
      }
      return [...prev, value];
    });
  };

  const handleUpdate = async () => {
    const nextErrors: Record<string, string> = {};
    if (!title.trim()) nextErrors.title = "Campo obrigatório.";
    if (!price.trim()) nextErrors.price = "Campo obrigatório.";
    if (!rooms.trim()) nextErrors.rooms = "Campo obrigatório.";
    if (!baths.trim()) nextErrors.baths = "Campo obrigatório.";
    if (!area.trim()) nextErrors.area = "Campo obrigatório.";
    if (!address.trim()) nextErrors.address = "Campo obrigatório.";
    if (!city.trim()) nextErrors.city = "Campo obrigatório.";
    if (previewUrls.length === 0) nextErrors.photos = "Adicione pelo menos 1 foto.";
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    const showAlert = async (type: "success" | "error", title: string, text: string) => {
      const win = window as any;
      if (!win.__sweetAlertPromise) {
        win.__sweetAlertPromise = new Promise<void>((resolve) => {
          if (win.swal) {
            resolve();
            return;
          }
          const script = document.createElement("script");
          script.src = "/admin/vendor/sweetalert/dist/sweetalert.min.js";
          script.onload = () => resolve();
          script.onerror = () => resolve();
          document.head.appendChild(script);
        });
      }
      await win.__sweetAlertPromise;
      if (win.swal) {
        return win.swal({
          title,
          text,
          icon: type,
          button: "Ok",
        });
      }
      alert(`${title}\n${text}`);
      return undefined;
    };
    try {
      const uploadedUrls = await uploadPhotos();
      const existingUrls = previewUrls.filter((url) => !url.startsWith("blob:"));
      const images = [...existingUrls, ...uploadedUrls];
      const location = [city, council, district].filter(Boolean).join(" • ");
      const details = buildDetails(rooms, baths, area);
      const payload = {
        title,
        propertyType,
        offerType,
        rooms: toNumber(rooms),
        baths: toNumber(baths),
        area: toNumber(area),
        yearBuilt: yearBuilt ? toNumber(yearBuilt) : undefined,
        floor: floor ? toNumber(floor) : undefined,
        isPetFriendly,
        price: toNumber(price),
        location,
        address,
        details,
        latitude: toNumber(latitude),
        longitude: toNumber(longitude),
        condoFee: condoFee ? toNumber(condoFee) : undefined,
        imi: imi ? toNumber(imi) : undefined,
        description,
        features,
        images,
      };
      if (!listingId) {
        await showAlert("error", "Erro ao atualizar", "Imóvel inválido.");
        return;
      }
      setSaving(true);
      const response = await fetch(`/api/advertiser/listings/${listingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        await showAlert("error", "Erro ao atualizar", "Não foi possível atualizar o anúncio.");
        return;
      }
      setPhotoFiles(new Map());
      setPreviewUrls(images);
      await showAlert("success", "Imóvel atualizado", "O anúncio foi atualizado com sucesso.");
      router.push("/anunciante/imoveis");
    } catch {
      await showAlert("error", "Erro ao atualizar", "Ocorreu um erro ao atualizar o anúncio.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="content-wrapper">
      <div className="content-heading">
        <div>
          Editar imóvel
          <small>Atualize fotos, localização e detalhes do anúncio.</small>
        </div>
      </div>

      <div className="container-fluid" style={{ maxWidth: 1400 }}>
        <div className="card card-default mb-4">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h4 className="m-0">Editar anúncio</h4>
            <span className="badge badge-info">Atualização</span>
          </div>
          <div className="card-body">
            {loadingListing ? <div className="text-muted mb-3">Carregando imóvel...</div> : null}
            {loadError ? <div className="text-danger mb-3">{loadError}</div> : null}
            <div className="row">
              <div className="col-xl-8">
                <div className="card card-default mb-4">
                  <div className="card-header">Informações principais</div>
                  <div className="card-body">
                    <div className="form-group">
                      <label>Título do anúncio</label>
                      <input
                        className="form-control"
                        value={title}
                        onChange={(event) => {
                          setTitle(event.target.value);
                          if (errors.title) setErrors((prev) => ({ ...prev, title: "" }));
                        }}
                        placeholder="Ex: T2 moderno com varanda no centro"
                        required
                      />
                      {errors.title ? <small className="text-danger">{errors.title}</small> : null}
                    </div>
                    <div className="form-row">
                      <div className="form-group col-md-6">
                        <label>Tipo de imóvel</label>
                        <ReactSelect
                          classNamePrefix="react-select"
                          styles={selectStyles}
                          options={propertyOptions}
                          value={propertyOptions.find((option) => option.value === propertyType) || null}
                          onChange={(option: any) => setPropertyType(option?.value ?? "")}
                          isSearchable
                        />
                      </div>
                      <div className="form-group col-md-6">
                        <label>Tipo de oferta</label>
                        <ReactSelect
                          classNamePrefix="react-select"
                          styles={selectStyles}
                          options={offerOptions}
                          value={offerOptions.find((option) => option.value === offerType) || null}
                          onChange={(option: any) => setOfferType(option?.value ?? "")}
                          isSearchable={false}
                        />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group col-md-4">
                        <label>Quartos</label>
                      <input
                        className="form-control"
                        value={rooms}
                        onChange={(event) => {
                          setRooms(sanitizeInt(event.target.value, 0, 10));
                          if (errors.rooms) setErrors((prev) => ({ ...prev, rooms: "" }));
                        }}
                        inputMode="numeric"
                        placeholder="0-10"
                        required
                      />
                      {errors.rooms ? <small className="text-danger">{errors.rooms}</small> : null}
                    </div>
                    <div className="form-group col-md-4">
                      <label>Casas de banho</label>
                      <input
                        className="form-control"
                        value={baths}
                        onChange={(event) => {
                          setBaths(sanitizeInt(event.target.value, 0, 10));
                          if (errors.baths) setErrors((prev) => ({ ...prev, baths: "" }));
                        }}
                        inputMode="numeric"
                        placeholder="0-10"
                        required
                      />
                      {errors.baths ? <small className="text-danger">{errors.baths}</small> : null}
                    </div>
                    <div className="form-group col-md-4">
                      <label>Área (m²)</label>
                      <input
                        className="form-control"
                        value={area}
                        onChange={(event) => {
                          setArea(sanitizeIntInput(event.target.value));
                          if (errors.area) setErrors((prev) => ({ ...prev, area: "" }));
                        }}
                        onBlur={() => setArea((value) => clampIntValue(value, 10, 20000))}
                        inputMode="numeric"
                        placeholder="ex: 120"
                        required
                      />
                      {errors.area ? <small className="text-danger">{errors.area}</small> : null}
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group col-md-4">
                      <label>Ano</label>
                      <input
                        className="form-control"
                        value={yearBuilt}
                        onChange={(event) => setYearBuilt(sanitizeIntInput(event.target.value))}
                        onBlur={() => setYearBuilt((value) => clampIntValue(value, 1800, 2100))}
                        inputMode="numeric"
                        placeholder="ex: 2015"
                      />
                    </div>
                    <div className="form-group col-md-4">
                      <label>Piso</label>
                      <input
                        className="form-control"
                        value={floor}
                        onChange={(event) => setFloor(sanitizeInt(event.target.value, -5, 60, true))}
                        inputMode="numeric"
                        placeholder="ex: 3"
                      />
                    </div>
                    <div className="form-group col-md-4">
                      <label>Preço</label>
                      <input
                        className="form-control"
                        value={price}
                        onChange={(event) => {
                          setPrice(formatCurrencyInput(event.target.value));
                          if (errors.price) setErrors((prev) => ({ ...prev, price: "" }));
                        }}
                        inputMode="numeric"
                        required
                      />
                      {errors.price ? <small className="text-danger">{errors.price}</small> : null}
                    </div>
                    <div className="form-group col-md-4">
                      <label>Aceita pets?</label>
                      <select
                        className="form-control"
                        value={isPetFriendly ? "true" : "false"}
                        onChange={(event) => setIsPetFriendly(event.target.value === "true")}
                      >
                        <option value="false">Não</option>
                        <option value="true">Sim</option>
                      </select>
                    </div>
                    </div>
                  </div>
                </div>

                <div className="card card-default mb-4">
                  <div className="card-header">Localização</div>
                  <div className="card-body">
                    <div className="form-group">
                      <label>Mapa</label>
                      <div className="border rounded" style={{ height: 320, overflow: "hidden" }}>
                        <LeafletMapClient
                          key={`${latitude}-${longitude}`}
                          className="w-100"
                          center={[mapCenter[1], mapCenter[0]]}
                          zoom={14}
                          showMarker
                          markerColor="#0ea5e9"
                          markers={pois.map((poi, index) => ({
                            id: `${poi.type}-${poi.name}-${index}`,
                            coordinates: [poi.lng, poi.lat],
                            label: poi.type,
                          }))}
                          onMapClick={handleMapClick}
                        />
                      </div>
                      <small className="text-muted">Clique no mapa para posicionar o marcador.</small>
                      <div className="mt-3">
                        <div className="d-flex align-items-center justify-content-between">
                          <span className="font-weight-bold">Pontos de interesse</span>
                          <small className="text-muted">
                            {poisLoading
                              ? "A carregar..."
                              : pois.length
                              ? `${pois.length} encontrados`
                              : "Sem dados"}
                          </small>
                        </div>
                        <div className="mt-2">
                          {poisLoading ? (
                            <div className="text-muted">Buscando POIs próximos...</div>
                          ) : pois.length ? (
                            <ul className="list-group list-group-flush">
                              {pois.map((poi, index) => (
                                <li key={`${poi.name}-${index}`} className="list-group-item px-0 py-2">
                                  <div className="d-flex justify-content-between">
                                    <div>
                                      <div className="font-weight-semibold">{poi.name}</div>
                                      <small className="text-muted">{poi.type}</small>
                                    </div>
                                    <span className="text-muted">{formatDistance(poi.distance)}</span>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <div className="text-muted">Clique no mapa para carregar POIs.</div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group col-md-6">
                        <label>Morada</label>
                        <input
                          className="form-control"
                          value={address}
                          onChange={(event) => {
                            setAddress(event.target.value);
                            if (errors.address) setErrors((prev) => ({ ...prev, address: "" }));
                          }}
                          required
                        />
                        {errors.address ? <small className="text-danger">{errors.address}</small> : null}
                      </div>
                      <div className="form-group col-md-6">
                        <label>Cidade</label>
                        <input
                          className="form-control"
                          value={city}
                          onChange={(event) => {
                            setCity(event.target.value);
                            if (errors.city) setErrors((prev) => ({ ...prev, city: "" }));
                          }}
                          required
                        />
                        {errors.city ? <small className="text-danger">{errors.city}</small> : null}
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group col-md-6">
                        <label>Concelho</label>
                        <input className="form-control" value={council} onChange={(event) => setCouncil(event.target.value)} />
                      </div>
                      <div className="form-group col-md-6">
                        <label>Distrito</label>
                        <input className="form-control" value={district} onChange={(event) => setDistrict(event.target.value)} />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group col-md-6">
                        <label>Latitude</label>
                      <input
                        className="form-control"
                        value={latitude}
                        onChange={(event) => setLatitude(sanitizeDecimal(event.target.value))}
                        inputMode="decimal"
                      />
                      </div>
                      <div className="form-group col-md-6">
                        <label>Longitude</label>
                      <input
                        className="form-control"
                        value={longitude}
                        onChange={(event) => setLongitude(sanitizeDecimal(event.target.value))}
                        inputMode="decimal"
                      />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="card card-default mb-4">
                  <div className="card-header">Descrição</div>
                  <div className="card-body">
                    <div className="form-group">
                      <label>Descrição do imóvel</label>
                      <textarea
                        className="form-control"
                        rows={6}
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                        placeholder="Detalhe acabamentos, pontos de interesse e diferenciais do imóvel."
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-xl-4">
                <div className="card card-default mb-4">
                  <div className="card-header">Fotos</div>
                  <div className="card-body">
                    <label className="w-100">
                      <div
                        className="border rounded d-flex flex-column align-items-center justify-content-center p-4 text-muted"
                        style={{ minHeight: 200, background: "#f8f9fa", cursor: "pointer", position: "relative" }}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={handleDrop}
                      >
                        <strong className="mb-2">Arraste as imagens aqui</strong>
                        <span>ou clique para selecionar</span>
                        <small className="mt-2">JPG, PNG ou WebP (até 20)</small>
                      <input
                        key={inputVersion}
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={(event) => addFiles(event.target.files)}
                        required
                        style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }}
                      />
                      </div>
                    </label>
                    {previewUrls.length ? (
                      <div className="mt-3" style={{ maxHeight: 240, overflowY: "auto" }}>
                        <div className="row">
                        {previewUrls.map((url) => (
                          <div key={url} className="col-6 mb-3">
                            <div className="position-relative">
                              <div style={{ height: 140, background: "#f1f3f5" }} className="rounded overflow-hidden">
                                <img
                                  src={url}
                                  alt="Preview"
                                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                                  onError={(event) => {
                                    (event.currentTarget as HTMLImageElement).src = "/admin/img/dummy.png";
                                  }}
                                />
                              </div>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm rounded-circle position-absolute"
                                style={{ top: 6, right: 6 }}
                                aria-label="Remover imagem"
                                onClick={() => removePhoto(url)}
                              >
                                <em className="fa fa-times" />
                              </button>
                            </div>
                          </div>
                        ))}
                        </div>
                      </div>
                    ) : null}
                    {errors.photos ? <small className="text-danger d-block mt-2">{errors.photos}</small> : null}
                    {uploadingPhotos ? (
                      <small className="text-muted d-block mt-2">Enviando fotos...</small>
                    ) : null}
                    {gptSignalsLoading ? (
                      <small className="text-muted d-block mt-2">Carregando sinais GPT...</small>
                    ) : null}
                    {gptSignalsError ? (
                      <small className="text-danger d-block mt-2">{gptSignalsError}</small>
                    ) : null}
                    {!gptSignalsLoading && !gptSignalsError ? (
                      gptSignals ? (
                        <pre
                          className="bg-light border rounded p-2 small mt-2"
                          style={{ maxHeight: 180, overflow: "auto" }}
                        >
                          {JSON.stringify(gptSignals, null, 2)}
                        </pre>
                      ) : (
                        <small className="text-muted d-block mt-2">
                          Sinais GPT: aguardando análise.
                        </small>
                      )
                    ) : null}
                  </div>
                </div>

                <div className="card card-default mb-4">
                  <div className="card-header">Custos e taxas</div>
                  <div className="card-body">
                    <div className="form-group">
                      <label>Condomínio</label>
                      <input
                        className="form-control"
                        value={condoFee}
                        onChange={(event) => setCondoFee(formatCurrencyInput(event.target.value))}
                        inputMode="numeric"
                        placeholder="ex: 120"
                      />
                    </div>
                    <div className="form-group">
                      <label>IMI</label>
                      <input
                        className="form-control"
                        value={imi}
                        onChange={(event) => setImi(formatCurrencyInput(event.target.value))}
                        inputMode="numeric"
                        placeholder="ex: 250"
                      />
                    </div>
                  </div>
                </div>

                <div className="card card-default mb-4">
                  <div className="card-header">Diferenciais</div>
                  <div className="card-body">
                    {["Varanda", "Elevador", "Garagem", "Piscina", "Mobilado", "Vista mar"].map((item) => (
                      <div className="custom-control custom-checkbox" key={item}>
                        <input
                          className="custom-control-input"
                          id={`feature-${item}`}
                          type="checkbox"
                          checked={selectedFeatureSet.has(normalizeFeature(item))}
                          onChange={() => toggleFeature(item)}
                        />
                        <label className="custom-control-label" htmlFor={`feature-${item}`}>
                          {item}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card card-default">
                  <div className="card-body">
                    <button className="btn btn-primary btn-block" type="button" onClick={handleUpdate} disabled={saving}>
                      Salvar alterações
                    </button>
                    <button className="btn btn-outline-secondary btn-block" type="button" onClick={() => setShowPreview(true)}>
                      Pré-visualizar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {showPreview ? (
        <>
          <div className="modal d-block" role="dialog">
            <div className="modal-dialog modal-lg" role="document">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Pré-visualização do anúncio</h5>
                  <button type="button" className="close" onClick={() => setShowPreview(false)}>
                    <span>&times;</span>
                  </button>
                </div>
                <div className="modal-body">
                  <div className="row">
                    <div className="col-md-6">
                      <div className="mb-3">
                        <div className="text-muted text-uppercase small">Título</div>
                        <div className="h5 mb-0">{title || "Sem título"}</div>
                        <div className="text-muted">
                          {propertyType} · {offerType}
                        </div>
                      </div>
                      <div className="mb-3">
                        <div className="text-muted text-uppercase small">Preço</div>
                        <div className="h5 mb-0">{price || "—"}</div>
                      </div>
                      <div className="mb-3">
                        <div className="text-muted text-uppercase small">Localização</div>
                        <div>{address || "—"}</div>
                        <div className="text-muted">
                          {[city, council, district].filter(Boolean).join(" • ") || "—"}
                        </div>
                      </div>
                      <div className="mb-3">
                        <div className="text-muted text-uppercase small">Detalhes</div>
                        <div>
                          {rooms || "0"} quartos · {baths || "0"} banhos · {area || "0"} m²
                        </div>
                        <div className="text-muted">
                          {yearBuilt ? `Ano ${yearBuilt}` : "Ano —"} · {floor ? `Piso ${floor}` : "Piso —"}
                        </div>
                      </div>
                      <div className="mb-3">
                        <div className="text-muted text-uppercase small">Descrição</div>
                        <div className="text-muted">{description || "Sem descrição"}</div>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="text-muted text-uppercase small mb-2">Fotos</div>
                      {previewUrls.length ? (
                        <div className="row">
                          {previewUrls.slice(0, 4).map((url) => (
                            <div key={url} className="col-6 mb-3">
                              <div style={{ height: 120 }} className="rounded overflow-hidden bg-light">
                                <img
                                  src={url}
                                  alt="Foto"
                                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-muted">Sem fotos adicionadas.</div>
                      )}
                      {features.length ? (
                        <div className="mt-3">
                          <div className="text-muted text-uppercase small mb-2">Diferenciais</div>
                          <div className="d-flex flex-wrap gap-2">
                            {features.map((feature) => (
                              <span key={feature} className="badge badge-info mr-2 mb-2">
                                {feature}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowPreview(false)}>
                    Fechar
                  </button>
                  <button type="button" className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                    Salvar alterações
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-backdrop show" />
        </>
      ) : null}
    </div>
  );
}
