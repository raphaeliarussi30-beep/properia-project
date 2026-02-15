package com.app.search.adapters.parser;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.app.search.adapters.parser.location.LocationDictionary;
import com.app.search.domain.intent.FeatureKey;
import com.app.search.domain.intent.OfferType;
import com.app.search.domain.intent.PropertyType;
import com.properia.search.infrastructure.config.intent.IntentDefinition;
import com.properia.search.infrastructure.config.intent.IntentLexiconProperties;
import java.util.LinkedHashMap;
import java.util.List;
import org.junit.jupiter.api.Test;

class RuleBasedPromptParserTest {

  private static RuleBasedPromptParser parserWithYamlDetector() {
    IntentLexiconProperties props = new IntentLexiconProperties();
    props.setLifestyleIntents(new LinkedHashMap<>());
    props.setPropertyIntents(new LinkedHashMap<>());

    IntentDefinition family = new IntentDefinition();
    family.setThreshold(4);
    family.setStrong(List.of("familia", "escola"));
    family.setMedium(List.of("criancas"));
    family.setWeak(List.of("putos", "puto", "moleque"));
    props.getLifestyleIntents().put("FAMILY", family);

    IntentDefinition nightlife = new IntentDefinition();
    nightlife.setThreshold(4);
    nightlife.setStrong(List.of("vida noturna"));
    nightlife.setMedium(List.of("bares"));
    nightlife.setWeak(List.of("bar"));
    props.getLifestyleIntents().put("NIGHTLIFE", nightlife);

    IntentDefinition quiet = new IntentDefinition();
    quiet.setThreshold(4);
    quiet.setStrong(
        List.of(
            "tranquilo",
            "tranquila",
            "zona calma",
            "zona bem tranquila",
            "sensivel a barulho",
            "barulho a noite",
            "sem barulho a noite",
            "longe de bares",
            "longe de discotecas"));
    quiet.setMedium(List.of("sossegado", "residencial", "movimento a noite"));
    quiet.setWeak(List.of("calmo"));
    props.getLifestyleIntents().put("QUIET", quiet);

    IntentDefinition carFriendly = new IntentDefinition();
    carFriendly.setThreshold(4);
    carFriendly.setStrong(List.of("autoestrada", "via rapida", "acesso rodoviario"));
    carFriendly.setMedium(List.of("acesso rapido"));
    carFriendly.setWeak(List.of("carro"));
    props.getLifestyleIntents().put("CAR_FRIENDLY", carFriendly);

    IntentDefinition shortTermRental = new IntentDefinition();
    shortTermRental.setThreshold(5);
    shortTermRental.setStrong(List.of("alojamento local", "airbnb", "curta duracao"));
    shortTermRental.setMedium(List.of("temporada", "turistico"));
    shortTermRental.setWeak(List.of("temporario"));
    props.getLifestyleIntents().put("SHORT_TERM_RENTAL", shortTermRental);

    IntentDefinition beach = new IntentDefinition();
    beach.setThreshold(4);
    beach.setStrong(List.of("perto da praia", "proximo da praia", "beira mar"));
    beach.setMedium(List.of("praia", "orla"));
    beach.setWeak(List.of("mar"));
    props.getLifestyleIntents().put("BEACH", beach);

    IntentDefinition tourism = new IntentDefinition();
    tourism.setThreshold(4);
    tourism.setStrong(List.of("evitar turismo", "sem turismo"));
    tourism.setMedium(List.of("turistico", "turismo", "zona turistica"));
    tourism.setWeak(List.of("turistas"));
    props.getLifestyleIntents().put("TOURISM", tourism);

    IntentDefinition affordable = new IntentDefinition();
    affordable.setThreshold(4);
    affordable.setStrong(List.of("barato"));
    affordable.setMedium(List.of("orcamento"));
    affordable.setWeak(List.of("economico"));
    props.getPropertyIntents().put("AFFORDABLE", affordable);

    IntentDefinition luxury = new IntentDefinition();
    luxury.setThreshold(5);
    luxury.setStrong(List.of("luxo", "alto padrao"));
    luxury.setMedium(List.of("premium"));
    luxury.setWeak(List.of("sofisticado"));
    props.getPropertyIntents().put("LUXURY", luxury);

    return new RuleBasedPromptParser(new LexiconYamlIntentDetector(props), new LocationDictionary());
  }

  @Test
  void shouldParseMainPromptWithFixedPriceAndAvoidOperator() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent =
        parser.parse(
            "Quero arrendar T3 em Lisboa, até 1500, raio de 1km, perto do metro e evitar bares");

    assertEquals(3, intent.getConstraints().getRoomsMin());
    assertEquals(1500, intent.getConstraints().getPriceMax());
    assertEquals(1000, intent.getConstraints().getRadiusMeters());
    assertEquals("lisboa", intent.getConstraints().getCity());
    assertEquals(OfferType.RENT, intent.getConstraints().getOfferType());

    assertTrue(
        intent.getMust().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 900));
    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.FOOD_BAR_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 150));
  }

  @Test
  void shouldParsePriceWithThousandSeparator() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("até 1.500€ em lisboa");
    assertEquals(1500, intent.getConstraints().getPriceMax());
  }

  @Test
  void shouldCreateAvoidRuleForEvitarBares() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("evitar bares");
    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.FOOD_BAR_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 150));
  }

  @Test
  void shouldCreateMustRuleForPertoDoMetro() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("perto do metro");
    assertTrue(
        intent.getMust().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 900));
  }

  @Test
  void shouldNotActivateFamilyWithOnlyWeakTerms() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("meus putos");
    assertFalse(intent.getLifestyleIntents().containsKey("FAMILY"));
  }

  @Test
  void shouldActivateFamilyWhenWeakPlusSchoolTerm() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("meus putos e escola");
    assertTrue(intent.getLifestyleIntents().containsKey("FAMILY"));
  }

  @Test
  void shouldDetectFamilyFromAccentPrompt() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("quero um apartamento para família");
    assertTrue(intent.getLifestyleIntents().containsKey("FAMILY"));
    assertTrue(intent.getLifestyleIntents().get("FAMILY") > 0.0);
  }

  @Test
  void shouldParsePriceMaxRequiredVariants() {
    RuleBasedPromptParser parser = parserWithYamlDetector();

    assertEquals(1500, parser.parse("até 1500,").getConstraints().getPriceMax());
    assertEquals(1500, parser.parse("até 1500€").getConstraints().getPriceMax());
    assertEquals(1500, parser.parse("até 1.500").getConstraints().getPriceMax());
    assertEquals(2000, parser.parse("max 2000").getConstraints().getPriceMax());
    assertEquals(950, parser.parse("<= 950").getConstraints().getPriceMax());
  }

  @Test
  void shouldHandleNegationForNightlifeAndAvoidRules() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    String prompt =
        "Quero comprar T4 no Porto ou Matosinhos, até 650000€, raio de 2km. Tenho dois filhos pequenos, então preciso de escola e creche perto, zona calma e segura, bairro residencial e pouco barulho. Quero também bastante áreas verdes e parques, e supermercado (Mercadona ou Continente) e hospital/farmácia próximos. Não quero vida noturna, nem bares, nem discoteca/boate por perto. Tenho carro, então quero fácil acesso à autoestrada e garagem ou vaga coberta. O imóvel precisa ter varanda ou terraço, aceitar pets (tenho cachorro), elevador, condomínio fechado e se possível vista mar. Não precisa ser luxo exagerado, mas pode ser alto padrão.";

    var intent = parser.parse(prompt);

    assertFalse(intent.getLifestyleIntents().containsKey("NIGHTLIFE"));

    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.FOOD_BAR_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 150));
    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.FOOD_NIGHTCLUB_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 250));

    assertFalse(
        intent.getShould().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.FOOD_BAR_COUNT_1000M));
    assertTrue(
        intent.getShould().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.LEISURE_PARK_COUNT_1000M));
  }

  @Test
  void shouldAttenuateLuxuryWhenPromptHasPartialNegation() {
    RuleBasedPromptParser parser = parserWithYamlDetector();

    var negated = parser.parse("Não precisa ser luxo exagerado, mas pode ser alto padrão.");
    var positive = parser.parse("Quero luxo e alto padrão.");

    assertTrue(negated.getPropertyIntents().containsKey("LUXURY"));
    assertTrue(positive.getPropertyIntents().containsKey("LUXURY"));

    double negatedConfidence = negated.getPropertyIntents().get("LUXURY");
    double positiveConfidence = positive.getPropertyIntents().get("LUXURY");
    assertTrue(negatedConfidence < positiveConfidence);
  }

  @Test
  void shouldExtractAlternativeCitiesWithOuConnector() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Quero comprar no Porto ou Matosinhos");

    assertEquals("porto", intent.getConstraints().getCity());
    assertEquals(List.of("porto", "matosinhos"), intent.getConstraints().getCities());
    assertTrue(intent.getConstraints().getExcludedCities().isEmpty());
  }

  @Test
  void shouldExtractAlternativeCitiesWithSlashConnector() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Quero comprar em Porto / Matosinhos");

    assertEquals("porto", intent.getConstraints().getCity());
    assertEquals(List.of("porto", "matosinhos"), intent.getConstraints().getCities());
  }

  @Test
  void shouldExtractAlternativeCitiesWithEConnector() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Quero comprar em Porto e Matosinhos");

    assertEquals("porto", intent.getConstraints().getCity());
    assertEquals(List.of("porto", "matosinhos"), intent.getConstraints().getCities());
  }

  @Test
  void shouldExtractExplicitCitiesWithoutDependingOnConnectorPattern() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Quero arrendar T2 em Lisboa e Cascais, até 1200");

    assertEquals("lisboa", intent.getConstraints().getCity());
    assertEquals(List.of("lisboa", "cascais"), intent.getConstraints().getCities());
  }

  @Test
  void shouldExpandGrandeLisboaAliasWhenNoExplicitCityIsPresent() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Quero comprar em Grande Lisboa ate 300000");

    assertEquals("lisboa", intent.getConstraints().getCity());
    assertEquals(
        List.of("lisboa", "oeiras", "cascais", "amadora", "sintra"),
        intent.getConstraints().getCities());
  }

  @Test
  void shouldExpandLinhaDeCascaisAliasUsingAliasOrder() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Procuro algo na linha de Cascais");

    assertEquals("cascais", intent.getConstraints().getCity());
    assertEquals(List.of("cascais", "oeiras", "lisboa"), intent.getConstraints().getCities());
  }

  @Test
  void shouldNotMatchPortoInsideAeroporto() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Quero algo perto do aeroporto de Lisboa");

    assertEquals("lisboa", intent.getConstraints().getCity());
    assertEquals(List.of("lisboa"), intent.getConstraints().getCities());
    assertFalse(intent.getConstraints().getCities().contains("porto"));
  }

  @Test
  void shouldParseRadiusVariantsRobustly() {
    RuleBasedPromptParser parser = parserWithYamlDetector();

    assertEquals(900, parser.parse("raio 900m").getConstraints().getRadiusMeters());
    assertEquals(900, parser.parse("raio de 900 m").getConstraints().getRadiusMeters());
    assertEquals(1500, parser.parse("raio de 1.5km").getConstraints().getRadiusMeters());
    assertEquals(1500, parser.parse("raio 1,5km").getConstraints().getRadiusMeters());
    assertEquals(800, parser.parse("raio de 0.8km").getConstraints().getRadiusMeters());
    assertEquals(800, parser.parse("raio de 800m").getConstraints().getRadiusMeters());
    assertEquals(1500, parser.parse("num raio de 1.5km").getConstraints().getRadiusMeters());
    assertEquals(900, parser.parse("raio 900").getConstraints().getRadiusMeters());
  }

  @Test
  void shouldNegateShortTermRentalIntentWhenPromptDeniesIt() {
    RuleBasedPromptParser parser = parserWithYamlDetector();

    var intent = parser.parse("Não quero nada de alojamento local/Airbnb");
    assertFalse(intent.getLifestyleIntents().containsKey("SHORT_TERM_RENTAL"));
  }

  @Test
  void shouldNotCreateMustForTransportWhenUserDismissesNeed() {
    RuleBasedPromptParser parser = parserWithYamlDetector();

    var first = parser.parse("Quero algo perto de metro, mas não me importo com metro");
    assertFalse(
        first.getMust().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M));

    var second = parser.parse("Procuro perto da estação, mas não preciso de estação");
    assertFalse(
        second.getMust().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.TRANSPORT_STATION_MIN_M));

    var third = parser.parse("Quero perto do comboio, mas dispenso comboio");
    assertFalse(
        third.getMust().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.TRANSPORT_STATION_MIN_M));
  }

  @Test
  void shouldCreateAvoidRulesForSemVidaNoturna() {
    RuleBasedPromptParser parser = parserWithYamlDetector();

    var intent = parser.parse("Quero algo sem vida noturna");
    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.FOOD_BAR_MIN_M));
    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.FOOD_NIGHTCLUB_MIN_M));
  }

  @Test
  void shouldExcludeNegatedCityFromDetectedCities() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("quero um apartamento legal T2 no porto não quero matosinhos");

    assertEquals("porto", intent.getConstraints().getCity());
    assertEquals(List.of("porto"), intent.getConstraints().getCities());
    assertEquals(List.of("matosinhos"), intent.getConstraints().getExcludedCities());
  }

  @Test
  void shouldDetectQuietForLugarTranquiloPrompt() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent =
        parser.parse("preciso de uma moradia T3 perto de escolas e de farmacias lugar tranquilo para arrendar");

    assertTrue(intent.getLifestyleIntents().containsKey("QUIET"));
    assertTrue(intent.getLifestyleIntents().get("QUIET") > 0.0);
    assertEquals(3, intent.getConstraints().getRoomsMin());
    assertEquals(OfferType.RENT, intent.getConstraints().getOfferType());
    assertEquals(PropertyType.HOUSE, intent.getConstraints().getPropertyType());
  }

  @Test
  void shouldDetectApartmentPropertyType() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("quero um apartamento T2 para arrendar em lisboa");
    assertEquals(PropertyType.APARTMENT, intent.getConstraints().getPropertyType());
  }

  @Test
  void shouldCreateHealthcareAsShouldWhenNotExplicitlyMandatory() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent =
        parser.parse(
            "Quero comprar T4 no Porto, raio de 2km, preciso de escola perto e tambem hospital/farmacia proximos");

    assertTrue(
        intent.getShould().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.HEALTH_PHARMACY_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 800
                        && rule.getWeight() == 3));
    assertTrue(
        intent.getShould().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.HEALTH_HOSPITAL_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 5000
                        && rule.getWeight() == 2));
    assertFalse(
        intent.getMust().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.HEALTH_HOSPITAL_MIN_M));
    assertFalse(
        intent.getMust().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.HEALTH_PHARMACY_MIN_M));
  }

  @Test
  void shouldKeepHealthcareAsMustWhenExplicitlyMandatory() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("preciso de hospital perto");

    assertTrue(
        intent.getMust().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.HEALTH_HOSPITAL_MIN_M
                        && "lte".equals(rule.getOperator())));
  }

  @Test
  void shouldCreateTourismAvoidAndReinforcedNightlifeAvoid() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("quero evitar zonas turisticas e barulho a noite sem vida noturna");

    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.TOURISM_SPOTS_COUNT_1500M
                        && "gte".equals(rule.getOperator())
                        && rule.getValue() == 3
                        && rule.getWeight() == 2));
    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.FOOD_BAR_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 400
                        && rule.getWeight() == 2));
    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.FOOD_NIGHTCLUB_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 1000
                        && rule.getWeight() == 3));
  }

  @Test
  void shouldCreateBeachMustRuleUsingRadiusOrDefault() {
    RuleBasedPromptParser parser = parserWithYamlDetector();

    var withRadius = parser.parse("quero algo perto da praia, raio de 2km");
    assertTrue(
        withRadius.getMust().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.BEACH_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 2000
                        && rule.getWeight() == 3));

    var withoutRadius = parser.parse("quero algo beira mar");
    assertTrue(
        withoutRadius.getMust().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.BEACH_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 1500
                        && rule.getWeight() == 3));
  }

  @Test
  void shouldCreateCarShouldRules() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("quero acesso rapido a autoestrada e estacionamento facil");

    assertTrue(
        intent.getShould().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.ROAD_MOTORWAY_LINK_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 1500
                        && rule.getWeight() == 2));
    assertTrue(
        intent.getShould().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.AMENITY_PARKING_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 600
                        && rule.getWeight() == 2));
  }

  @Test
  void shouldCreateTourismAvoidDensityRuleWhenTourismIsNegated() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("quero apartamento e evitar zona turistica");

    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.TOURISM_SPOTS_COUNT_1500M
                        && "gte".equals(rule.getOperator())
                        && rule.getValue() == 3
                        && rule.getWeight() == 2));
  }

  @Test
  void shouldHandleTransportOrWithoutHardAnd() {
    // OR de transporte deve evitar AND rígido em MUST.
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent =
        parser.parse(
            "Procuro arrendar T2 em Porto ou Gaia, ate 1300€, num raio de 900m. Quero perto do metro ou estacao (uso comboio).");

    assertEquals(List.of("porto", "gaia"), intent.getConstraints().getCities());

    long transportMustCount =
        intent.getMust().stream()
            .filter(
                rule ->
                    rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M
                        || rule.getFeatureKey() == FeatureKey.TRANSPORT_STATION_MIN_M)
            .count();
    assertTrue(transportMustCount <= 1);

    assertTrue(
        intent.getShould().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M
                        && "lte".equals(rule.getOperator())));
    assertTrue(
        intent.getShould().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.TRANSPORT_STATION_MIN_M
                        && "lte".equals(rule.getOperator())));
  }

  @Test
  void shouldApplyMandatoryVsPreferentialHealthcarePerPhrase() {
    // "preciso" em farmacia => MUST; "gostaria" em hospital => SHOULD.
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Preciso de farmacia perto, mas gostaria de hospital por perto.");

    assertTrue(
        intent.getMust().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.HEALTH_PHARMACY_MIN_M
                        && "lte".equals(rule.getOperator())));
    assertTrue(
        intent.getShould().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.HEALTH_HOSPITAL_MIN_M
                        && "lte".equals(rule.getOperator())));
    assertFalse(
        intent.getMust().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.HEALTH_HOSPITAL_MIN_M));
  }

  @Test
  void shouldCreateTransportAndParksShouldRulesForDailyPublicTransportPrompt() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent =
        parser.parse(
            "Procuro um apartamento para alugar ideal para quem usa transporte público todos os dias, gosta de parques para correr, academia próxima e supermercados acessíveis a pé. Se tiver piscina e garagem é um diferencial.");

    assertTrue(
        intent.getShould().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 900));
    assertTrue(
        intent.getShould().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.LEISURE_PARK_COUNT_1000M
                        && "gte".equals(rule.getOperator())
                        && rule.getValue() == 2));
  }

  @Test
  void shouldAvoidNightlifeWithReinforcedThresholdsWithoutRedundantQuietProxies() {
    // Se já existe AVOID para nightlife, não duplicar proxies quiet_* de bar/nightclub.
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Quero zona tranquila e silenciosa, evitar bares e discotecas (sem vida noturna).");

    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.FOOD_BAR_MIN_M
                        && rule.getValue() == 400
                        && rule.getWeight() >= 2));
    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.FOOD_NIGHTCLUB_MIN_M
                        && rule.getValue() == 1000
                        && rule.getWeight() >= 3));
    assertFalse(
        intent.getShould().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.FOOD_BAR_MIN_M
                        || rule.getFeatureKey() == FeatureKey.FOOD_NIGHTCLUB_MIN_M));
  }

  @Test
  void shouldExtractListingPropertyFeaturesWithRequiredAndPreferred() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent =
        parser.parse(
            "Quero comprar T4. Preciso obrigatoriamente de garagem e elevador. Se tiver vista mar e varanda melhor ainda. Mobilado de preferencia.");

    assertTrue(intent.getRequiredPropertyFeatures().contains("GARAGEM"));
    assertTrue(intent.getRequiredPropertyFeatures().contains("ELEVADOR"));
    assertTrue(intent.getPreferredPropertyFeatures().contains("VISTA_MAR"));
    assertTrue(intent.getPreferredPropertyFeatures().contains("VARANDA"));
    assertTrue(intent.getPreferredPropertyFeatures().contains("MOBILADO"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("GARAGEM"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("ELEVADOR"));
  }

  @Test
  void shouldExtractListingPropertyFeaturesWithAvoided() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Arrendar T2 sem piscina e sem garagem.");

    assertTrue(intent.getAvoidedPropertyFeatures().contains("PISCINA"));
    assertTrue(intent.getAvoidedPropertyFeatures().contains("GARAGEM"));
    assertFalse(intent.getRequiredPropertyFeatures().contains("PISCINA"));
    assertFalse(intent.getPreferredPropertyFeatures().contains("PISCINA"));
  }

  @Test
  void shouldKeepBuyOfferTypeAndRemoveMetroRulesWhenMetroIsIndifferent() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent =
        parser.parse(
            "Quero comprar T4 em Porto, tanto faz metro, arrendamento de curta duracao.");

    assertEquals(OfferType.BUY, intent.getConstraints().getOfferType());
    assertFalse(
        intent.getMust().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M));
    assertFalse(
        intent.getShould().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M));
  }

  @Test
  void shouldSetGarageRequiredAndPoolPreferredFromMandatoryVsBonus() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Garagem é obrigatória. Piscina é um bônus.");

    assertTrue(intent.getRequiredPropertyFeatures().contains("GARAGEM"));
    assertFalse(intent.getPreferredPropertyFeatures().contains("GARAGEM"));
    assertTrue(intent.getPreferredPropertyFeatures().contains("PISCINA"));
    assertFalse(intent.getRequiredPropertyFeatures().contains("PISCINA"));
  }

  @Test
  void shouldBoostQuietForSensitiveToNoisePrompt() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Sou sensível a barulho, quero zona bem tranquila à noite");

    assertTrue(intent.getLifestyleIntents().containsKey("QUIET"));
    assertTrue(intent.getLifestyleIntents().get("QUIET") >= 0.7);
  }

  @Test
  void shouldNotMarkCarFriendlyWhenRoadAccessIsNegatedAndShouldAddAvoid() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Evitar autoestrada/vias rápidas");

    assertFalse(intent.getLifestyleIntents().containsKey("CAR_FRIENDLY"));
    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.ROAD_MOTORWAY_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 200));
  }

  @Test
  void shouldKeepRegressionBehaviorForSimplePromptWithoutNewPhrases() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("quero um apartamento T2 para arrendar em lisboa");

    assertEquals(PropertyType.APARTMENT, intent.getConstraints().getPropertyType());
    assertEquals(OfferType.RENT, intent.getConstraints().getOfferType());
    assertEquals("lisboa", intent.getConstraints().getCity());
  }

  @Test
  void shouldKeepMetroAsMustAndPharmacyAsShouldWhenOnlyMetroIsEssential() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Metro é essencial. Farmácia perto seria bom.");

    assertTrue(
        intent.getMust().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M));
    assertTrue(
        intent.getShould().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.HEALTH_PHARMACY_MIN_M));
    assertFalse(
        intent.getMust().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.HEALTH_PHARMACY_MIN_M));
  }

  @Test
  void shouldKeepPoolPreferredWhenPromptSaysNotMandatory() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Piscina seria ótimo, mas não é obrigatório.");

    assertTrue(intent.getPreferredPropertyFeatures().contains("PISCINA"));
    assertFalse(intent.getRequiredPropertyFeatures().contains("PISCINA"));
  }

  @Test
  void shouldKeepOnlyStrongNightlifeBarRuleWhenNightlifeIsStrong() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Quero vida noturna e bares por perto.");

    long weakBarRules =
        intent.getShould().stream()
            .filter(
                rule ->
                    rule.getFeatureKey() == FeatureKey.FOOD_BAR_COUNT_1000M
                        && "gte".equals(rule.getOperator())
                        && rule.getValue() == 1)
            .count();
    long strongBarRules =
        intent.getShould().stream()
            .filter(
                rule ->
                    rule.getFeatureKey() == FeatureKey.FOOD_BAR_COUNT_1000M
                        && "gte".equals(rule.getOperator())
                        && rule.getValue() == 4)
            .count();

    assertEquals(0, weakBarRules);
    assertEquals(1, strongBarRules);
  }

  @Test
  void shouldPreserveLegacyPromptOutputForMainScenario() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent =
        parser.parse(
            "Quero arrendar T3 em Lisboa, até 1500, raio de 1km, perto do metro e evitar bares");

    assertEquals(3, intent.getConstraints().getRoomsMin());
    assertEquals(1500, intent.getConstraints().getPriceMax());
    assertEquals(1000, intent.getConstraints().getRadiusMeters());
    assertEquals("lisboa", intent.getConstraints().getCity());
    assertEquals(OfferType.RENT, intent.getConstraints().getOfferType());
    assertTrue(
        intent.getMust().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 900));
    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.FOOD_BAR_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 150));
  }

  @Test
  void shouldInferRentFromMonthlyPriceSignalWithoutExplicitBuyRentWord() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Quero T2 no Porto até 1500€/mês, garagem obrigatória.");

    assertEquals(OfferType.RENT, intent.getConstraints().getOfferType());
  }

  @Test
  void shouldInferRentFromWeakSignalsWhenNoBuySignalIsPresent() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Quero T2 no Porto até 1500€, com garagem.");

    assertEquals(OfferType.RENT, intent.getConstraints().getOfferType());
  }

  @Test
  void shouldCreateAvoidForStationWhenStationTermsAreNegated() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent =
        parser.parse("Quero metro muito perto, mas longe de estacoes de comboio barulhentas.");

    assertTrue(
        intent.getMust().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M));
    assertFalse(
        intent.getMust().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.TRANSPORT_STATION_MIN_M));
    assertFalse(
        intent.getShould().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.TRANSPORT_STATION_MIN_M));
    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.TRANSPORT_STATION_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 1200));
  }

  @Test
  void shouldKeepExplicitBuyRentBehaviorUnchanged() {
    RuleBasedPromptParser parser = parserWithYamlDetector();

    var buyIntent = parser.parse("Quero comprar T2 no Porto até 300000");
    var rentIntent = parser.parse("Quero arrendar T2 no Porto até 1500");

    assertEquals(OfferType.BUY, buyIntent.getConstraints().getOfferType());
    assertEquals(OfferType.RENT, rentIntent.getConstraints().getOfferType());
  }

  @Test
  void shouldNotPropagateDispensoStationNegationToGarageAndPoolFeatures() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("dispenso comboio/estação. Garagem obrigatória. Piscina é bônus.");

    assertTrue(intent.getRequiredPropertyFeatures().contains("GARAGEM"));
    assertTrue(intent.getPreferredPropertyFeatures().contains("PISCINA"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("GARAGEM"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("PISCINA"));
  }

  @Test
  void shouldCreateNightclubAvoidWhenPromptSaysNaoQueroDiscotecas() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("não quero discotecas");

    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.FOOD_NIGHTCLUB_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 250));
  }

  @Test
  void shouldKeepLegacyPromptBehaviorForMetroAndBars() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent =
        parser.parse(
            "Quero arrendar T3 em Lisboa, até 1500, raio de 1km, perto do metro e evitar bares");

    assertTrue(
        intent.getMust().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 900));
    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.FOOD_BAR_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 150));
  }

  @Test
  void shouldScopeNegationAndPreferencesBySentenceForPropertyFeatures() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("dispenso comboio/estação. garagem obrigatória. piscina é bônus.");

    assertTrue(intent.getRequiredPropertyFeatures().contains("GARAGEM"));
    assertTrue(intent.getPreferredPropertyFeatures().contains("PISCINA"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("GARAGEM"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("PISCINA"));
    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.TRANSPORT_STATION_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 1200));
  }

  @Test
  void shouldKeepPharmacyAsShouldWhenEssentialIsInAnotherSentence() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("metro é essencial. farmácia perto seria bom.");

    assertTrue(
        intent.getShould().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.HEALTH_PHARMACY_MIN_M));
    assertFalse(
        intent.getMust().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.HEALTH_PHARMACY_MIN_M));
  }

  @Test
  void shouldKeepRegressionOutputsForKnownPromptsWithSentenceScopedParsing() {
    RuleBasedPromptParser parser = parserWithYamlDetector();

    var promptOne =
        parser.parse(
            "Quero arrendar T3 em Lisboa, até 1500, raio de 1km, perto do metro e evitar bares");
    assertEquals(OfferType.RENT, promptOne.getConstraints().getOfferType());
    assertTrue(
        promptOne.getMust().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M));
    assertTrue(
        promptOne.getAvoid().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.FOOD_BAR_MIN_M));

    var promptTwo = parser.parse("Quero comprar no Porto ou Matosinhos");
    assertEquals(OfferType.BUY, promptTwo.getConstraints().getOfferType());
    assertEquals(List.of("porto", "matosinhos"), promptTwo.getConstraints().getCities());
  }

  @Test
  void shouldPrioritizeAvoidOverMustAndShouldForSameFeatureKey() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("preciso de estacao perto. evitar estacao.");

    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.TRANSPORT_STATION_MIN_M));
    assertFalse(
        intent.getMust().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.TRANSPORT_STATION_MIN_M));
    assertFalse(
        intent.getShould().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.TRANSPORT_STATION_MIN_M));
  }

  @Test
  void shouldPrioritizeMustOverShouldForSameFeatureKey() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("quero metro perto. preciso de metro perto.");

    assertTrue(
        intent.getMust().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M));
    assertFalse(
        intent.getShould().stream()
            .anyMatch(rule -> rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M));
  }

  @Test
  void shouldKeepLegacyPromptOutputAfterConflictResolution() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent =
        parser.parse(
            "Quero arrendar T3 em Lisboa, até 1500, raio de 1km, perto do metro e evitar bares");

    assertEquals(3, intent.getConstraints().getRoomsMin());
    assertEquals(1500, intent.getConstraints().getPriceMax());
    assertEquals(1000, intent.getConstraints().getRadiusMeters());
    assertEquals("lisboa", intent.getConstraints().getCity());
    assertEquals(OfferType.RENT, intent.getConstraints().getOfferType());
    assertTrue(
        intent.getMust().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.TRANSPORT_METRO_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 900));
    assertTrue(
        intent.getAvoid().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.FOOD_BAR_MIN_M
                        && "lte".equals(rule.getOperator())
                        && rule.getValue() == 150));
  }

  @Test
  void shouldNeutralizeIndifferentVarandaWhileKeepingOtherPropertyFeatureSignals() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Não faço questão de varanda. Garagem é obrigatória. Piscina é bônus.");

    assertTrue(intent.getRequiredPropertyFeatures().contains("GARAGEM"));
    assertTrue(intent.getPreferredPropertyFeatures().contains("PISCINA"));
    assertFalse(intent.getPreferredPropertyFeatures().contains("VARANDA"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("VARANDA"));
  }

  @Test
  void shouldNeutralizeIndifferentElevadorAndKeepGarageSignal() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Tanto faz elevador, mas quero garagem.");

    assertFalse(intent.getRequiredPropertyFeatures().contains("ELEVADOR"));
    assertFalse(intent.getPreferredPropertyFeatures().contains("ELEVADOR"));
    assertTrue(
        intent.getRequiredPropertyFeatures().contains("GARAGEM")
            || intent.getPreferredPropertyFeatures().contains("GARAGEM"));
  }

  @Test
  void shouldKeepVarandaPreferredForLegacyQueroVarandaPrompt() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("quero varanda");

    assertTrue(intent.getPreferredPropertyFeatures().contains("VARANDA"));
  }

  @Test
  void shouldTreatNaoAceitoSemFeatureAsRequired() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Não aceito imóvel sem elevador. Garagem é importante.");

    assertTrue(intent.getRequiredPropertyFeatures().contains("ELEVADOR"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("ELEVADOR"));
  }

  @Test
  void shouldTreatMultipleDoubleNegationPatternsAsRequiredFeatures() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Não quero sem garagem e não fico sem elevador.");

    assertTrue(intent.getRequiredPropertyFeatures().contains("GARAGEM"));
    assertTrue(intent.getRequiredPropertyFeatures().contains("ELEVADOR"));
  }

  @Test
  void shouldKeepSimpleNegationAsAvoidedFeature() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Quero um imóvel sem piscina.");

    assertTrue(intent.getAvoidedPropertyFeatures().contains("PISCINA"));
    assertFalse(intent.getRequiredPropertyFeatures().contains("PISCINA"));
  }

  @Test
  void shouldTreatNaoAceitoImovelSemElevadorAsRequired() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Não aceito imóvel sem elevador.");

    assertTrue(intent.getRequiredPropertyFeatures().contains("ELEVADOR"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("ELEVADOR"));
  }

  @Test
  void shouldSetRentWhenPromptHasRentSignalAndNegatedBuy() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("Quero arrendar (não comprar) T2 no Porto até 1500.");

    assertEquals(OfferType.RENT, intent.getConstraints().getOfferType());
  }

  @Test
  void shouldSetGarageRequiredForNaoFicoSemGaragem() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("não fico sem garagem");

    assertTrue(intent.getRequiredPropertyFeatures().contains("GARAGEM"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("GARAGEM"));
  }

  @Test
  void shouldKeepPoolPreferredWhenBonusAndNaoEObrigatorio() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("piscina e bonus, nao e obrigatorio");

    assertTrue(intent.getPreferredPropertyFeatures().contains("PISCINA"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("PISCINA"));
  }

  @Test
  void shouldExtractExcludedCitiesForNaoQueroEmAndNem() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("não quero em Maia nem Gondomar");

    assertTrue(intent.getConstraints().getExcludedCities().contains("maia"));
    assertTrue(intent.getConstraints().getExcludedCities().contains("gondomar"));
  }

  @Test
  void shouldKeepPortoAsMainCityWhenExcludingMaiaAndGondomar() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent =
        parser.parse("quero no porto perto do metro, mas nao quero em maia nem gondomar");

    assertEquals("porto", intent.getConstraints().getCity());
    assertTrue(intent.getConstraints().getExcludedCities().contains("maia"));
    assertTrue(intent.getConstraints().getExcludedCities().contains("gondomar"));
    assertFalse(intent.getConstraints().getExcludedCities().contains("porto"));
  }

  @Test
  void shouldRequireGarageForNaoFicoSemGaragemPrompt() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("não fico sem garagem");

    assertTrue(intent.getRequiredPropertyFeatures().contains("GARAGEM"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("GARAGEM"));
  }

  @Test
  void shouldPreferPoolForBonusNaoEObrigatorioPrompt() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("piscina é bônus, não é obrigatório");

    assertTrue(intent.getPreferredPropertyFeatures().contains("PISCINA"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("PISCINA"));
  }

  @Test
  void shouldKeepVarandaAndVistaMarNeutralWhenIndifferent() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("varanda tanto faz, vista mar indiferente");

    assertFalse(intent.getRequiredPropertyFeatures().contains("VARANDA"));
    assertFalse(intent.getPreferredPropertyFeatures().contains("VARANDA"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("VARANDA"));
    assertFalse(intent.getRequiredPropertyFeatures().contains("VISTA_MAR"));
    assertFalse(intent.getPreferredPropertyFeatures().contains("VISTA_MAR"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("VISTA_MAR"));
  }

  @Test
  void shouldSetGarageRequiredForNaoAceitoSemGaragem() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("não aceito sem garagem");

    assertTrue(intent.getRequiredPropertyFeatures().contains("GARAGEM"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("GARAGEM"));
  }

  @Test
  void shouldSetGarageRequiredForSeNaoTiverGaragemNaoServe() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("se não tiver garagem não serve");

    assertTrue(intent.getRequiredPropertyFeatures().contains("GARAGEM"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("GARAGEM"));
  }

  @Test
  void shouldNotAvoidPoolForSeNaoTiverPiscinaTudoBem() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("se não tiver piscina tudo bem");

    assertFalse(intent.getAvoidedPropertyFeatures().contains("PISCINA"));
  }

  @Test
  void shouldRequireGarageForNaoAceitoSemGaragem() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("não aceito sem garagem");

    assertTrue(intent.getRequiredPropertyFeatures().contains("GARAGEM"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("GARAGEM"));
  }

  @Test
  void shouldRequireElevadorForNaoFicoSemElevador() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("não fico sem elevador");

    assertTrue(intent.getRequiredPropertyFeatures().contains("ELEVADOR"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("ELEVADOR"));
  }

  @Test
  void shouldRequireGarageForTemQueTerGaragem() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("tem que ter garagem");

    assertTrue(intent.getRequiredPropertyFeatures().contains("GARAGEM"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("GARAGEM"));
  }

  @Test
  void shouldAvoidPoolForSemPiscina() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("sem piscina");

    assertTrue(intent.getAvoidedPropertyFeatures().contains("PISCINA"));
  }

  @Test
  void shouldAvoidVarandaForDispensoVaranda() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("dispenso varanda");

    assertTrue(intent.getAvoidedPropertyFeatures().contains("VARANDA"));
  }

  @Test
  void shouldAvoidElevadorForNaoQueroElevador() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("não quero elevador");

    assertTrue(intent.getAvoidedPropertyFeatures().contains("ELEVADOR"));
  }

  @Test
  void shouldRequireGarageForNaoAceitoSemFeature() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("não aceito sem garagem");

    assertTrue(intent.getRequiredPropertyFeatures().contains("GARAGEM"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("GARAGEM"));
  }

  @Test
  void shouldRequireElevadorForNaoFicoSemFeature() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("não fico sem elevador");

    assertTrue(intent.getRequiredPropertyFeatures().contains("ELEVADOR"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("ELEVADOR"));
  }

  @Test
  void shouldRequireGarageForNaoServeSemFeature() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("não serve sem garagem");

    assertTrue(intent.getRequiredPropertyFeatures().contains("GARAGEM"));
    assertFalse(intent.getAvoidedPropertyFeatures().contains("GARAGEM"));
  }

  @Test
  void shouldAvoidPoolForSemFeaturePrompt() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("sem piscina");

    assertTrue(intent.getAvoidedPropertyFeatures().contains("PISCINA"));
  }

  @Test
  void shouldAvoidVarandaForDispensoFeaturePrompt() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("dispenso varanda");

    assertTrue(intent.getAvoidedPropertyFeatures().contains("VARANDA"));
  }

  @Test
  void shouldAvoidElevadorForNaoQueroFeaturePrompt() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("não quero elevador");

    assertTrue(intent.getAvoidedPropertyFeatures().contains("ELEVADOR"));
  }

  @Test
  void shouldPreferFeaturesWhenPromptUsesComConnector() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("apartamento com vista mar e varanda");

    assertTrue(intent.getPreferredPropertyFeatures().contains("VISTA_MAR"));
    assertTrue(intent.getPreferredPropertyFeatures().contains("VARANDA"));
  }

  @Test
  void shouldAvoidPoolWhenPromptSaysEvitarPiscina() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("moradia T3 com garagem e evitar piscina");

    assertTrue(intent.getPreferredPropertyFeatures().contains("GARAGEM"));
    assertTrue(intent.getAvoidedPropertyFeatures().contains("PISCINA"));
  }

  @Test
  void shouldPreferMobiladoWhenUsedAsPropertyDescriptor() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("apartamento mobilado perto de supermercado");

    assertTrue(intent.getPreferredPropertyFeatures().contains("MOBILADO"));
  }

  @Test
  void shouldCreateBeachMustForPertoDePraia() {
    RuleBasedPromptParser parser = parserWithYamlDetector();
    var intent = parser.parse("quero algo perto de praia");

    assertTrue(
        intent.getMust().stream()
            .anyMatch(
                rule ->
                    rule.getFeatureKey() == FeatureKey.BEACH_MIN_M
                        && "lte".equals(rule.getOperator())));
  }
}
