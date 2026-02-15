package com.properia.search.interfaces.rest.search;

import com.properia.search.interfaces.rest.search.dto.SearchConstraintsDto;
import com.properia.search.interfaces.rest.search.dto.SearchListingsRequest;
import com.properia.search.interfaces.rest.search.dto.SearchRuleDto;
import java.math.BigDecimal;
import java.sql.Array;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class ListingSearchController {
  private static final double REQUIRED_FEATURE_HIT_BONUS = 12.0;
  private static final double REQUIRED_FEATURE_MISS_PENALTY = 18.0;

  private final JdbcTemplate jdbcTemplate;

  @PostMapping("/listings")
  public Map<String, Object> search(@RequestBody SearchListingsRequest request) {
    String queryId =
        request.queryId() == null || request.queryId().isBlank()
            ? UUID.randomUUID().toString()
            : request.queryId();
    SearchConstraintsDto constraints = request.constraints();
    int totalDbRows = countAllListings();
    List<ListingRow> dbRows = fetchListings(constraints);
    Map<String, Map<String, List<PoiMatch>>> poiByListing =
        loadPoiByListing(dbRows.stream().map(ListingRow::id).toList());

    List<ScoredListing> ranked =
        dbRows.stream()
            .map(row -> score(row, request, poiByListing.getOrDefault(row.id(), Map.of())))
            .sorted(scoreComparator())
            .toList();

    int page = request.page();
    int limit = request.limit();
    int fromIndex = Math.max(0, (page - 1) * limit);
    int toIndex = Math.min(ranked.size(), fromIndex + limit);
    List<ScoredListing> pageItems = fromIndex >= ranked.size() ? List.of() : ranked.subList(fromIndex, toIndex);

    List<Map<String, Object>> results = new ArrayList<>();
    for (ScoredListing scored : pageItems) {
      Map<String, List<PoiMatch>> poiByCategory =
          poiByListing.getOrDefault(scored.row().id(), Map.of());
      results.add(toResult(scored, poiByCategory));
    }

    Map<String, Object> response = new LinkedHashMap<>();
    response.put("intent", toIntentEcho(request));
    response.put("promptIntent", null);
    response.put("summary", null);
    response.put("parsedFilters", null);
    response.put("mode", "hard");
    response.put("results", results);
    response.put("domain", "real_estate");
    response.put("blocked", false);
    response.put("needsClarification", false);
    response.put("language", "pt");
    response.put("normalizedQuery", request.normalizedQuery());
    Map<String, Object> debug = new LinkedHashMap<>();
    debug.put("source", "spring_listing_search_v1");
    debug.put("queryId", queryId);
    debug.put("totalDbRows", totalDbRows);
    debug.put("totalAfterHardFilters", dbRows.size());
    debug.put("returned", pageItems.size());
    debug.put(
        "ruleCounts",
        Map.of(
            "must", request.must().size(),
            "should", request.should().size(),
            "avoid", request.avoid().size(),
            "requiredFeatures", request.requiredPropertyFeatures().size(),
            "preferredFeatures", request.preferredPropertyFeatures().size(),
            "avoidedFeatures", request.avoidedPropertyFeatures().size()));
    debug.put(
        "reasonStatsPage",
        Map.of(
            "mustCount", countReasonsByPrefix(pageItems, "MUST "),
            "shouldCount", countReasonsByPrefix(pageItems, "SHOULD "),
            "avoidHitCount", countReasonsByPrefix(pageItems, "AVOID hit "),
            "requiredFeatureHitCount", countReasonsByPrefix(pageItems, "REQUIRED_FEATURE hit "),
            "requiredFeatureMissCount", countReasonsByPrefix(pageItems, "REQUIRED_FEATURE miss ")));
    debug.put("topReasonSamples", buildTopReasonSamples(pageItems, 3));
    response.put("debugQuery", debug);
    response.put("needsFeedback", false);
    response.put("intentOptions", List.of());
    response.put("suggestedIntents", List.of());
    response.put("genericPrompt", false);
    response.put("outOfDomain", false);
    response.put("page", page);
    response.put("limit", limit);
    response.put("hasMore", toIndex < ranked.size());
    return response;
  }

  private int countReasonsByPrefix(List<ScoredListing> listings, String prefix) {
    int total = 0;
    for (ScoredListing listing : listings) {
      for (String reason : listing.reasons()) {
        if (reason != null && reason.startsWith(prefix)) {
          total += 1;
        }
      }
    }
    return total;
  }

  private List<Map<String, Object>> buildTopReasonSamples(List<ScoredListing> listings, int topN) {
    if (listings == null || listings.isEmpty()) {
      return List.of();
    }
    List<Map<String, Object>> out = new ArrayList<>();
    int limit = Math.min(topN, listings.size());
    for (int i = 0; i < limit; i++) {
      ScoredListing item = listings.get(i);
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("listingId", item.row().id());
      row.put("finalScore", item.finalScore());
      row.put("reasons", item.reasons());
      out.add(row);
    }
    return out;
  }

  private int countAllListings() {
    Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM \"Listing\"", Integer.class);
    return count == null ? 0 : count;
  }

  private List<ListingRow> fetchListings(SearchConstraintsDto constraints) {
    StringBuilder sql =
        new StringBuilder(
            """
            SELECT
              id::text AS id,
              title,
              COALESCE(location, '') AS location,
              COALESCE(address, '') AS address,
              COALESCE(description, '') AS description,
              price,
              COALESCE(status, '') AS status,
              COALESCE("offerType", '') AS offer_type,
              COALESCE("propertyType", '') AS property_type,
              COALESCE(rooms, 0) AS rooms,
              COALESCE(baths, 0) AS baths,
              COALESCE(area, 0) AS area,
              COALESCE(latitude, 0) AS latitude,
              COALESCE(longitude, 0) AS longitude,
              "createdAt" AS created_at,
              COALESCE(images, ARRAY[]::text[]) AS images,
              COALESCE(features, ARRAY[]::text[]) AS features,
              COALESCE(tags, ARRAY[]::text[]) AS tags
            FROM "Listing"
            WHERE 1=1
            """);

    List<Object> params = new ArrayList<>();

    String cityOrLocation = firstNonBlank(constraints.getCity(), constraints.getLocation());
    if (cityOrLocation != null) {
      sql.append(" AND LOWER(location) LIKE ?");
      params.add("%" + normalize(cityOrLocation) + "%");
    }

    if (constraints.getOfferType() != null && !constraints.getOfferType().isBlank()) {
      String normalizedOfferType = normalizeOfferType(constraints.getOfferType());
      if ("RENT".equals(normalizedOfferType)) {
        sql.append(" AND LOWER(\"offerType\") IN ('arrendamento', 'rent')");
      } else if ("BUY".equals(normalizedOfferType)) {
        sql.append(" AND LOWER(\"offerType\") IN ('venda', 'buy')");
      }
    }

    if (constraints.getPropertyType() != null && !constraints.getPropertyType().isBlank()) {
      sql.append(" AND LOWER(\"propertyType\") = ?");
      params.add(normalizePropertyType(constraints.getPropertyType()));
    }

    if (constraints.getPriceMin() != null) {
      sql.append(" AND price >= ?");
      params.add(BigDecimal.valueOf(constraints.getPriceMin()));
    }
    if (constraints.getPriceMax() != null) {
      sql.append(" AND price <= ?");
      params.add(BigDecimal.valueOf(constraints.getPriceMax()));
    }

    if (constraints.getRoomsMin() != null) {
      sql.append(" AND rooms >= ?");
      params.add(constraints.getRoomsMin());
    }
    if (constraints.getRoomsMax() != null) {
      sql.append(" AND rooms <= ?");
      params.add(constraints.getRoomsMax());
    }

    if (constraints.getBathsMin() != null) {
      sql.append(" AND baths >= ?");
      params.add(constraints.getBathsMin());
    }

    if (constraints.getAreaMin() != null) {
      sql.append(" AND area >= ?");
      params.add(constraints.getAreaMin());
    }
    if (constraints.getAreaMax() != null) {
      sql.append(" AND area <= ?");
      params.add(constraints.getAreaMax());
    }

    if (constraints.getStatus() != null && !constraints.getStatus().isBlank()) {
      sql.append(" AND LOWER(status) = ?");
      params.add(normalize(constraints.getStatus()));
    }

    return jdbcTemplate.query(sql.toString(), this::mapRow, params.toArray());
  }

  private ListingRow mapRow(ResultSet rs, int rowNum) throws SQLException {
    return new ListingRow(
        rs.getString("id"),
        rs.getString("title"),
        rs.getString("location"),
        rs.getString("address"),
        rs.getString("description"),
        rs.getBigDecimal("price"),
        rs.getString("status"),
        rs.getString("offer_type"),
        rs.getString("property_type"),
        rs.getInt("rooms"),
        rs.getInt("baths"),
        rs.getInt("area"),
        rs.getDouble("latitude"),
        rs.getDouble("longitude"),
        toInstant(rs.getObject("created_at")),
        toStringList(rs.getArray("images")),
        toStringList(rs.getArray("features")),
        toStringList(rs.getArray("tags")));
  }

  private Comparator<ScoredListing> scoreComparator() {
    return Comparator.comparingDouble(ScoredListing::finalScore)
        .reversed()
        .thenComparing((ScoredListing s) -> s.row().createdAt(), Comparator.nullsLast(Comparator.reverseOrder()));
  }

  private ScoredListing score(
      ListingRow row, SearchListingsRequest request, Map<String, List<PoiMatch>> poiByCategory) {
    double poiWeightedSum = 0.0;
    double poiWeightTotal = 0.0;
    double avoidPenalty = 0.0;
    double requiredFeatureBonus = 0.0;
    List<String> reasons = new ArrayList<>();

    for (SearchRuleDto rule : request.must()) {
      Integer distance = resolveRuleDistanceMeters(rule, poiByCategory);
      Integer count = resolveRuleCount(rule, poiByCategory);
      double score = scoreRule(rule, distance, count);
      int weight = safeWeight(rule.getWeight());
      poiWeightedSum += score * weight;
      poiWeightTotal += weight;

      if (score >= 80) {
        poiWeightedSum += 20.0 * weight;
      } else {
        avoidPenalty += (80.0 - score) * 0.25 * weight;
      }
      reasons.add("MUST " + safe(rule.getFeatureKey()) + " score=" + Math.round(score));
    }

    for (SearchRuleDto rule : request.should()) {
      Integer distance = resolveRuleDistanceMeters(rule, poiByCategory);
      Integer count = resolveRuleCount(rule, poiByCategory);
      double score = scoreRule(rule, distance, count);
      int weight = safeWeight(rule.getWeight());
      poiWeightedSum += score * weight;
      poiWeightTotal += weight;
      if (score > 0) {
        reasons.add("SHOULD " + safe(rule.getFeatureKey()) + " score=" + Math.round(score));
      }
    }

    for (SearchRuleDto rule : request.avoid()) {
      Integer distance = resolveRuleDistanceMeters(rule, poiByCategory);
      Integer count = resolveRuleCount(rule, poiByCategory);
      double score = scoreRule(rule, distance, count);
      int weight = safeWeight(rule.getWeight());
      if (score >= 70) {
        avoidPenalty += weight * 8.0;
        reasons.add("AVOID hit " + safe(rule.getFeatureKey()));
      }
    }

    String searchable = normalize(row.title() + " " + row.description() + " " + String.join(" ", row.features()) + " " + String.join(" ", row.tags()));
    double featureScore = computePreferredFeaturesScore(searchable, request.preferredPropertyFeatures());

    for (String feature : request.requiredPropertyFeatures()) {
      if (hasFeature(searchable, feature)) {
        requiredFeatureBonus += REQUIRED_FEATURE_HIT_BONUS;
        reasons.add("REQUIRED_FEATURE hit " + safe(feature));
      } else {
        avoidPenalty += REQUIRED_FEATURE_MISS_PENALTY;
        reasons.add("REQUIRED_FEATURE miss " + safe(feature));
      }
    }

    avoidPenalty += computeAvoidedFeaturePenalty(searchable, request.avoidedPropertyFeatures());

    double poiScore = poiWeightTotal > 0 ? (poiWeightedSum / poiWeightTotal) : 0.0;
    poiScore = clamp(poiScore, 0, 100);
    featureScore = clamp(featureScore, 0, 100);

    double finalScore = 0.7 * poiScore + 0.3 * featureScore + requiredFeatureBonus - avoidPenalty;
    finalScore = clamp(finalScore, 0, 100);

    String explanation = "Ranking: 70% proximidade + 30% features; penalidades de avoid/must aplicadas.";

    return new ScoredListing(row, (int) Math.round(finalScore), (int) Math.round(poiScore), (int) Math.round(featureScore), 0, explanation, reasons);
  }

  private Map<String, Object> toResult(ScoredListing scored, Map<String, List<PoiMatch>> poiByCategory) {
    Map<String, Object> row = new LinkedHashMap<>();
    row.put("listing", toListingPayload(scored.row(), scored.finalScore(), poiByCategory));
    row.put("matchScore", scored.finalScore());
    row.put("semanticScore", scored.poiScore());
    row.put("vectorScore", null);
    row.put("hardScore", scored.hardScore());
    row.put("intentMatchScore", scored.featureScore());
    row.put("poiSemanticScore", scored.poiScore());
    row.put("poiMatches", toPoiMatchLabels(poiByCategory));
    row.put("poiMatchesByCategory", toPoiMatchesByCategoryPayload(poiByCategory));
    row.put("reasons", scored.reasons());
    row.put("explanationLabel", "Ranking por regras");
    row.put("explanationDetail", scored.explanation());
    return row;
  }

  private Map<String, Object> toListingPayload(
      ListingRow listing, int score, Map<String, List<PoiMatch>> poiByCategory) {
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("id", listing.id());
    out.put("slug", null);
    out.put("advertiserId", null);
    out.put("title", safe(listing.title()));
    out.put("location", safe(listing.location()));
    out.put("address", safe(listing.address()));
    out.put("price", listing.price() == null ? "0" : listing.price().stripTrailingZeros().toPlainString());
    out.put("status", safe(listing.status()));
    out.put("offerType", safe(listing.offerType()));
    out.put("featured", false);
    out.put("matchScore", score);
    out.put("semanticScore", 0);
    out.put("hardScore", 0);
    out.put("reasons", List.of());
    out.put("explanationLabel", "Ranking por regras");
    out.put("explanationDetail", "");
    out.put("isFavorited", false);
    out.put("viewCount", 0);
    out.put("propertyType", blankToNull(listing.propertyType()));
    out.put("floor", null);
    out.put("details", "");
    out.put("description", safe(listing.description()));
    out.put("aiEmbeddingText", null);
    out.put("images", listing.images());
    out.put("tags", listing.tags());
    out.put("features", listing.features());
    out.put("coordinates", List.of(listing.longitude(), listing.latitude()));
    out.put("condoFee", null);
    out.put("imi", null);
    out.put("energy", null);
    out.put("yearBuilt", null);
    out.put("agent", null);
    out.put("availability", null);
    out.put("organization", null);
    out.put("priceHistory", List.of());
    out.put("signals", null);
    out.put("poiSummary", null);
    out.put("poiMatches", toPoiMatchLabels(poiByCategory));
    out.put("poiMatchesByCategory", toPoiMatchesByCategoryPayload(poiByCategory));
    out.put("coverage", null);
    out.put("createdAt", listing.createdAt() == null ? null : listing.createdAt().toString());
    return out;
  }

  private Map<String, Map<String, List<PoiMatch>>> loadPoiByListing(List<String> listingIds) {
    if (listingIds == null || listingIds.isEmpty()) {
      return Map.of();
    }
    String placeholders = String.join(",", Collections.nCopies(listingIds.size(), "?"));
    String sql =
        """
        SELECT
          lp.listing_id AS listing_id,
          p.category AS category,
          p.name AS name,
          lp.distance_m AS distance_m
        FROM listing_poi lp
        JOIN poi p ON p.id = lp.poi_id
        WHERE lp.listing_id IN (%s)
        ORDER BY lp.listing_id, lp.distance_m ASC
        """
            .formatted(placeholders);

    List<PoiRow> rows = jdbcTemplate.query(sql, this::mapPoiRow, listingIds.toArray());
    Map<String, Map<String, List<PoiMatch>>> out = new HashMap<>();
    for (PoiRow row : rows) {
      if (row.listingId() == null || row.category() == null || row.name() == null) {
        continue;
      }
      Map<String, List<PoiMatch>> byCategory =
          out.computeIfAbsent(row.listingId(), ignored -> new LinkedHashMap<>());
      List<PoiMatch> items = byCategory.computeIfAbsent(row.category(), ignored -> new ArrayList<>());
      if (items.size() < 8) {
        items.add(new PoiMatch(row.name(), row.distance()));
      }
    }
    return out;
  }

  private PoiRow mapPoiRow(ResultSet rs, int rowNum) throws SQLException {
    return new PoiRow(
        rs.getString("listing_id"),
        rs.getString("category"),
        rs.getString("name"),
        rs.getInt("distance_m"));
  }

  private List<String> toPoiMatchLabels(Map<String, List<PoiMatch>> poiByCategory) {
    if (poiByCategory == null || poiByCategory.isEmpty()) {
      return List.of();
    }
    Set<String> labels = new LinkedHashSet<>();
    for (List<PoiMatch> items : poiByCategory.values()) {
      for (PoiMatch item : items) {
        labels.add(item.name());
        if (labels.size() >= 10) {
          return new ArrayList<>(labels);
        }
      }
    }
    return new ArrayList<>(labels);
  }

  private Map<String, List<Map<String, Object>>> toPoiMatchesByCategoryPayload(
      Map<String, List<PoiMatch>> poiByCategory) {
    if (poiByCategory == null || poiByCategory.isEmpty()) {
      return Map.of();
    }
    Map<String, List<Map<String, Object>>> out = new LinkedHashMap<>();
    for (Map.Entry<String, List<PoiMatch>> entry : poiByCategory.entrySet()) {
      List<Map<String, Object>> items = new ArrayList<>();
      for (PoiMatch poi : entry.getValue()) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("name", poi.name());
        payload.put("distance", poi.distance());
        items.add(payload);
      }
      out.put(entry.getKey(), items);
    }
    return out;
  }

  private Map<String, Object> toIntentEcho(SearchListingsRequest request) {
    Map<String, Object> intent = new LinkedHashMap<>();
    intent.put("rawQuery", request.normalizedQuery());
    intent.put("searchModeHint", "hard");
    intent.put("hardFilters", request.constraints());
    intent.put("softPreferences", List.of());
    intent.put("semanticQuery", "");
    intent.put("mustNot", List.of());
    intent.put("debug", Map.of("notes", List.of("spring_search_endpoint")));
    return intent;
  }

  private Integer resolveRuleDistanceMeters(
      SearchRuleDto rule, Map<String, List<PoiMatch>> poiByCategory) {
    String featureKey = safe(rule.getFeatureKey()).toUpperCase(Locale.ROOT);
    if (!featureKey.contains("_MIN_M")) {
      return null;
    }
    List<String> categories = categoriesForFeatureKey(featureKey);
    Integer best = null;
    for (String category : categories) {
      List<PoiMatch> matches = poiByCategory.getOrDefault(category, List.of());
      if (matches.isEmpty()) {
        continue;
      }
      int minDistance =
          matches.stream().mapToInt(PoiMatch::distance).min().orElse(Integer.MAX_VALUE);
      if (minDistance == Integer.MAX_VALUE) {
        continue;
      }
      if (best == null || minDistance < best) {
        best = minDistance;
      }
    }
    return best;
  }

  private Integer resolveRuleCount(SearchRuleDto rule, Map<String, List<PoiMatch>> poiByCategory) {
    String featureKey = safe(rule.getFeatureKey()).toUpperCase(Locale.ROOT);
    if (!featureKey.contains("_COUNT_")) {
      return null;
    }
    int total = 0;
    for (String category : categoriesForFeatureKey(featureKey)) {
      total += poiByCategory.getOrDefault(category, List.of()).size();
    }
    return total;
  }

  private List<String> categoriesForFeatureKey(String featureKey) {
    return switch (featureKey) {
      case "TRANSPORT_METRO_MIN_M" -> List.of("metro");
      case "TRANSPORT_STATION_MIN_M" -> List.of("bus", "metro");
      case "EDUCATION_SCHOOL_MIN_M" -> List.of("school");
      case "EDUCATION_CHILDCARE_MIN_M" -> List.of("playground", "school");
      case "HEALTH_PHARMACY_MIN_M" -> List.of("pharmacy");
      case "HEALTH_HOSPITAL_MIN_M" -> List.of("health");
      case "SHOP_SUPERMARKET_MIN_M" -> List.of("supermarket");
      case "LEISURE_PARK_MIN_M", "LEISURE_PARK_COUNT_1000M" -> List.of("park");
      case "FOOD_BAR_MIN_M", "FOOD_BAR_COUNT_1000M" -> List.of("bar");
      case "FOOD_NIGHTCLUB_MIN_M" -> List.of("nightlife");
      case "FOOD_RESTAURANT_COUNT_1000M" -> List.of("restaurant");
      case "ROAD_MOTORWAY_LINK_MIN_M", "ROAD_MOTORWAY_MIN_M", "ROAD_MAJOR_MIN_M" -> List.of("highway");
      case "AMENITY_PARKING_MIN_M" -> List.of("highway");
      case "BEACH_MIN_M" -> List.of("beach");
      case "TOURISM_SPOTS_COUNT_1500M" -> List.of("entertainment");
      default -> List.of();
    };
  }

  private double scoreRule(SearchRuleDto rule, Integer distanceMeters, Integer count) {
    String featureKey = safe(rule.getFeatureKey()).toUpperCase(Locale.ROOT);
    int value = rule.getValue() == null ? 0 : rule.getValue();
    if (featureKey.contains("_COUNT_")) {
      int safeCount = count == null ? 0 : Math.max(0, count);
      return Math.min(100.0, safeCount * 25.0);
    }
    if (featureKey.contains("_MIN_M")) {
      if (distanceMeters == null) {
        return 15.0;
      }
      if (value <= 0) {
        return 0.0;
      }
      if (distanceMeters <= value) {
        return 100.0;
      }
      double decay = Math.exp(-((double) (distanceMeters - value) / (double) value));
      return 100.0 * decay;
    }
    return 0.0;
  }

  private double computePreferredFeaturesScore(String searchable, List<String> preferredFeatures) {
    if (preferredFeatures == null || preferredFeatures.isEmpty()) {
      return 0.0;
    }
    int matched = 0;
    for (String feature : preferredFeatures) {
      if (hasFeature(searchable, feature)) {
        matched += 1;
      }
    }
    return preferredFeatures.isEmpty() ? 0.0 : (matched * 100.0 / preferredFeatures.size());
  }

  private double computeAvoidedFeaturePenalty(String searchable, List<String> avoidedFeatures) {
    if (avoidedFeatures == null || avoidedFeatures.isEmpty()) {
      return 0.0;
    }
    double penalty = 0.0;
    for (String feature : avoidedFeatures) {
      if (hasFeature(searchable, feature)) {
        penalty += 8.0;
      }
    }
    return penalty;
  }

  private boolean hasFeature(String searchable, String feature) {
    String f = normalize(safe(feature));
    if (f.isBlank()) {
      return false;
    }
    return switch (f) {
      case "garagem" -> searchable.contains("garagem");
      case "elevador" -> searchable.contains("elevador");
      case "piscina" -> searchable.contains("piscina");
      case "varanda" -> searchable.contains("varanda") || searchable.contains("terraco");
      case "vista_mar" -> searchable.contains("vista mar") || searchable.contains("mar");
      case "mobilado" -> searchable.contains("mobilado") || searchable.contains("mobiliado");
      default -> searchable.contains(f);
    };
  }

  private List<String> toStringList(Array sqlArray) {
    if (sqlArray == null) return List.of();
    try {
      Object value = sqlArray.getArray();
      if (value instanceof String[] arr) {
        return Arrays.stream(arr).filter(s -> s != null && !s.isBlank()).toList();
      }
      if (value instanceof Object[] arr) {
        return Arrays.stream(arr).map(String::valueOf).filter(s -> s != null && !s.isBlank()).toList();
      }
      return List.of();
    } catch (SQLException ex) {
      return List.of();
    }
  }

  private Instant toInstant(Object value) {
    if (value == null) return null;
    if (value instanceof Instant instant) return instant;
    if (value instanceof java.sql.Timestamp ts) return ts.toInstant();
    return null;
  }

  private int safeWeight(Integer weight) {
    return weight == null || weight < 1 ? 1 : Math.min(10, weight);
  }

  private String safe(String value) {
    return value == null ? "" : value;
  }

  private String firstNonBlank(String a, String b) {
    if (a != null && !a.isBlank()) return a;
    if (b != null && !b.isBlank()) return b;
    return null;
  }

  private String normalizeOfferType(String value) {
    String normalized = normalize(value);
    if (normalized.contains("arrend") || normalized.contains("rent") || normalized.contains("alug")) return "RENT";
    if (normalized.contains("vend") || normalized.contains("buy") || normalized.contains("compr")) return "BUY";
    return normalized.toUpperCase(Locale.ROOT);
  }

  private String normalizePropertyType(String value) {
    String normalized = normalize(value);
    return switch (normalized) {
      case "apartment" -> "apartment";
      case "house" -> "house";
      default -> normalized;
    };
  }

  private String normalize(String value) {
    return safe(value)
        .toLowerCase(Locale.ROOT)
        .replace('á', 'a')
        .replace('à', 'a')
        .replace('ã', 'a')
        .replace('â', 'a')
        .replace('é', 'e')
        .replace('ê', 'e')
        .replace('í', 'i')
        .replace('ó', 'o')
        .replace('ô', 'o')
        .replace('õ', 'o')
        .replace('ú', 'u')
        .replace('ç', 'c');
  }

  private String blankToNull(String value) {
    return value == null || value.isBlank() ? null : value;
  }

  private double clamp(double value, double min, double max) {
    return Math.max(min, Math.min(max, value));
  }

  private record ListingRow(
      String id,
      String title,
      String location,
      String address,
      String description,
      BigDecimal price,
      String status,
      String offerType,
      String propertyType,
      int rooms,
      int baths,
      int area,
      double latitude,
      double longitude,
      Instant createdAt,
      List<String> images,
      List<String> features,
      List<String> tags) {}

  private record ScoredListing(
      ListingRow row,
      int finalScore,
      int poiScore,
      int featureScore,
      int hardScore,
      String explanation,
      List<String> reasons) {
    public List<String> reasons() {
      return reasons == null ? Collections.emptyList() : reasons;
    }
  }

  private record PoiMatch(String name, int distance) {}

  private record PoiRow(String listingId, String category, String name, int distance) {}
}
