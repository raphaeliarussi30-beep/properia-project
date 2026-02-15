type PoiCategory =
  | "school"
  | "creche"
  | "playground"
  | "supermarket"
  | "pharmacy"
  | "health"
  | "bus"
  | "nightlife"
  | "bar"
  | "entertainment"
  | "gym"
  | "shopping"
  | "retail"
  | "highway"
  | "restaurant"
  | "park"
  | "metro";

const SUPERMARKET_BRANDS = ["lidl", "mercadona", "pingo doce", "continente", "spar"];

const toLower = (value?: string | null) => (value ?? "").toLowerCase();

const isKnownSupermarket = (tags: Record<string, string>) => {
  const brand = toLower(tags.brand);
  const operator = toLower(tags.operator);
  const name = toLower(tags.name);
  return (
    SUPERMARKET_BRANDS.some((needle) => brand.includes(needle)) ||
    SUPERMARKET_BRANDS.some((needle) => operator.includes(needle)) ||
    SUPERMARKET_BRANDS.some((needle) => name.includes(needle)) ||
    operator.includes("sonae")
  );
};

export function mapPoiCategoryFromTags(tags: Record<string, string>): PoiCategory | null {
  const amenity = toLower(tags.amenity);
  const railway = toLower(tags.railway);
  const publicTransport = toLower(tags.public_transport);
  const shop = toLower(tags.shop);
  const leisure = toLower(tags.leisure);
  const landuse = toLower(tags.landuse);
  const natural = toLower(tags.natural);
  const highway = toLower(tags.highway);
  const sport = toLower(tags.sport);
  const tourism = toLower(tags.tourism);
  const building = toLower(tags.building);

  if (amenity === "school" || amenity === "kindergarten" || amenity === "college" || amenity === "university") return "school";
  if (amenity === "childcare") return "creche";

  if (
    amenity === "supermarket" ||
    amenity === "marketplace" ||
    shop === "supermarket" ||
    shop === "grocery" ||
    shop === "convenience" ||
    shop === "market" ||
    isKnownSupermarket(tags)
  ) return "supermarket";

  if (amenity === "pharmacy" || shop === "pharmacy") return "pharmacy";
  if (amenity === "hospital" || amenity === "clinic" || amenity === "doctors" || amenity === "dentist" || amenity === "medical_centre") return "health";
  if (amenity === "bus_station" || highway === "bus_stop") return "bus";

  if (amenity === "nightclub") return "nightlife";
  if (amenity === "bar" || amenity === "pub" || amenity === "biergarten") return "bar";

  if (leisure === "fitness_centre" || amenity === "gym" || sport === "fitness") return "gym";

  if (shop === "mall" || shop === "department_store") return "shopping";
  if (shop && shop !== "supermarket" && shop !== "convenience" && shop !== "pharmacy") return "retail";

  if (highway === "motorway" || highway === "motorway_link" || highway === "trunk" || highway === "trunk_link" || highway === "primary") return "highway";

  if (amenity === "restaurant" || amenity === "cafe" || amenity === "fast_food" || amenity === "food_court") return "restaurant";
  if (amenity === "cinema" || amenity === "theatre") return "entertainment";
  if (leisure === "playground") return "playground";

  if (
    leisure === "park" ||
    leisure === "garden" ||
    landuse === "forest" ||
    landuse === "grass" ||
    landuse === "meadow" ||
    landuse === "village_green" ||
    landuse === "recreation_ground" ||
    natural === "wood" ||
    natural === "grassland" ||
    natural === "scrub" ||
    natural === "wetland"
  ) return "park";

  if (
    railway === "station" ||
    railway === "subway_entrance" ||
    railway === "halt" ||
    railway === "tram_stop" ||
    railway === "light_rail" ||
    publicTransport === "station" ||
    publicTransport === "platform" ||
    publicTransport === "stop_position" ||
    tags.station === "subway"
  ) return "metro";

  if (tourism === "museum" || tourism === "attraction" || tourism === "viewpoint" || tourism === "theme_park") return "entertainment";
  if (building === "garage") return "highway";

  return null;
}

export function mapPoiCategoryFromSourceCategory(sourceCategory: string | null): PoiCategory | null {
  if (!sourceCategory) return null;
  const normalized = sourceCategory.toLowerCase();

  if (normalized.startsWith("amenity:")) {
    const amenityValue = normalized.slice("amenity:".length);
    if (["school", "kindergarten", "college", "university", "library"].includes(amenityValue)) return "school";
    if (amenityValue === "childcare") return "creche";
    if (["hospital", "clinic", "doctors", "dentist", "medical_centre"].includes(amenityValue)) return "health";
    if (amenityValue === "pharmacy") return "pharmacy";
    if (["restaurant", "cafe", "fast_food", "food_court"].includes(amenityValue)) return "restaurant";
    if (["bar", "pub", "biergarten"].includes(amenityValue)) return "bar";
    if (amenityValue === "nightclub") return "nightlife";
    if (["cinema", "theatre"].includes(amenityValue)) return "entertainment";
    if (["supermarket", "marketplace"].includes(amenityValue)) return "supermarket";
    if (amenityValue === "bus_station") return "bus";
    if (amenityValue === "parking") return "highway";
  }

  if (normalized.startsWith("shop:")) {
    const shopValue = normalized.slice("shop:".length);
    if (shopValue === "supermarket" || shopValue === "convenience") return "supermarket";
    if (shopValue === "pharmacy") return "pharmacy";
    if (shopValue === "mall" || shopValue === "department_store") return "shopping";
    return "retail";
  }

  if (normalized.startsWith("leisure:")) {
    const leisureValue = normalized.slice("leisure:".length);
    if (["park", "garden"].includes(leisureValue)) return "park";
    if (leisureValue === "playground") return "playground";
    if (["fitness_centre", "sports_centre", "stadium", "pitch", "track", "swimming_pool"].includes(leisureValue)) return "gym";
  }

  if (normalized.startsWith("natural:")) {
    const naturalValue = normalized.slice("natural:".length);
    if (["wood", "water", "beach", "coastline", "grassland", "tree", "scrub", "wetland"].includes(naturalValue)) return "park";
  }

  if (normalized.startsWith("tourism:")) {
    const tourismValue = normalized.slice("tourism:".length);
    if (["museum", "attraction", "viewpoint", "theme_park"].includes(tourismValue)) {
      return "entertainment";
    }
  }

  if (normalized.startsWith("railway:")) return "metro";
  if (normalized.startsWith("public_transport:")) return "metro";

  if (normalized.startsWith("highway:")) {
    const highwayValue = normalized.slice("highway:".length);
    if (highwayValue === "bus_stop") return "bus";
    if (["motorway", "motorway_link", "primary", "secondary", "tertiary"].includes(highwayValue)) return "highway";
  }

  return null;
}

export function resolvePoiCategory(input: {
  type?: string | null;
  sourceCategory?: string | null;
  tags?: Record<string, string> | null;
}): PoiCategory | "other" {
  const type = toLower(input.type);
  const tags = input.tags ?? {};

  if (type && type !== "other") {
    const normalizedType = type === "nightclub" ? "nightlife" : type;
    if ([
      "school",
      "creche",
      "playground",
      "supermarket",
      "pharmacy",
      "health",
      "bus",
      "nightlife",
      "bar",
      "entertainment",
      "gym",
      "shopping",
      "retail",
      "highway",
      "restaurant",
      "park",
      "metro",
    ].includes(normalizedType)) {
      return normalizedType as PoiCategory;
    }
  }

  return (
    mapPoiCategoryFromTags(tags) ??
    mapPoiCategoryFromSourceCategory(input.sourceCategory ?? null) ??
    "other"
  );
}
