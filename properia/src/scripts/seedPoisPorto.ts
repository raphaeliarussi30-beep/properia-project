import "dotenv/config";

import { prisma } from "@/lib/prisma";
import { generateEmbedding } from "@/services/embeddingsService";

const OVERPASS_URL =
  process.env.OVERPASS_URL ?? "https://overpass-api.de/api/interpreter";
const BBOX = (process.env.POI_BBOX ?? "41.09,-8.75,41.2,-8.55")
  .split(",")
  .map((value) => Number.parseFloat(value.trim()));

const MAX_POIS = Number.parseInt(process.env.POI_MAX ?? "1200", 10);
const SKIP_EMBEDDING = ["1", "true", "yes", "sim"].includes(
  (process.env.POI_SKIP_EMBEDDING ?? "").toLowerCase()
);

if (BBOX.length !== 4 || BBOX.some((value) => Number.isNaN(value))) {
  throw new Error(
    "POI_BBOX invalido. Use: south,west,north,east (ex: 41.09,-8.75,41.2,-8.55)."
  );
}

const [south, west, north, east] = BBOX;

type OverpassElement = {
  id: number;
  lat?: number;
  lon?: number;
  tags?: Record<string, string>;
};

type PoiInput = {
  name: string;
  category: string;
  tags: string[];
  brand?: string;
  description?: string;
  latitude: number;
  longitude: number;
};

const buildOverpassQuery = () => `
[out:json][timeout:50];
(
  node[amenity~"school|kindergarten|university|college|restaurant|cafe|bar|pub|nightclub|fast_food"](${south},${west},${north},${east});
  node[amenity~"pharmacy|hospital|clinic|doctors|dentist|cinema|theatre"](${south},${west},${north},${east});
  node[shop~"supermarket|convenience|grocery|mall|department_store|clothes|shoes|boutique|fashion|jewelry|electronics|computer|games|toy|sports|pharmacy|bakery"](${south},${west},${north},${east});
  node[leisure~"park|garden|sports_centre|fitness_centre|stadium|playground"](${south},${west},${north},${east});
  node[railway~"station|subway_entrance"](${south},${west},${north},${east});
  node[public_transport~"station|stop_position"](${south},${west},${north},${east});
);
out body;
`;

const resolveCategory = (tags: Record<string, string>) => {
  const amenity = tags.amenity;
  const shop = tags.shop;
  const leisure = tags.leisure;
  const railway = tags.railway;
  const publicTransport = tags.public_transport;
  const subway = tags.subway;

  if (
    railway === "station" ||
    railway === "subway_entrance" ||
    publicTransport === "station" ||
    publicTransport === "stop_position" ||
    subway === "yes"
  ) {
    return "metro";
  }
  if (
    amenity === "school" ||
    amenity === "kindergarten" ||
    amenity === "university" ||
    amenity === "college"
  ) {
    return "school";
  }
  if (shop === "supermarket" || shop === "grocery" || shop === "convenience") {
    return "supermarket";
  }
  if (shop === "mall" || shop === "department_store") {
    return "shopping";
  }
  if (shop === "pharmacy" || amenity === "pharmacy") {
    return "pharmacy";
  }
  if (
    shop === "clothes" ||
    shop === "shoes" ||
    shop === "boutique" ||
    shop === "fashion" ||
    shop === "jewelry" ||
    shop === "electronics" ||
    shop === "computer" ||
    shop === "games" ||
    shop === "toy" ||
    shop === "sports" ||
    shop === "bakery"
  ) {
    return "retail";
  }
  if (
    amenity === "hospital" ||
    amenity === "clinic" ||
    amenity === "doctors" ||
    amenity === "dentist"
  ) {
    return "health";
  }
  if (amenity === "cinema" || amenity === "theatre") {
    return "entertainment";
  }
  if (
    leisure === "sports_centre" ||
    leisure === "fitness_centre" ||
    leisure === "stadium"
  ) {
    return "gym";
  }
  if (leisure === "playground") {
    return "playground";
  }
  if (leisure === "park" || leisure === "garden" || tags.landuse === "grass") {
    return "park";
  }
  if (amenity === "nightclub") {
    return "nightlife";
  }
  if (amenity === "bar" || amenity === "pub" || amenity === "biergarten") {
    return "bar";
  }
  if (amenity === "restaurant" || amenity === "cafe" || amenity === "fast_food") {
    return "restaurant";
  }
  return null;
};

const toTagList = (tags: Record<string, string>) =>
  Object.entries(tags).map(([key, value]) => `${key}=${value}`);

const fetchPois = async () => {
  const response = await fetch(OVERPASS_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: buildOverpassQuery(),
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`overpass_error: ${text.slice(0, 200)}`);
  }
  const data = (await response.json()) as { elements?: OverpassElement[] };
  return Array.isArray(data.elements) ? data.elements : [];
};

const loadExistingKeys = async () => {
  const rows = await prisma.$queryRawUnsafe<
    Array<{ name: string; latitude: number; longitude: number; category: string }>
  >(
    `
      SELECT name, latitude, longitude, category
      FROM poi
      WHERE latitude BETWEEN $1 AND $2
        AND longitude BETWEEN $3 AND $4
    `,
    south,
    north,
    west,
    east
  );
  const set = new Set<string>();
  rows.forEach((row) => {
    set.add(`${row.category}|${row.name}|${row.latitude}|${row.longitude}`);
  });
  return set;
};

const insertPoi = async (poi: PoiInput) => {
  if (SKIP_EMBEDDING) {
    await prisma.$executeRawUnsafe(
      `
        INSERT INTO poi
          (id, name, category, tags, brand, description, latitude, longitude, geom, embedding)
        VALUES
          (gen_random_uuid()::text, $1, $2, $3, $4, $5, $6, $7,
           ST_SetSRID(ST_MakePoint($7, $6), 4326)::geography,
           ARRAY_FILL(0::float4, ARRAY[768])::vector)
      `,
      poi.name,
      poi.category,
      poi.tags,
      poi.brand ?? null,
      poi.description ?? null,
      poi.latitude,
      poi.longitude
    );
    return;
  }

  const embedding = await generateEmbedding(
    `${poi.name}. Categoria: ${poi.category}. Tags: ${poi.tags.join(", ")}`
  );
  const vectorLiteral = `[${embedding.join(",")}]`;

  await prisma.$executeRawUnsafe(
    `
      INSERT INTO poi
        (id, name, category, tags, brand, description, latitude, longitude, geom, embedding)
      VALUES
        (gen_random_uuid()::text, $1, $2, $3, $4, $5, $6, $7,
         ST_SetSRID(ST_MakePoint($7, $6), 4326)::geography,
         $8::vector)
    `,
    poi.name,
    poi.category,
    poi.tags,
    poi.brand ?? null,
    poi.description ?? null,
    poi.latitude,
    poi.longitude,
    vectorLiteral
  );
};

const main = async () => {
  console.log("Buscando POIs de Porto via Overpass...");
  const elements = await fetchPois();
  const existing = await loadExistingKeys();

  const pois: PoiInput[] = [];
  for (const element of elements) {
    if (!element.tags || element.lat === undefined || element.lon === undefined) {
      continue;
    }
    const category = resolveCategory(element.tags);
    if (!category) continue;

    const name =
      element.tags.name ||
      element.tags.brand ||
      element.tags.operator ||
      `${category} ${element.id}`;

    const key = `${category}|${name}|${element.lat}|${element.lon}`;
    if (existing.has(key)) continue;

    pois.push({
      name,
      category,
      tags: toTagList(element.tags),
      brand: element.tags.brand || element.tags.operator,
      description: element.tags.description || element.tags.note,
      latitude: element.lat,
      longitude: element.lon,
    });
  }

  const limited = pois.slice(0, MAX_POIS);
  console.log(`Inserindo ${limited.length} POIs...`);

  for (const poi of limited) {
    await insertPoi(poi);
  }

  console.log("POIs inseridos com sucesso.");
};

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
