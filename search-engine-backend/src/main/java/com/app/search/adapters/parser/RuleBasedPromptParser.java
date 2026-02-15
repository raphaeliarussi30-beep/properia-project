package com.app.search.adapters.parser;

import com.app.search.adapters.parser.text.TextNormalizer;
import com.app.search.adapters.parser.location.LocationDictionary;
import com.app.search.application.parser.LexiconDetectionResult;
import com.app.search.application.parser.LexiconIntentDetector;
import com.app.search.domain.intent.FeatureKey;
import com.app.search.domain.intent.IntentRule;
import com.app.search.domain.intent.OfferType;
import com.app.search.domain.intent.PropertyType;
import com.app.search.domain.intent.RuleType;
import com.app.search.domain.intent.SearchConstraints;
import com.app.search.domain.intent.SearchIntent;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.HashSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

@Component
public class RuleBasedPromptParser {
  private static final Pattern T_ROOMS_PATTERN = Pattern.compile("\\bt\\s*([0-9])\\+?\\b");
  private static final Pattern QUARTOS_PATTERN = Pattern.compile("\\b([1-9])\\s*quartos?\\b");
  private static final Pattern PRICE_MAX_PATTERN =
      Pattern.compile("(?:\\bate\\b|\\baté\\b|\\bmax\\b|<=)\\s*€?\\s*([0-9][0-9\\.,]*)");
  private static final Pattern RADIUS_PATTERN =
      Pattern.compile("\\b(?:num\\s+)?raio(?:\\s+de)?\\s+([0-9][0-9\\.,]*)\\s*(km|m)?\\b");
  private static final Pattern RENT_MONTHLY_PATTERN =
      Pattern.compile("€\\s*/\\s*mes|/\\s*mes|por\\s+mes|mensal");

  private static final List<String> NEAR_SIGNALS =
      List.of(
          "perto",
          "proximo",
          "próximo",
          "proxima",
          "próxima",
          "proximos",
          "próximos",
          "proximas",
          "próximas",
          "ao lado",
          "a pe",
          "a pé",
          "a 5 minutos",
          "a 10 minutos",
          "a 15 minutos");
  private static final List<String> TRANSPORT_USAGE_SIGNALS =
      List.of(
          "transporte publico",
          "transporte público",
          "transportes publicos",
          "transportes públicos",
          "uso transporte publico",
          "uso transporte público",
          "uso transportes publicos",
          "uso transportes públicos");
  private static final List<String> MANY_SIGNALS = List.of("muitos", "muitas", "bastante", "bastantes");
  private static final List<String> MUST_SIGNALS =
      List.of(
          "preciso",
          "obrigatorio",
          "obrigatório",
          "necessito",
          "indispensavel",
          "indispensável",
          "tem que",
          "essencial",
          "nao aceito sem");
  private static final List<String> SHOULD_STRONG_SIGNALS =
      List.of("quero", "gostaria", "preferia", "prefiro", "importante", "prioridade", "de preferencia");
  private static final List<String> SHOULD_WEAK_SIGNALS =
      List.of(
          "se tiver",
          "seria bom",
          "idealmente",
          "de preferencia",
          "de preferência",
          "bonus",
          "bônus",
          "diferencial",
          "extra",
          "nice to have",
          "nao e obrigatorio",
          "não é obrigatório");
  private static final List<String> RENT_STRONG_SIGNALS =
      List.of("arrendar", "arrendamento", "alugar", "aluguel", "renda", "por mes", "mensal");
  private static final List<String> BUY_SIGNALS =
      List.of("comprar", "compra", "venda", "adquirir", "financiamento", "entrada", "imi", "escritura");
  private static final List<String> SHOULD_AFTER_HINT_TOKENS =
      List.of("bonus", "diferencial", "extra");
  private static final List<String> BEACH_NEAR_TERMS =
      List.of("perto da praia", "perto de praia", "proximo da praia", "beira mar");
  private static final List<String> TOURISM_TERMS =
      List.of(
          "turistico",
          "turistica",
          "turismo",
          "zona turistica",
          "zonas turisticas",
          "areas turisticas");
  private static final List<String> HEALTHCARE_TARGETS = List.of("hospital", "farmacia");
  private static final List<String> OBLIGATION_TOKENS =
      List.of(
          "preciso",
          "obrigatorio",
          "essencial",
          "necessito",
          "indispensavel",
          "obrigatoria",
          "essenciais");
  private static final List<String> STRICT_OBLIGATION_BEFORE_TOKENS =
      List.of("preciso", "necessito", "indispensavel");
  private static final List<String> NEGATION_TOKENS =
      List.of("nao", "nem", "evitar", "sem", "longe", "nada");
  private static final List<String> CITY_NEGATION_SIGNALS =
      List.of("evitar", "sem", "exceto", "menos", "nem");
  private static final List<String> STRONG_PROPERTY_PREFERENCE_SIGNALS =
      List.of("quero", "gostaria", "importante", "prioridade");
  private static final List<String> MEDIUM_PROPERTY_PREFERENCE_SIGNALS =
      List.of("de preferencia", "de preferência");
  private static final List<String> WEAK_PROPERTY_PREFERENCE_SIGNALS =
      List.of("se tiver", "melhor ainda", "seria otimo", "seria ótimo");

  private static final Map<String, MustEntityConfig> MUST_ENTITIES = new LinkedHashMap<>();
  private static final Map<String, AvoidEntityConfig> AVOID_ENTITIES = new LinkedHashMap<>();
  private static final Map<String, ShouldEntityConfig> SHOULD_ENTITIES = new LinkedHashMap<>();
  private static final Map<String, List<String>> NEGATABLE_LIFESTYLE_INTENT_TERMS = new LinkedHashMap<>();
  private static final Map<String, List<String>> PROPERTY_FEATURE_TERMS = new LinkedHashMap<>();

  static {
    MUST_ENTITIES.put(
        "metro",
        new MustEntityConfig(List.of("metro", "metrô", "transporte publico", "transporte público"), FeatureKey.TRANSPORT_METRO_MIN_M, 900));
    MUST_ENTITIES.put(
        "estacao",
        new MustEntityConfig(
            List.of("estacao", "estação", "comboio", "trem"),
            FeatureKey.TRANSPORT_STATION_MIN_M,
            1200));
    MUST_ENTITIES.put(
        "escola",
        new MustEntityConfig(
            List.of("escola", "escolas", "colegio", "colégio"),
            FeatureKey.EDUCATION_SCHOOL_MIN_M,
            1200));
    MUST_ENTITIES.put(
        "hospital",
        new MustEntityConfig(
            List.of("hospital", "clinica", "clínica"), FeatureKey.HEALTH_HOSPITAL_MIN_M, 2000));
    MUST_ENTITIES.put(
        "supermercado",
        new MustEntityConfig(
            List.of("supermercado", "mercado", "mercearia"),
            FeatureKey.SHOP_SUPERMARKET_MIN_M,
            800));
    MUST_ENTITIES.put(
        "creche",
        new MustEntityConfig(
            List.of("creche", "infantario", "infantário"),
            FeatureKey.EDUCATION_CHILDCARE_MIN_M,
            1200));
    MUST_ENTITIES.put(
        "farmacia",
        new MustEntityConfig(
            List.of("farmacia", "farmácia"), FeatureKey.HEALTH_PHARMACY_MIN_M, 800));

    AVOID_ENTITIES.put(
        "bar",
        new AvoidEntityConfig(List.of("bar", "bares"), FeatureKey.FOOD_BAR_MIN_M, 150));
    AVOID_ENTITIES.put(
        "nightclub",
        new AvoidEntityConfig(
            List.of("discoteca", "discotecas", "boate", "balada", "casa noturna"),
            FeatureKey.FOOD_NIGHTCLUB_MIN_M,
            250));
    AVOID_ENTITIES.put(
        "major_road",
        new AvoidEntityConfig(
            List.of("rua movimentada", "avenida movimentada", "transito intenso"),
            FeatureKey.ROAD_MAJOR_MIN_M,
            120));
    AVOID_ENTITIES.put(
        "motorway",
        new AvoidEntityConfig(
            List.of("autoestrada", "auto estrada", "via rapida", "rodovia"),
            FeatureKey.ROAD_MOTORWAY_MIN_M,
            200));

    SHOULD_ENTITIES.put(
        "restaurantes",
        new ShouldEntityConfig(
            List.of("restaurantes", "restaurante"), FeatureKey.FOOD_RESTAURANT_COUNT_1000M, 6, 3));
    SHOULD_ENTITIES.put(
        "bares",
        new ShouldEntityConfig(List.of("bares", "bar"), FeatureKey.FOOD_BAR_COUNT_1000M, 4, 2));
    SHOULD_ENTITIES.put(
        "parques",
        new ShouldEntityConfig(
            List.of("parques", "parque"), FeatureKey.LEISURE_PARK_COUNT_1000M, 2, 2));

    NEGATABLE_LIFESTYLE_INTENT_TERMS.put(
        "NIGHTLIFE",
        List.of("vida noturna", "bar", "bares", "discoteca", "boate", "balada", "pub", "pubs"));
    NEGATABLE_LIFESTYLE_INTENT_TERMS.put(
        "SHORT_TERM_RENTAL",
        List.of(
            "airbnb",
            "alojamento local",
            "curta duracao",
            "arrendamento de curta duracao",
            "arrendamento turistico",
            "turistico"));

    PROPERTY_FEATURE_TERMS.put("VARANDA", List.of("varanda", "terraco", "terraço"));
    PROPERTY_FEATURE_TERMS.put("ELEVADOR", List.of("elevador"));
    PROPERTY_FEATURE_TERMS.put("GARAGEM", List.of("garagem", "vaga coberta"));
    PROPERTY_FEATURE_TERMS.put("PISCINA", List.of("piscina"));
    PROPERTY_FEATURE_TERMS.put("MOBILADO", List.of("mobilado", "mobiliado"));
    PROPERTY_FEATURE_TERMS.put("VISTA_MAR", List.of("vista mar", "vista para o mar"));
  }

  private final LexiconIntentDetector lexiconIntentDetector;
  private final LocationDictionary locationDictionary;

  public RuleBasedPromptParser(
      LexiconIntentDetector lexiconIntentDetector, LocationDictionary locationDictionary) {
    this.lexiconIntentDetector = lexiconIntentDetector;
    this.locationDictionary = locationDictionary;
  }

  public SearchIntent parse(String prompt) {
    String normalized = TextNormalizer.normalize(prompt);
    String rawNoAccents = normalizeForRaw(prompt);
    RequestStrength requestStrength = detectRequestStrength(normalized);
    SearchIntent intent = SearchIntent.builder().constraints(SearchConstraints.builder().build()).build();

    enrichFromLexicon(normalized, intent);
    removeNegatedIntents(normalized, intent);
    extractConstraints(normalized, rawNoAccents, intent.getConstraints());
    for (String sentence : splitIntoSentences(prompt)) {
      RequestStrength sentenceRequestStrength = detectRequestStrength(sentence);
      applyMustTemplates(sentence, intent, sentenceRequestStrength);
      applyAvoidTemplates(sentence, intent);
      applyCarFriendlyNegation(sentence, intent);
      applyShouldTemplates(sentence, intent, sentenceRequestStrength);
      applyListingPropertyFeatureRules(sentence, intent);
    }
    applyIntentProxyRules(intent, requestStrength);
    applyTransportIndifference(normalized, intent);
    resolveRuleConflicts(intent);

    return intent;
  }

  private List<String> splitIntoSentences(String text) {
    if (text == null || text.isBlank()) {
      return List.of();
    }
    String[] parts = text.split("[\\.;:\\n]+");
    List<String> sentences = new ArrayList<>();
    for (String part : parts) {
      String normalizedPart = TextNormalizer.normalize(part);
      if (!normalizedPart.isBlank()) {
        sentences.add(normalizedPart);
      }
    }
    if (!sentences.isEmpty()) {
      return sentences;
    }
    String normalized = TextNormalizer.normalize(text);
    return normalized.isBlank() ? List.of() : List.of(normalized);
  }

  private void enrichFromLexicon(String normalizedPrompt, SearchIntent intent) {
    LexiconDetectionResult detected =
        Optional.ofNullable(lexiconIntentDetector.detect(normalizedPrompt))
            .orElseGet(() -> LexiconDetectionResult.builder().build());

    intent.setLifestyleIntents(new LinkedHashMap<>(detected.getLifestyleIntents()));
    intent.setPropertyIntents(new LinkedHashMap<>(detected.getPropertyIntents()));
  }

  private void applyMustTemplates(String normalized, SearchIntent intent, RequestStrength requestStrength) {
    boolean hasNearSignals = containsAny(normalized, NEAR_SIGNALS);
    boolean hasTransportUsageSignals = containsAny(normalized, TRANSPORT_USAGE_SIGNALS);
    if (!hasNearSignals && !hasTransportUsageSignals) {
      return;
    }

    boolean forceMust = requestStrength == RequestStrength.MUST;
    boolean hasEntityOr = normalized.contains(" ou ");
    String preferredMustTarget = pickPreferredMustTarget(normalized);
    Set<FeatureKey> mustChosenInOrGroup = new HashSet<>();

    for (Map.Entry<String, MustEntityConfig> entry : MUST_ENTITIES.entrySet()) {
      String target = entry.getKey();
      MustEntityConfig config = entry.getValue();
      if (!containsAny(normalized, config.terms())) {
        continue;
      }
      if (isMustEntityDismissed(normalized, target, config.terms())) {
        continue;
      }
      if (isStationNegated(normalized, target, config.terms())) {
        addAvoidIfMissing(intent, "estacao", FeatureKey.TRANSPORT_STATION_MIN_M, "lte", 1200, 1);
        continue;
      }
      if (HEALTHCARE_TARGETS.contains(target) && !isEntityMandatory(normalized, config.terms())) {
        if ("farmacia".equals(target)) {
          addShouldIfMissing(intent, target, FeatureKey.HEALTH_PHARMACY_MIN_M, "lte", 800, 3);
        } else if ("hospital".equals(target)) {
          addShouldIfMissing(intent, target, FeatureKey.HEALTH_HOSPITAL_MIN_M, "lte", 5000, 2);
        }
        continue;
      }

      boolean explicitEntityMust = isEntityMandatory(normalized, config.terms());
      boolean explicitEntityShould = isEntityShouldPreferred(normalized, config.terms());
      if (!explicitEntityMust) {
        addShouldIfMissing(
            intent,
            target,
            config.featureKey(),
            "lte",
            config.threshold(),
            forceMust || explicitEntityShould || requestStrength == RequestStrength.SHOULD_STRONG ? 3 : 2);
        continue;
      }

      if (hasEntityOr && forceMust) {
        boolean isPreferred = preferredMustTarget.equals(target);
        if (!isPreferred && !mustChosenInOrGroup.isEmpty()) {
          addShouldIfMissing(intent, target, config.featureKey(), "lte", config.threshold(), 3);
          continue;
        }
        if (isPreferred || mustChosenInOrGroup.isEmpty()) {
          addMustIfMissing(intent, target, config.featureKey(), config.threshold(), 3);
          mustChosenInOrGroup.add(config.featureKey());
          continue;
        }
      }

      addMustIfMissing(
          intent,
          target,
          config.featureKey(),
          config.threshold(),
          forceMust ? 3 : 1);
    }

    if (containsAny(normalized, BEACH_NEAR_TERMS)) {
      int beachRadius = Optional.ofNullable(intent.getConstraints().getRadiusMeters()).orElse(1500);
      addMustIfMissing(intent, "beach", FeatureKey.BEACH_MIN_M, beachRadius, 3);
    }
  }

  private void applyAvoidTemplates(String normalized, SearchIntent intent) {
    for (Map.Entry<String, AvoidEntityConfig> entry : AVOID_ENTITIES.entrySet()) {
      String target = entry.getKey();
      AvoidEntityConfig config = entry.getValue();
      if (!containsAny(normalized, config.terms())) {
        continue;
      }
      if (!isNegatedWithinWindow(normalized, config.terms())) {
        continue;
      }

      addAvoidIfMissing(intent, target, config.featureKey(), "lte", config.threshold(), 1);
    }

    if (isNightlifeGloballyNegated(normalized)) {
      addAvoidIfMissing(
          intent, "bar", FeatureKey.FOOD_BAR_MIN_M, 150);
      addAvoidIfMissing(
          intent, "nightclub", FeatureKey.FOOD_NIGHTCLUB_MIN_M, 250);
    }

    if (hasNightSilenceSignals(normalized)) {
      upsertAvoidRule(intent, "bar", FeatureKey.FOOD_BAR_MIN_M, "lte", 400, 2);
      upsertAvoidRule(intent, "nightclub", FeatureKey.FOOD_NIGHTCLUB_MIN_M, "lte", 1000, 3);
    }

    if (isNegatedWithinWindow(normalized, TOURISM_TERMS)) {
      addAvoidIfMissing(
          intent,
          "tourism_spots",
          FeatureKey.TOURISM_SPOTS_COUNT_1500M,
          "gte",
          3,
          2);
    }
  }

  /**
   * Examples:
   * - "quero parques por perto" -> SHOULD LEISURE_PARK_COUNT_1000M >= 1 (proximity proxy)
   * - "preciso de metro perto" -> MUST TRANSPORT_METRO_MIN_M <= 900
   * - "se tiver restaurantes por perto" -> SHOULD FOOD_RESTAURANT_COUNT_1000M >= 1 (weight fraco)
   */
  private void applyShouldTemplates(String normalized, SearchIntent intent, RequestStrength requestStrength) {
    boolean hasManySignal = containsAny(normalized, MANY_SIGNALS);
    boolean hasNearSignal = containsAny(normalized, NEAR_SIGNALS);
    if (!hasManySignal && !hasNearSignal) return;

    int proximityWeight = requestStrength == RequestStrength.SHOULD_STRONG ? 3 : 1;
    for (Map.Entry<String, ShouldEntityConfig> entry : SHOULD_ENTITIES.entrySet()) {
      String target = entry.getKey();
      ShouldEntityConfig config = entry.getValue();
      if (!containsAny(normalized, config.terms())) {
        continue;
      }
      if (isNegatedWithinWindow(normalized, config.terms())) {
        continue;
      }

      if (hasManySignal) {
        addShouldIfMissing(
            intent,
            target,
            config.featureKey(),
            "gte",
            config.defaultCount(),
            Math.max(config.weight(), proximityWeight));
        continue;
      }
      if (hasNearSignal) {
        if (config.featureKey() == FeatureKey.FOOD_BAR_COUNT_1000M && isNightlifeStrong(intent)) {
          continue;
        }
        // Proximity proxy when only "por perto" appears without quantity terms.
        int nearCount = "parques".equals(target) ? 2 : 1;
        addShouldIfMissing(
            intent,
            target,
            config.featureKey(),
            "gte",
            nearCount,
            proximityWeight);
      }
    }

    if (containsAny(normalized, List.of("acesso rapido")) &&
        containsAny(normalized, List.of("autoestrada", "via rapida"))) {
      addShouldIfMissing(
          intent,
          "motorway_link",
          FeatureKey.ROAD_MOTORWAY_LINK_MIN_M,
          "lte",
          1500,
          2);
    }

    if (containsAny(normalized, List.of("estacionamento facil", "estacionar facil"))) {
      addShouldIfMissing(
          intent,
          "parking",
          FeatureKey.AMENITY_PARKING_MIN_M,
          "lte",
          600,
          2);
    }
  }

  private void applyIntentProxyRules(SearchIntent intent, RequestStrength requestStrength) {
    int strongWeight = requestStrength == RequestStrength.SHOULD_STRONG ? 3 : 2;
    int weakWeight = requestStrength == RequestStrength.SHOULD_WEAK ? 1 : 2;

    if (intent.getLifestyleIntents().containsKey("QUIET")) {
      addShouldIfMissing(intent, "quiet_road_proxy", FeatureKey.ROAD_MAJOR_MIN_M, "gte", 120, strongWeight);
      if (!hasAvoidFor(intent, FeatureKey.FOOD_BAR_MIN_M)) {
        addShouldIfMissing(intent, "quiet_bar_proxy", FeatureKey.FOOD_BAR_MIN_M, "gte", 150, strongWeight);
      }
      if (!hasAvoidFor(intent, FeatureKey.FOOD_NIGHTCLUB_MIN_M)) {
        addShouldIfMissing(
            intent, "quiet_nightclub_proxy", FeatureKey.FOOD_NIGHTCLUB_MIN_M, "gte", 250, strongWeight);
      }
    }
    if (intent.getLifestyleIntents().containsKey("NIGHTLIFE")) {
      addShouldIfMissing(intent, "nightlife_bar_proxy", FeatureKey.FOOD_BAR_COUNT_1000M, "gte", 4, strongWeight);
      addShouldIfMissing(
          intent, "nightlife_restaurant_proxy", FeatureKey.FOOD_RESTAURANT_COUNT_1000M, "gte", 6, weakWeight);
    }
    if (intent.getLifestyleIntents().containsKey("WALKABLE")) {
      addShouldIfMissing(intent, "walkable_metro_proxy", FeatureKey.TRANSPORT_METRO_MIN_M, "lte", 900, weakWeight);
      addShouldIfMissing(
          intent, "walkable_supermarket_proxy", FeatureKey.SHOP_SUPERMARKET_MIN_M, "lte", 800, weakWeight);
      addShouldIfMissing(
          intent, "walkable_pharmacy_proxy", FeatureKey.HEALTH_PHARMACY_MIN_M, "lte", 800, weakWeight);
    }
  }

  private void applyListingPropertyFeatureRules(String normalized, SearchIntent intent) {
    List<String> tokens = TextNormalizer.tokenize(normalized);
    for (Map.Entry<String, List<String>> featureEntry : PROPERTY_FEATURE_TERMS.entrySet()) {
      String feature = featureEntry.getKey();
      List<String> terms = featureEntry.getValue();
      if (!containsAny(normalized, terms)) {
        continue;
      }

      if (isFeatureIndifferent(tokens, terms)) {
        neutralizePropertyFeature(intent, feature);
        continue;
      }

      if (isDoubleNegationRequired(tokens, terms)) {
        intent.getAvoidedPropertyFeatures().remove(feature);
        intent.getPreferredPropertyFeatures().remove(feature);
        addPropertyFeatureRequired(intent, feature);
        continue;
      }

      if (isPropertyFeatureSoftPreferred(tokens, terms)) {
        intent.getAvoidedPropertyFeatures().remove(feature);
        addPropertyFeaturePreferred(intent, feature);
        continue;
      }

      if (isConditionalMissingRequired(tokens, terms)) {
        intent.getAvoidedPropertyFeatures().remove(feature);
        intent.getPreferredPropertyFeatures().remove(feature);
        addPropertyFeatureRequired(intent, feature);
        continue;
      }

      if (isConditionalMissingOptional(tokens, terms)) {
        neutralizePropertyFeature(intent, feature);
        continue;
      }

      if (isPropertyFeatureNegated(normalized, terms)) {
        addPropertyFeatureAvoided(intent, feature);
        continue;
      }

      if (isEntityMandatory(normalized, terms)) {
        addPropertyFeatureRequired(intent, feature);
        continue;
      }

      if (isPropertyFeaturePreferred(normalized, terms)) {
        addPropertyFeaturePreferred(intent, feature);
      }
    }
  }

  private void extractConstraints(String normalized, String rawNoAccents, SearchConstraints constraints) {
    extractRoomsMin(normalized).ifPresent(constraints::setRoomsMin);
    extractPriceMax(rawNoAccents).ifPresent(constraints::setPriceMax);
    extractRadiusMeters(rawNoAccents).ifPresent(constraints::setRadiusMeters);
    extractPropertyType(normalized).ifPresent(constraints::setPropertyType);

    CitySelection citySelection = extractCities(normalized);
    if (!citySelection.detectedCities().isEmpty()) {
      constraints.setCity(citySelection.detectedCities().get(0));
      constraints.setCities(citySelection.detectedCities());
    }
    constraints.setExcludedCities(citySelection.excludedCities());
    extractOfferType(normalized, rawNoAccents, constraints, citySelection).ifPresent(constraints::setOfferType);
  }

  private Optional<Integer> extractRoomsMin(String normalized) {
    Matcher tMatcher = T_ROOMS_PATTERN.matcher(normalized);
    if (tMatcher.find()) {
      return Optional.of(Integer.parseInt(tMatcher.group(1)));
    }

    Matcher quartosMatcher = QUARTOS_PATTERN.matcher(normalized);
    if (quartosMatcher.find()) {
      return Optional.of(Integer.parseInt(quartosMatcher.group(1)));
    }

    return Optional.empty();
  }

  private Optional<Integer> extractPriceMax(String raw) {
    Matcher matcher = PRICE_MAX_PATTERN.matcher(raw);
    if (!matcher.find()) {
      return Optional.empty();
    }
    return parsePriceDigitsOnly(matcher.group(1));
  }

  private Optional<Integer> extractRadiusMeters(String normalized) {
    Matcher matcher = RADIUS_PATTERN.matcher(normalized);
    if (!matcher.find()) {
      return Optional.empty();
    }

    String raw = matcher.group(1);
    String unit = matcher.group(2);
    Optional<Double> value = parseDecimalNumber(raw);
    if (value.isEmpty()) {
      return Optional.empty();
    }

    double n = value.get();
    if ("km".equals(unit)) {
      return Optional.of((int) Math.round(n * 1000.0));
    }
    return Optional.of((int) Math.round(n));
  }

  private Optional<OfferType> extractOfferType(
      String normalized, String rawNoAccents, SearchConstraints constraints, CitySelection citySelection) {
    boolean hasRentSignals =
        containsAny(normalized, RENT_STRONG_SIGNALS)
            || RENT_MONTHLY_PATTERN.matcher(rawNoAccents).find()
            || containsAny(normalized, List.of("rent"));
    if (hasRentSignals) {
      return Optional.of(OfferType.RENT);
    }
    boolean hasBuySignals = containsAny(normalized, BUY_SIGNALS);
    if (hasBuySignals && !hasNegatedBuyIntent(normalized)) {
      return Optional.of(OfferType.BUY);
    }
    boolean hasWeakRentSignals =
        constraints.getPriceMax() != null
            && constraints.getPriceMax() <= 3000
            && constraints.getRoomsMin() != null
            && !citySelection.detectedCities().isEmpty();
    if (hasWeakRentSignals) {
      return Optional.of(OfferType.RENT);
    }
    return Optional.empty();
  }

  private boolean hasNegatedBuyIntent(String normalized) {
    return normalized.contains("nao comprar")
        || normalized.contains("nao quero comprar");
  }

  private boolean isStationNegated(String normalized, String target, List<String> terms) {
    if (!"estacao".equals(target)) {
      return false;
    }
    List<String> stationTerms = new ArrayList<>(terms);
    stationTerms.add("estacoes");
    return isNegatedWithinWindow(normalized, stationTerms);
  }

  private Optional<PropertyType> extractPropertyType(String normalized) {
    if (containsAny(normalized, List.of("apartamento", "apartamentos", "ap", "flat"))) {
      return Optional.of(PropertyType.APARTMENT);
    }
    if (containsAny(normalized, List.of("moradia", "casa", "vivenda", "sobrado"))) {
      return Optional.of(PropertyType.HOUSE);
    }
    return Optional.empty();
  }

  private CitySelection extractCities(String normalizedPrompt) {
    if (normalizedPrompt == null || normalizedPrompt.isBlank()) {
      return new CitySelection(List.of(), List.of());
    }

    List<String> tokens = TextNormalizer.tokenize(normalizedPrompt);
    List<MatchAt> explicitMatches = new ArrayList<>();
    Set<String> excluded = new LinkedHashSet<>();
    for (String city : locationDictionary.getCities()) {
      int index = findByWordBoundary(normalizedPrompt, city);
      if (index >= 0) {
        explicitMatches.add(new MatchAt(city, index));
        if (isCityNegated(tokens, city)) {
          excluded.add(city);
        }
      }
    }
    explicitMatches.sort((a, b) -> Integer.compare(a.index(), b.index()));

    List<AliasMatchAt> aliasMatches = new ArrayList<>();
    for (Map.Entry<String, List<String>> entry : locationDictionary.getRegionAliases().entrySet()) {
      int index = findByWordBoundary(normalizedPrompt, entry.getKey());
      if (index >= 0) {
        aliasMatches.add(new AliasMatchAt(entry.getValue(), index));
      }
    }
    aliasMatches.sort((a, b) -> Integer.compare(a.index(), b.index()));

    Set<String> ordered = new LinkedHashSet<>();
    for (MatchAt match : explicitMatches) {
      ordered.add(match.city());
    }
    for (AliasMatchAt aliasMatch : aliasMatches) {
      ordered.addAll(aliasMatch.expandedCities());
    }
    ordered.removeAll(excluded);

    return new CitySelection(List.copyOf(ordered), List.copyOf(excluded));
  }

  private int findByWordBoundary(String text, String term) {
    Pattern pattern = Pattern.compile("(?<!\\S)" + Pattern.quote(term) + "(?!\\S)");
    Matcher matcher = pattern.matcher(text);
    if (!matcher.find()) {
      return -1;
    }
    return matcher.start();
  }

  private boolean isCityNegated(List<String> tokens, String city) {
    List<String> cityTokens = TextNormalizer.tokenize(city);
    if (tokens.isEmpty() || cityTokens.isEmpty() || tokens.size() < cityTokens.size()) {
      return false;
    }
    for (int i = 0; i <= tokens.size() - cityTokens.size(); i++) {
      if (!matchesAt(tokens, cityTokens, i)) {
        continue;
      }
      if (hasCityNegationBefore(tokens, i)) {
        return true;
      }
    }
    return false;
  }

  private boolean hasCityNegationBefore(List<String> tokens, int cityStartIndex) {
    if (cityStartIndex > 0) {
      String previous = tokens.get(cityStartIndex - 1);
      if ("evitar".equals(previous)
          || "sem".equals(previous)
          || "menos".equals(previous)
          || "exceto".equals(previous)) {
        return true;
      }
      if ("nem".equals(previous)) {
        return hasPriorCityExclusionTrigger(tokens, cityStartIndex - 1);
      }
    }

    if (cityStartIndex >= 2
        && "nao".equals(tokens.get(cityStartIndex - 2))
        && "quero".equals(tokens.get(cityStartIndex - 1))) {
      return true;
    }
    return cityStartIndex >= 3
        && "nao".equals(tokens.get(cityStartIndex - 3))
        && "quero".equals(tokens.get(cityStartIndex - 2))
        && "em".equals(tokens.get(cityStartIndex - 1));
  }

  private boolean hasPriorCityExclusionTrigger(List<String> tokens, int beforeIndexExclusive) {
    int start = Math.max(0, beforeIndexExclusive - 10);
    for (int i = start; i < beforeIndexExclusive; i++) {
      String token = tokens.get(i);
      if ("evitar".equals(token)
          || "sem".equals(token)
          || "menos".equals(token)
          || "exceto".equals(token)) {
        return true;
      }
      if ("nao".equals(token)
          && i + 1 < beforeIndexExclusive
          && "quero".equals(tokens.get(i + 1))) {
        return true;
      }
    }
    return false;
  }

  private static Optional<Integer> parseAmount(String raw) {
    if (raw == null || raw.isBlank()) {
      return Optional.empty();
    }
    String cleaned = raw.trim().toLowerCase();
    boolean kilo = cleaned.endsWith("k");
    cleaned = cleaned.replace("k", "");
    cleaned = cleaned.replace("€", "").replaceAll("\\s+", "");
    if (cleaned.contains(".") && cleaned.contains(",")) {
      cleaned = cleaned.replace(".", "").replace(",", ".");
    } else if (cleaned.contains(",")) {
      if (cleaned.matches(".*,[0-9]{1,2}$")) {
        cleaned = cleaned.replace(",", ".");
      } else {
        cleaned = cleaned.replace(",", "");
      }
    } else if (cleaned.contains(".")) {
      if (!cleaned.matches(".*\\.[0-9]{1,2}$")) {
        cleaned = cleaned.replace(".", "");
      }
    }
    try {
      double parsed = Double.parseDouble(cleaned);
      if (kilo) {
        parsed *= 1000.0;
      }
      return Optional.of((int) Math.round(parsed));
    } catch (NumberFormatException ex) {
      return Optional.empty();
    }
  }

  private static Optional<Double> parseDecimalNumber(String raw) {
    if (raw == null || raw.isBlank()) {
      return Optional.empty();
    }
    String cleaned = raw.trim().replace("€", "").replaceAll("\\s+", "");
    if (cleaned.contains(".") && cleaned.contains(",")) {
      cleaned = cleaned.replace(".", "").replace(",", ".");
    } else if (cleaned.contains(",")) {
      cleaned = cleaned.replace(",", ".");
    }
    try {
      return Optional.of(Double.parseDouble(cleaned));
    } catch (NumberFormatException ex) {
      return Optional.empty();
    }
  }

  private static Optional<Integer> parsePriceDigitsOnly(String raw) {
    if (raw == null || raw.isBlank()) {
      return Optional.empty();
    }
    String digits = raw.replaceAll("\\D", "");
    if (digits.isEmpty()) {
      return Optional.empty();
    }
    try {
      return Optional.of(Integer.parseInt(digits));
    } catch (NumberFormatException ex) {
      return Optional.empty();
    }
  }

  private boolean containsAny(String text, List<String> terms) {
    if (text == null || text.isBlank()) {
      return false;
    }
    return !findLongestNonOverlappingMatches(text, terms).isEmpty();
  }

  private void removeNegatedIntents(String normalized, SearchIntent intent) {
    for (Map.Entry<String, List<String>> entry : NEGATABLE_LIFESTYLE_INTENT_TERMS.entrySet()) {
      String intentKey = entry.getKey();
      if (!intent.getLifestyleIntents().containsKey(intentKey)) {
        continue;
      }
      if (isNegatedWithinWindow(normalized, entry.getValue())) {
        intent.getLifestyleIntents().remove(intentKey);
      }
    }
  }

  private boolean isNegatedWithinWindow(String normalized, List<String> terms) {
    List<String> tokens = TextNormalizer.tokenize(normalized);
    if (tokens.isEmpty()) return false;

    for (String term : terms) {
      List<String> termTokens = TextNormalizer.tokenize(term);
      if (termTokens.isEmpty() || tokens.size() < termTokens.size()) continue;

      for (int i = 0; i <= tokens.size() - termTokens.size(); i++) {
        if (!matchesAt(tokens, termTokens, i)) continue;
        int start = Math.max(0, i - 5);
        for (int j = start; j < i; j++) {
          if (NEGATION_TOKENS.contains(tokens.get(j))) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private boolean isMustEntityDismissed(String normalized, String target, List<String> terms) {
    if (!"metro".equals(target) && !"estacao".equals(target)) {
      return false;
    }
    for (String term : terms) {
      String t = Pattern.quote(TextNormalizer.normalize(term));
      String pattern =
          "\\b(?:nao\\s+me\\s+importo\\s+com|nao\\s+preciso\\s+de|dispenso)\\s+(?:o\\s+|a\\s+|do\\s+|da\\s+)?"
              + t
              + "\\b";
      if (Pattern.compile(pattern).matcher(normalized).find()) {
        return true;
      }
    }
    return false;
  }

  private void applyTransportIndifference(String normalized, SearchIntent intent) {
    if (!isMetroIndifferent(normalized)) {
      return;
    }
    intent.getMust().removeIf(rule -> rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M);
    intent.getShould().removeIf(rule -> rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M);
  }

  private boolean isMetroIndifferent(String normalized) {
    return Pattern.compile("\\btanto\\s+faz\\s+(?:o\\s+)?metro\\b").matcher(normalized).find()
        || Pattern.compile("\\bnao\\s+me\\s+importo\\s+com\\s+(?:o\\s+)?metro\\b")
            .matcher(normalized)
            .find()
        || Pattern.compile("\\bindiferente\\s+(?:ao\\s+)?metro\\b").matcher(normalized).find();
  }

  private boolean isNightlifeGloballyNegated(String normalized) {
    return Pattern.compile("\\b(?:sem|nao|nem|evitar)\\s+vida\\s+noturna\\b")
        .matcher(normalized)
        .find();
  }

  private boolean hasNightSilenceSignals(String normalized) {
    return containsAny(
        normalized,
        List.of(
            "sem vida noturna",
            "evitar vida noturna",
            "barulho a noite",
            "silencio a noite"));
  }

  private boolean isEntityMandatory(String normalized, List<String> terms) {
    List<String> tokens = TextNormalizer.tokenize(normalized);
    if (tokens.isEmpty()) {
      return false;
    }
    for (String term : terms) {
      List<String> termTokens = TextNormalizer.tokenize(term);
      if (termTokens.isEmpty() || tokens.size() < termTokens.size()) {
        continue;
      }
      for (int i = 0; i <= tokens.size() - termTokens.size(); i++) {
        if (!matchesAt(tokens, termTokens, i)) {
          continue;
        }
        if (hasObligationBefore(tokens, i) || hasObligationAfter(tokens, i + termTokens.size())) {
          return true;
        }
      }
    }
    return false;
  }

  private boolean isEntityShouldPreferred(String normalized, List<String> terms) {
    List<String> tokens = TextNormalizer.tokenize(normalized);
    if (tokens.isEmpty()) {
      return false;
    }
    for (String term : terms) {
      List<String> termTokens = TextNormalizer.tokenize(term);
      if (termTokens.isEmpty() || tokens.size() < termTokens.size()) {
        continue;
      }
      for (int i = 0; i <= tokens.size() - termTokens.size(); i++) {
        if (!matchesAt(tokens, termTokens, i)) {
          continue;
        }
        if (hasShouldPreferenceBefore(tokens, i)
            || hasShouldPreferenceAfter(tokens, i + termTokens.size())) {
          return true;
        }
      }
    }
    return false;
  }

  private boolean isPropertyFeaturePreferred(String normalized, List<String> terms) {
    List<String> tokens = TextNormalizer.tokenize(normalized);
    if (containsAny(normalized, WEAK_PROPERTY_PREFERENCE_SIGNALS)
        || containsAny(normalized, MEDIUM_PROPERTY_PREFERENCE_SIGNALS)
        || containsAny(normalized, STRONG_PROPERTY_PREFERENCE_SIGNALS)) {
      return true;
    }
    return isEntityShouldPreferred(normalized, terms)
        || hasWithFeaturePrefix(tokens, terms)
        || hasPropertyDescriptorFeature(tokens, terms);
  }

  private boolean isPropertyFeatureNegated(String normalized, List<String> terms) {
    List<String> tokens = TextNormalizer.tokenize(normalized);
    if (tokens.isEmpty()) {
      return false;
    }
    for (String term : terms) {
      List<String> termTokens = TextNormalizer.tokenize(term);
      if (termTokens.isEmpty() || tokens.size() < termTokens.size()) {
        continue;
      }
      for (int i = 0; i <= tokens.size() - termTokens.size(); i++) {
        if (!matchesAt(tokens, termTokens, i)) {
          continue;
        }
        int start = Math.max(0, i - 3);
        for (int j = start; j < i; j++) {
          String token = tokens.get(j);
          if ("sem".equals(token)) {
            if (isSemRequirementPattern(tokens, j)) {
              continue;
            }
            return true;
          }
          if ("nao".equals(token) || "dispenso".equals(token) || "evitar".equals(token)) {
            return true;
          }
          if ("quero".equals(token) && j > start && "nao".equals(tokens.get(j - 1))) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private boolean isSemRequirementPattern(List<String> tokens, int semIndex) {
    int start = Math.max(0, semIndex - 4);
    for (int i = start; i < semIndex - 1; i++) {
      if (!"nao".equals(tokens.get(i))) {
        continue;
      }
      String next = tokens.get(i + 1);
      if ("aceito".equals(next)
          || "fico".equals(next)
          || "quero".equals(next)
          || "serve".equals(next)) {
        return true;
      }
    }
    return false;
  }

  private boolean hasWithFeaturePrefix(List<String> tokens, List<String> terms) {
    if (tokens.isEmpty()) {
      return false;
    }
    for (String term : terms) {
      List<String> termTokens = TextNormalizer.tokenize(term);
      if (termTokens.isEmpty() || tokens.size() < termTokens.size()) {
        continue;
      }
      for (int i = 0; i <= tokens.size() - termTokens.size(); i++) {
        if (!matchesAt(tokens, termTokens, i)) {
          continue;
        }
        int start = Math.max(0, i - 4);
        for (int j = start; j < i; j++) {
          if ("com".equals(tokens.get(j))) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private boolean hasPropertyDescriptorFeature(List<String> tokens, List<String> terms) {
    if (tokens.isEmpty()) {
      return false;
    }
    Set<String> propertyNouns = Set.of("apartamento", "moradia", "casa", "imovel", "imóvel");
    for (String term : terms) {
      List<String> termTokens = TextNormalizer.tokenize(term);
      if (termTokens.isEmpty() || tokens.size() < termTokens.size()) {
        continue;
      }
      for (int i = 0; i <= tokens.size() - termTokens.size(); i++) {
        if (!matchesAt(tokens, termTokens, i)) {
          continue;
        }
        if (i > 0 && propertyNouns.contains(tokens.get(i - 1))) {
          return true;
        }
      }
    }
    return false;
  }

  private void addPropertyFeatureRequired(SearchIntent intent, String feature) {
    intent.getAvoidedPropertyFeatures().remove(feature);
    if (!intent.getRequiredPropertyFeatures().contains(feature)) {
      intent.getRequiredPropertyFeatures().add(feature);
    }
    intent.getPreferredPropertyFeatures().remove(feature);
  }

  private void addPropertyFeaturePreferred(SearchIntent intent, String feature) {
    if (intent.getAvoidedPropertyFeatures().contains(feature)
        || intent.getRequiredPropertyFeatures().contains(feature)) {
      return;
    }
    if (!intent.getPreferredPropertyFeatures().contains(feature)) {
      intent.getPreferredPropertyFeatures().add(feature);
    }
  }

  private void addPropertyFeatureAvoided(SearchIntent intent, String feature) {
    if (!intent.getAvoidedPropertyFeatures().contains(feature)) {
      intent.getAvoidedPropertyFeatures().add(feature);
    }
    intent.getRequiredPropertyFeatures().remove(feature);
    intent.getPreferredPropertyFeatures().remove(feature);
  }

  private void neutralizePropertyFeature(SearchIntent intent, String feature) {
    intent.getRequiredPropertyFeatures().remove(feature);
    intent.getPreferredPropertyFeatures().remove(feature);
    intent.getAvoidedPropertyFeatures().remove(feature);
  }

  private boolean isPropertyFeatureIndifferent(String normalized, List<String> terms) {
    return isFeatureIndifferent(normalized, terms);
  }

  private boolean isFeatureIndifferent(String normalized, List<String> terms) {
    return isFeatureIndifferent(TextNormalizer.tokenize(normalized), terms);
  }

  private boolean isFeatureIndifferent(List<String> tokens, List<String> terms) {
    if (tokens.isEmpty()) {
      return false;
    }
    for (String term : terms) {
      List<String> termTokens = TextNormalizer.tokenize(term);
      if (termTokens.isEmpty() || tokens.size() < termTokens.size()) {
        continue;
      }
      for (int i = 0; i <= tokens.size() - termTokens.size(); i++) {
        if (!matchesAt(tokens, termTokens, i)) {
          continue;
        }
        if (isFeatureIndifferent(tokens, termTokens, i, i + termTokens.size())) {
          return true;
        }
      }
    }
    return false;
  }

  private boolean isFeatureIndifferent(
      List<String> tokens, List<String> termTokens, int termStartIndex, int termEndIndex) {
    return hasIndifferenceNear(tokens, termStartIndex, termEndIndex);
  }

  private boolean hasIndifferenceNear(List<String> tokens, int termStart, int termEnd) {
    int start = Math.max(0, termStart - 6);
    int end = Math.min(tokens.size(), termEnd + 6);
    List<String> window = tokens.subList(start, end);
    if (window.isEmpty()) {
      return false;
    }
    for (int i = 0; i < window.size(); i++) {
      String token = window.get(i);
      if ("indiferente".equals(token)
          || "tanto".equals(token) && i + 1 < window.size() && "faz".equals(window.get(i + 1))) {
        return true;
      }
      if ("nao".equals(token) && i + 1 < window.size() && "ligo".equals(window.get(i + 1))) {
        return true;
      }
      if ("sem".equals(token) && i + 1 < window.size() && "preferencia".equals(window.get(i + 1))) {
        return true;
      }
      if ("nao".equals(token) && i + 2 < window.size() && "faco".equals(window.get(i + 1)) && "questao".equals(window.get(i + 2))) {
        return true;
      }
      if ("nao".equals(token) && i + 2 < window.size() && "me".equals(window.get(i + 1)) && "importo".equals(window.get(i + 2))) {
        return true;
      }
    }
    return false;
  }

  private boolean isDoubleNegationRequired(String normalized, List<String> featureTerms) {
    return isDoubleNegationRequired(TextNormalizer.tokenize(normalized), featureTerms);
  }

  private boolean isDoubleNegationRequired(List<String> tokens, List<String> featureTerms) {
    if (tokens.isEmpty()) {
      return false;
    }
    for (String term : featureTerms) {
      List<String> termTokens = TextNormalizer.tokenize(term);
      if (termTokens.isEmpty() || tokens.size() < termTokens.size()) {
        continue;
      }
      for (int i = 0; i <= tokens.size() - termTokens.size(); i++) {
        if (!matchesAt(tokens, termTokens, i)) {
          continue;
        }
        if (isDoubleNegationRequired(tokens, termTokens, i)) {
          return true;
        }
      }
    }
    return false;
  }

  private boolean isDoubleNegationRequired(
      List<String> tokens, List<String> termTokens, int termStartIndex) {
    if (termTokens.isEmpty()) {
      return false;
    }
    int windowStart = Math.max(0, termStartIndex - 5);
    int windowEnd = termStartIndex;
    int semWindowStart = Math.max(0, termStartIndex - 2);

    boolean hasDispenso = false;
    for (int i = windowStart; i < windowEnd; i++) {
      if ("dispenso".equals(tokens.get(i))) {
        hasDispenso = true;
        break;
      }
    }
    if (hasDispenso) {
      for (int i = semWindowStart; i < termStartIndex; i++) {
        if ("sem".equals(tokens.get(i))) {
          return true;
        }
      }
    }

    for (int i = windowStart; i < windowEnd; i++) {
      if (!"nao".equals(tokens.get(i))) {
        continue;
      }
      if (i + 2 < windowEnd
          && ("aceito".equals(tokens.get(i + 1))
              || "fico".equals(tokens.get(i + 1))
              || "quero".equals(tokens.get(i + 1))
              || "consigo".equals(tokens.get(i + 1))
              || "vivo".equals(tokens.get(i + 1))
              || "posso".equals(tokens.get(i + 1))
              || "faco".equals(tokens.get(i + 1))
              || "abro".equals(tokens.get(i + 1))
              || "mao".equals(tokens.get(i + 1)))
          && "sem".equals(tokens.get(i + 2))) {
        return true;
      }
    }

    int naoWindowStart = Math.max(0, termStartIndex - 3);
    boolean hasNao = false;
    boolean hasRecusaVerb = false;
    for (int i = naoWindowStart; i < termStartIndex; i++) {
      String token = tokens.get(i);
      if ("nao".equals(token)) {
        hasNao = true;
      }
      if ("aceito".equals(token)
          || "fico".equals(token)
          || "sirvo".equals(token)
          || "serve".equals(token)) {
        hasRecusaVerb = true;
      }
    }
    if (!hasNao || !hasRecusaVerb) {
      return false;
    }
    for (int i = semWindowStart; i < termStartIndex; i++) {
      if ("sem".equals(tokens.get(i))) {
        return true;
      }
    }
    return false;
  }

  private boolean hasObligationBefore(List<String> tokens, int termStart) {
    int start = Math.max(0, termStart - 3);
    Set<String> window = new HashSet<>(tokens.subList(start, termStart));
    if (!window.isEmpty()) {
      for (String token : STRICT_OBLIGATION_BEFORE_TOKENS) {
        if (window.contains(token)) {
          return true;
        }
      }
    }
    for (int i = start; i < termStart - 1; i++) {
      if ("tem".equals(tokens.get(i)) && "que".equals(tokens.get(i + 1))) {
        return true;
      }
    }
    return false;
  }

  private boolean hasObligationAfter(List<String> tokens, int termEnd) {
    int end = Math.min(tokens.size(), termEnd + 3);
    Set<String> window = new HashSet<>(tokens.subList(termEnd, end));
    if (!window.isEmpty()) {
      for (String token : OBLIGATION_TOKENS) {
        if (window.contains(token)) {
          return true;
        }
      }
    }
    return false;
  }

  private boolean hasShouldPreferenceBefore(List<String> tokens, int termStart) {
    int start = Math.max(0, termStart - 5);
    Set<String> window = new HashSet<>(tokens.subList(start, termStart));
    if (window.contains("quero")
        || window.contains("gostaria")
        || window.contains("preferia")
        || window.contains("prefiro")
        || window.contains("importante")
        || window.contains("prioridade")) {
      return true;
    }
    for (int i = start; i < termStart - 1; i++) {
      if ("de".equals(tokens.get(i)) && "preferencia".equals(tokens.get(i + 1))) {
        return true;
      }
    }
    return false;
  }

  private boolean hasShouldPreferenceAfter(List<String> tokens, int termEnd) {
    int end = Math.min(tokens.size(), termEnd + 6);
    List<String> window = tokens.subList(termEnd, end);
    if (window.isEmpty()) {
      return false;
    }
    Set<String> set = new HashSet<>(window);
    if (SHOULD_AFTER_HINT_TOKENS.stream().anyMatch(set::contains)) {
      return true;
    }
    for (int i = 0; i < window.size() - 2; i++) {
      if ("nice".equals(window.get(i))
          && "to".equals(window.get(i + 1))
          && "have".equals(window.get(i + 2))) {
        return true;
      }
      if ("nao".equals(window.get(i))
          && "e".equals(window.get(i + 1))
          && "obrigatorio".equals(window.get(i + 2))) {
        return true;
      }
      if ("seria".equals(window.get(i)) && "otimo".equals(window.get(i + 1))) {
        return true;
      }
    }
    return false;
  }

  private boolean isPropertyFeatureSoftPreferred(String normalized, List<String> terms) {
    return isPropertyFeatureSoftPreferred(TextNormalizer.tokenize(normalized), terms);
  }

  private boolean isPropertyFeatureSoftPreferred(List<String> tokens, List<String> terms) {
    if (tokens.isEmpty()) {
      return false;
    }
    for (String term : terms) {
      List<String> termTokens = TextNormalizer.tokenize(term);
      if (termTokens.isEmpty() || tokens.size() < termTokens.size()) {
        continue;
      }
      for (int i = 0; i <= tokens.size() - termTokens.size(); i++) {
        if (!matchesAt(tokens, termTokens, i)) {
          continue;
        }
        if (hasSoftPreferenceAfter(tokens, i + termTokens.size())) {
          return true;
        }
      }
    }
    return false;
  }

  private boolean hasSoftPreferenceAfter(List<String> tokens, int termEnd) {
    int end = Math.min(tokens.size(), termEnd + 6);
    List<String> window = tokens.subList(termEnd, end);
    if (window.isEmpty()) {
      return false;
    }
    Set<String> set = new HashSet<>(window);
    if (set.contains("bonus") || set.contains("extra") || set.contains("diferencial")) {
      return true;
    }
    for (int i = 0; i < window.size(); i++) {
      if ("nao".equals(window.get(i)) && i + 1 < window.size() && "obrigatorio".equals(window.get(i + 1))) {
        return true;
      }
      if (i + 2 < window.size()
          && "nice".equals(window.get(i))
          && "to".equals(window.get(i + 1))
          && "have".equals(window.get(i + 2))) {
        return true;
      }
      if (i + 2 < window.size()
          && "nao".equals(window.get(i))
          && "e".equals(window.get(i + 1))
          && "obrigatorio".equals(window.get(i + 2))) {
        return true;
      }
    }
    return false;
  }

  private boolean isConditionalMissingRequired(List<String> tokens, List<String> featureTerms) {
    if (tokens.isEmpty()) {
      return false;
    }
    for (String term : featureTerms) {
      List<String> termTokens = TextNormalizer.tokenize(term);
      if (termTokens.isEmpty() || tokens.size() < termTokens.size()) {
        continue;
      }
      for (int i = 0; i <= tokens.size() - termTokens.size(); i++) {
        if (!matchesAt(tokens, termTokens, i)) {
          continue;
        }
        if (!hasConditionalMissingPrefix(tokens, i)) {
          continue;
        }
        int termEnd = i + termTokens.size();
        int end = Math.min(tokens.size(), termEnd + 5);
        for (int j = termEnd; j < end; j++) {
          if (!"nao".equals(tokens.get(j)) || j + 1 >= end) {
            continue;
          }
          String next = tokens.get(j + 1);
          if ("serve".equals(next) || "presta".equals(next) || "da".equals(next)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private boolean isConditionalMissingOptional(List<String> tokens, List<String> featureTerms) {
    if (tokens.isEmpty()) {
      return false;
    }
    for (String term : featureTerms) {
      List<String> termTokens = TextNormalizer.tokenize(term);
      if (termTokens.isEmpty() || tokens.size() < termTokens.size()) {
        continue;
      }
      for (int i = 0; i <= tokens.size() - termTokens.size(); i++) {
        if (!matchesAt(tokens, termTokens, i)) {
          continue;
        }
        if (!hasConditionalMissingPrefix(tokens, i)) {
          continue;
        }
        int termEnd = i + termTokens.size();
        int end = Math.min(tokens.size(), termEnd + 6);
        for (int j = termEnd; j < end; j++) {
          if ("ok".equals(tokens.get(j)) || "tranquilo".equals(tokens.get(j))) {
            return true;
          }
          if (j + 1 < end && "tudo".equals(tokens.get(j)) && "bem".equals(tokens.get(j + 1))) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private boolean hasConditionalMissingPrefix(List<String> tokens, int termStart) {
    int start = Math.max(0, termStart - 5);
    for (int i = start; i + 2 < termStart; i++) {
      if ("se".equals(tokens.get(i))
          && "nao".equals(tokens.get(i + 1))
          && ("tiver".equals(tokens.get(i + 2)) || "tem".equals(tokens.get(i + 2)))) {
        return true;
      }
    }
    return false;
  }

  private void applyCarFriendlyNegation(String normalized, SearchIntent intent) {
    List<String> roadTerms = List.of("autoestrada", "auto estrada", "via rapida", "rodovia", "vci");
    if (!isNegatedWithinWindow(normalized, roadTerms)) {
      return;
    }
    intent.getLifestyleIntents().remove("CAR_FRIENDLY");
    addAvoidIfMissing(intent, "motorway", FeatureKey.ROAD_MOTORWAY_MIN_M, "lte", 200, 1);
  }

  private boolean isNightlifeStrong(SearchIntent intent) {
    return Optional.ofNullable(intent.getLifestyleIntents().get("NIGHTLIFE")).orElse(0.0) >= 0.7;
  }

  private void addAvoidIfMissing(
      SearchIntent intent, String target, FeatureKey featureKey, int threshold) {
    addAvoidIfMissing(intent, target, featureKey, "lte", threshold, 1);
  }

  private void addAvoidIfMissing(
      SearchIntent intent,
      String target,
      FeatureKey featureKey,
      String operator,
      int value,
      int weight) {
    boolean exists =
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == featureKey
                        && operator.equals(rule.getOperator())
                        && rule.getValue() == value);
    if (exists) {
      return;
    }
    intent.getAvoid().add(
        IntentRule.builder()
            .type(RuleType.AVOID)
            .target(target)
            .featureKey(featureKey)
            .operator(operator)
            .value(value)
            .weight(weight)
            .build());
  }

  private void upsertAvoidRule(
      SearchIntent intent,
      String target,
      FeatureKey featureKey,
      String operator,
      int value,
      int weight) {
    intent.getAvoid().removeIf(rule -> rule.getFeatureKey() == featureKey);
    intent.getAvoid().add(
        IntentRule.builder()
            .type(RuleType.AVOID)
            .target(target)
            .featureKey(featureKey)
            .operator(operator)
            .value(value)
            .weight(weight)
            .build());
  }

  private void addMustIfMissing(
      SearchIntent intent, String target, FeatureKey featureKey, int threshold, int weight) {
    boolean exists =
        intent.getMust().stream()
            .anyMatch(rule -> rule.getFeatureKey() == featureKey && "lte".equals(rule.getOperator()));
    if (exists) return;
    intent.getMust().add(
        IntentRule.builder()
            .type(RuleType.MUST)
            .target(target)
            .featureKey(featureKey)
            .operator("lte")
            .value(threshold)
            .weight(weight)
            .build());
  }

  private void addShouldIfMissing(
      SearchIntent intent,
      String target,
      FeatureKey featureKey,
      String operator,
      int value,
      int weight) {
    if (hasMustFor(intent, featureKey) || hasAvoidFor(intent, featureKey)) {
      return;
    }
    boolean exists =
        intent.getShould().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == featureKey
                        && operator.equals(rule.getOperator())
                        && rule.getValue() == value);
    if (exists) return;
    intent.getShould().add(
        IntentRule.builder()
            .type(RuleType.SHOULD)
            .target(target)
            .featureKey(featureKey)
            .operator(operator)
            .value(value)
            .weight(weight)
            .build());
  }

  private RequestStrength detectRequestStrength(String normalized) {
    if (containsAny(normalized, MUST_SIGNALS)) return RequestStrength.MUST;
    if (containsAny(normalized, SHOULD_WEAK_SIGNALS)) return RequestStrength.SHOULD_WEAK;
    if (containsAny(normalized, SHOULD_STRONG_SIGNALS)) return RequestStrength.SHOULD_STRONG;
    return RequestStrength.NEUTRAL;
  }

  private String pickPreferredMustTarget(String normalized) {
    if (containsAny(normalized, List.of("comboio", "trem", "estacao", "estação"))) {
      return "estacao";
    }
    if (containsAny(normalized, List.of("metro", "metrô"))) {
      return "metro";
    }
    if (containsAny(normalized, List.of("creche", "infantario", "infantário"))) {
      return "creche";
    }
    if (containsAny(normalized, List.of("escola", "colegio", "colégio"))) {
      return "escola";
    }
    return "";
  }

  private boolean hasMustFor(SearchIntent intent, FeatureKey featureKey) {
    return intent.getMust().stream().anyMatch(rule -> rule.getFeatureKey() == featureKey);
  }

  private boolean hasAvoidFor(SearchIntent intent, FeatureKey featureKey) {
    return intent.getAvoid().stream().anyMatch(rule -> rule.getFeatureKey() == featureKey);
  }

  private void resolveRuleConflicts(SearchIntent intent) {
    Set<FeatureKey> avoidKeys = new HashSet<>();
    for (IntentRule rule : intent.getAvoid()) {
      avoidKeys.add(rule.getFeatureKey());
    }
    if (!avoidKeys.isEmpty()) {
      intent.getMust().removeIf(rule -> avoidKeys.contains(rule.getFeatureKey()));
      intent.getShould().removeIf(rule -> avoidKeys.contains(rule.getFeatureKey()));
    }

    Set<FeatureKey> mustKeys = new HashSet<>();
    for (IntentRule rule : intent.getMust()) {
      mustKeys.add(rule.getFeatureKey());
    }
    if (!mustKeys.isEmpty()) {
      intent.getShould().removeIf(rule -> mustKeys.contains(rule.getFeatureKey()));
    }
  }

  private List<TermMatch> findLongestNonOverlappingMatches(String normalizedText, List<String> terms) {
    List<TermMatch> allMatches = new ArrayList<>();
    for (String rawTerm : terms) {
      String term = TextNormalizer.normalize(rawTerm);
      if (term.isBlank()) continue;
      Pattern pattern = Pattern.compile("(?<!\\S)" + Pattern.quote(term) + "(?!\\S)");
      Matcher matcher = pattern.matcher(normalizedText);
      while (matcher.find()) {
        allMatches.add(new TermMatch(term, matcher.start(), matcher.end()));
      }
    }

    allMatches.sort(
        Comparator.comparingInt((TermMatch m) -> m.term().length()).reversed()
            .thenComparingInt(TermMatch::start));

    List<TermMatch> selected = new ArrayList<>();
    for (TermMatch candidate : allMatches) {
      boolean overlaps = false;
      for (TermMatch chosen : selected) {
        if (candidate.start() < chosen.end() && candidate.end() > chosen.start()) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) selected.add(candidate);
    }
    return selected;
  }

  private boolean matchesAt(List<String> tokens, List<String> termTokens, int start) {
    for (int k = 0; k < termTokens.size(); k++) {
      if (!tokens.get(start + k).equals(termTokens.get(k))) {
        return false;
      }
    }
    return true;
  }

  public List<String> tokens(String prompt) {
    return TextNormalizer.tokenize(prompt);
  }

  public List<String> bigrams(String prompt) {
    return TextNormalizer.ngrams(tokens(prompt), 2);
  }

  public List<String> trigrams(String prompt) {
    return TextNormalizer.ngrams(tokens(prompt), 3);
  }

  private static String normalizeForRaw(String prompt) {
    if (prompt == null) return "";
    String lower = prompt.toLowerCase();
    String noAccents = Normalizer.normalize(lower, Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
    return noAccents.replaceAll("\\s+", " ").trim();
  }

  private record MustEntityConfig(List<String> terms, FeatureKey featureKey, int threshold) {}

  private record AvoidEntityConfig(List<String> terms, FeatureKey featureKey, int threshold) {}

  private record ShouldEntityConfig(
      List<String> terms, FeatureKey featureKey, int defaultCount, int weight) {}

  private record MatchAt(String city, int index) {}

  private record AliasMatchAt(List<String> expandedCities, int index) {}

  private record CitySelection(List<String> detectedCities, List<String> excludedCities) {}

  private record TermMatch(String term, int start, int end) {}

  private enum RequestStrength {
    MUST,
    SHOULD_STRONG,
    SHOULD_WEAK,
    NEUTRAL
  }
}
