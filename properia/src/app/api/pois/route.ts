import { NextResponse } from "next/server";
import { mapPoiCategoryFromTags, resolvePoiCategory } from "@/lib/pois/categoryMapper";

type RawPoi = {
  osmId: number;
  osmType: string;
  osmRef: string;
  name: string;
  tags: Record<string, string>;
  distance: number;
  lat: number;
  lng: number;
  sourceCategory: string | null;
  mappedCategory: string | null;
};

type OverpassElement = {
  type?: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

type OverpassResponse = {
  elements: OverpassElement[];
};

type PoiSummary = {
  v: 1;
  mt: number;
  sc: number;
  sp: number;
  ph: number;
  gy: number;
  hs: number;
  bs: number;
  cr: number;
  cm: number;
  hw: number;
  pk1: number;
  rs1: number;
  br1: number;
  nt1: number;
};

const OSM_CATEGORY_FILTERS: Record<string, string[]> = {
  amenity: [
    "restaurant",
    "fast_food",
    "cafe",
    "bar",
    "pub",
    "food_court",
    "hospital",
    "clinic",
    "doctors",
    "dentist",
    "pharmacy",
    "school",
    "kindergarten",
    "college",
    "university",
    "library",
    "bus_station",
    "parking",
    "bicycle_parking",
    "taxi",
    "bank",
    "atm",
    "police",
    "fire_station",
    "post_office",
    "townhall",
    "courthouse",
    "place_of_worship",
    "community_centre",
    "marketplace",
  ],
  shop: [
    "supermarket",
    "convenience",
    "mall",
    "clothes",
    "bakery",
    "butcher",
    "pharmacy",
    "hardware",
    "furniture",
    "electronics",
    "car",
    "bicycle",
    "shoes",
    "jewelry",
    "books",
    "sports",
    "beauty",
    "hairdresser",
  ],
  leisure: [
    "park",
    "garden",
    "playground",
    "sports_centre",
    "fitness_centre",
    "stadium",
    "swimming_pool",
    "marina",
    "pitch",
    "track",
  ],
  natural: ["wood", "water", "beach", "coastline", "grassland", "tree", "scrub", "wetland"],
  tourism: ["hotel", "hostel", "guest_house", "museum", "attraction", "artwork", "viewpoint", "zoo", "theme_park"],
  railway: ["station", "halt", "tram_stop", "subway_entrance", "light_rail"],
  highway: [
    "bus_stop",
    "primary",
    "secondary",
    "tertiary",
    "residential",
    "living_street",
    "motorway",
    "motorway_link",
    "cycleway",
    "footway",
  ],
  public_transport: ["platform", "stop_position"],
  building: ["apartments", "house", "residential", "commercial", "retail", "industrial", "office", "school", "hospital", "hotel", "garage"],
  landuse: ["residential", "commercial", "industrial", "retail", "forest", "grass", "cemetery", "farmland", "recreation_ground"],
  aeroway: ["aerodrome", "helipad"],
  boundary: ["administrative", "political"],
};

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const radius = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return radius * c * 1000;
}

function detectSourceCategory(tags: Record<string, string>) {
  for (const [key, values] of Object.entries(OSM_CATEGORY_FILTERS)) {
    const value = tags[key];
    if (value && values.includes(value)) {
      return `${key}:${value}`;
    }
  }
  return null;
}

function reducePois(rawPois: RawPoi[]): PoiSummary {
  let mt = 99999;
  let sc = 99999;
  let sp = 99999;
  let ph = 99999;
  let gy = 99999;
  let hs = 99999;
  let bs = 99999;
  let cr = 99999;
  let cm = 99999;
  let hw = 99999;
  let pk1 = 0;
  let rs1 = 0;
  let br1 = 0;
  let nt1 = 0;

  rawPois.forEach((poi) => {
    const category = poi.mappedCategory;
    const distance = Math.round(poi.distance);
    if (category === "metro") mt = Math.min(mt, distance);
    if (category === "school") sc = Math.min(sc, distance);
    if (category === "creche") cr = Math.min(cr, distance);
    if (category === "supermarket") sp = Math.min(sp, distance);
    if (category === "pharmacy") ph = Math.min(ph, distance);
    if (category === "gym") gy = Math.min(gy, distance);
    if (category === "health") hs = Math.min(hs, distance);
    if (category === "bus") bs = Math.min(bs, distance);
    if (category === "retail" || category === "shopping") cm = Math.min(cm, distance);
    if (category === "highway") hw = Math.min(hw, distance);
    if (category === "park" && distance <= 1000) pk1 += 1;
    if (category === "restaurant" && distance <= 1000) rs1 += 1;
    if (category === "bar" && distance <= 1000) br1 += 1;
    if (category === "nightlife" && distance <= 1000) nt1 += 1;
  });

  return { v: 1, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, br1, nt1 };
}

function buildOverpassQuery(lat: number, lng: number, radius: number) {
  const clauses = Object.entries(OSM_CATEGORY_FILTERS)
    .map(([key, values]) => `nwr(around:${radius},${lat},${lng})[${key}~"${values.join("|")}"];`)
    .join("\n      ");
  return `
    [out:json];
    (
      ${clauses}
    );
    out center 500;
  `;
}

const EMPTY_SUMMARY: PoiSummary = {
  v: 1,
  mt: 99999,
  sc: 99999,
  sp: 99999,
  ph: 99999,
  gy: 99999,
  hs: 99999,
  bs: 99999,
  cr: 99999,
  cm: 99999,
  hw: 99999,
  pk1: 0,
  rs1: 0,
  br1: 0,
  nt1: 0,
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  const debug = searchParams.get("debug") === "true";
  const includeRaw = searchParams.get("includeRaw") === "true";
  const radiusParam = Number(searchParams.get("radius") ?? "1000");
  const radius = Number.isFinite(radiusParam) && radiusParam > 0 ? Math.round(radiusParam) : 1000;

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    if (debug || includeRaw) return NextResponse.json({ summary: EMPTY_SUMMARY, pois: [] });
    return NextResponse.json(EMPTY_SUMMARY);
  }

  const query = buildOverpassQuery(lat, lng, radius);
  const overpassUrls = [
    process.env.OVERPASS_URL ?? "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
  ];

  let data: OverpassResponse | null = null;

  for (const url of overpassUrls) {
    try {
      const response = await fetch(url, { method: "POST", body: query });
      if (!response.ok) continue;
      data = (await response.json()) as OverpassResponse;
      break;
    } catch {
      // try next endpoint
    }
  }

  if (!data) {
    if (debug || includeRaw) return NextResponse.json({ summary: EMPTY_SUMMARY, pois: [] });
    return NextResponse.json(EMPTY_SUMMARY);
  }

  const rawPois: RawPoi[] = data.elements
    .map((element) => {
      const point = element.center ?? { lat: element.lat, lon: element.lon };
      if (!point.lat || !point.lon) return null;
      const tags = element.tags ?? {};
      const name = tags.name ?? "Ponto de interesse";
      const sourceCategory = detectSourceCategory(tags);
      const mappedCategory = resolvePoiCategory({
        type: mapPoiCategoryFromTags(tags),
        sourceCategory,
        tags,
      });
      return {
        osmId: element.id,
        osmType: element.type ?? "node",
        osmRef: `${element.type ?? "node"}:${element.id}`,
        name,
        tags,
        distance: haversineDistance(lat, lng, point.lat, point.lon),
        lat: point.lat,
        lng: point.lon,
        sourceCategory,
        mappedCategory: mappedCategory === "other" ? null : mappedCategory,
      } satisfies RawPoi;
    })
    .filter((poi): poi is RawPoi => poi !== null)
    .sort((a, b) => a.distance - b.distance);

  const summary = reducePois(rawPois);
  if (debug || includeRaw) {
    return NextResponse.json({
      summary,
      pois: rawPois.map((poi) => ({
        osmId: poi.osmId,
        osmType: poi.osmType,
        osmRef: poi.osmRef,
        name: poi.name,
        type: resolvePoiCategory({
          type: poi.mappedCategory,
          sourceCategory: poi.sourceCategory,
          tags: poi.tags,
        }),
        sourceCategory: poi.sourceCategory,
        distance: Math.round(poi.distance),
        lat: poi.lat,
        lng: poi.lng,
        tags: poi.tags,
      })),
    });
  }
  return NextResponse.json(summary);
}
