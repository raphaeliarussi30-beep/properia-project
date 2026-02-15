package com.app.search.application.parser;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.app.search.adapters.parser.location.LocationDictionary;
import com.app.search.domain.intent.ParseStatus;
import com.properia.search.infrastructure.config.intent.IntentDefinition;
import com.properia.search.infrastructure.config.intent.IntentLexiconProperties;
import java.util.LinkedHashMap;
import java.util.List;
import org.junit.jupiter.api.Test;

class PromptValidationServiceTest {

  private static PromptValidationService service() {
    IntentLexiconProperties props = new IntentLexiconProperties();
    props.setLifestyleIntents(new LinkedHashMap<>());
    props.setPropertyIntents(new LinkedHashMap<>());

    IntentDefinition family = new IntentDefinition();
    family.setThreshold(5);
    family.setStrong(List.of("familia", "escola"));
    family.setMedium(List.of("criancas"));
    family.setWeak(List.of("putos"));
    props.getLifestyleIntents().put("FAMILY", family);

    return new PromptValidationService(props, new LocationDictionary());
  }

  @Test
  void shouldReturnInvalidPromptForProfanityWithoutUsefulSignal() {
    PromptValidationResult result = service().validate("seu merda");
    assertEquals(ParseStatus.INVALID_PROMPT, result.status());
  }

  @Test
  void shouldReturnNeedsClarificationForVaguePrompt() {
    PromptValidationResult result = service().validate("quero um ap bom");
    assertEquals(ParseStatus.NEEDS_CLARIFICATION, result.status());
  }

  @Test
  void shouldReturnOkForUsefulPrompt() {
    PromptValidationResult result = service().validate("arrendar T2 lisboa ate 1200 perto do metro");
    assertEquals(ParseStatus.OK, result.status());
  }
}
