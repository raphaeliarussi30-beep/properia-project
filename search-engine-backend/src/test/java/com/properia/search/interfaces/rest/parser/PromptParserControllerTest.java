package com.properia.search.interfaces.rest.parser;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.app.search.adapters.parser.RuleBasedPromptParser;
import com.app.search.application.parser.PromptValidationResult;
import com.app.search.application.parser.PromptValidationService;
import com.app.search.domain.intent.ParseStatus;
import com.app.search.domain.intent.OfferType;
import com.app.search.domain.intent.SearchConstraints;
import com.app.search.domain.intent.SearchIntent;
import java.util.Map;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(PromptParserController.class)
class PromptParserControllerTest {

  @Autowired private MockMvc mockMvc;

  @MockBean private RuleBasedPromptParser ruleBasedPromptParser;
  @MockBean private PromptValidationService promptValidationService;

  @Test
  void shouldReturnInvalidPromptStatus() throws Exception {
    when(promptValidationService.validate(anyString()))
        .thenReturn(new PromptValidationResult(ParseStatus.INVALID_PROMPT, "invalid"));

    mockMvc
        .perform(
            post("/api/parser/intent")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"prompt\":\"seu merda\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("INVALID_PROMPT"))
        .andExpect(jsonPath("$.lifestyleIntents").isMap())
        .andExpect(jsonPath("$.propertyIntents").isMap())
        .andExpect(jsonPath("$.must").isArray())
        .andExpect(jsonPath("$.avoid").isArray())
        .andExpect(jsonPath("$.should").isArray());

    verify(ruleBasedPromptParser, never()).parse(anyString());
  }

  @Test
  void shouldReturnNeedsClarificationStatus() throws Exception {
    when(promptValidationService.validate(anyString()))
        .thenReturn(new PromptValidationResult(ParseStatus.NEEDS_CLARIFICATION, "clarify"));

    mockMvc
        .perform(
            post("/api/parser/intent")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"prompt\":\"quero um ap bom\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("NEEDS_CLARIFICATION"));

    verify(ruleBasedPromptParser, never()).parse(anyString());
  }

  @Test
  void shouldReturnOkStatusForValidPrompt() throws Exception {
    when(promptValidationService.validate(anyString())).thenReturn(PromptValidationResult.ok());
    SearchIntent parsed =
        SearchIntent.builder()
            .constraints(
                SearchConstraints.builder()
                    .city("lisboa")
                    .offerType(OfferType.RENT)
                    .roomsMin(2)
                    .priceMax(1200)
                    .build())
            .build();
    when(ruleBasedPromptParser.parse(anyString())).thenReturn(parsed);

    mockMvc
        .perform(
            post("/api/parser/intent")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"prompt\":\"arrendar T2 lisboa ate 1200 perto do metro\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("OK"));

    verify(ruleBasedPromptParser).parse(anyString());
  }

  @Test
  void shouldReturnOkForTransportOrPromptWhenCoreConstraintsArePresent() throws Exception {
    when(promptValidationService.validate(anyString())).thenReturn(PromptValidationResult.ok());
    SearchIntent parsed =
        SearchIntent.builder()
            .constraints(
                SearchConstraints.builder()
                    .city("porto")
                    .offerType(OfferType.RENT)
                    .roomsMin(2)
                    .priceMax(1300)
                    .build())
            .build();
    when(ruleBasedPromptParser.parse(anyString())).thenReturn(parsed);

    mockMvc
        .perform(
            post("/api/parser/intent")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"prompt\":\"Procuro arrendar T2 em Porto ou Gaia, ate 1300€, num raio de 900m. Quero perto do metro ou estacao (uso comboio).\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("OK"));
  }

  @Test
  void shouldReturnNeedsClarificationWhenOnlyLifestyleIntentIsPresent() throws Exception {
    when(promptValidationService.validate(anyString())).thenReturn(PromptValidationResult.ok());
    SearchIntent parsed =
        SearchIntent.builder().lifestyleIntents(Map.of("FAMILY", 0.5)).build();
    when(ruleBasedPromptParser.parse(anyString())).thenReturn(parsed);

    mockMvc
        .perform(
            post("/api/parser/intent")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"prompt\":\"quero um apartamento para família\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("NEEDS_CLARIFICATION"))
        .andExpect(jsonPath("$.message").isString())
        .andExpect(jsonPath("$.lifestyleIntents.FAMILY").isNumber());
  }

  @Test
  void shouldReturnDynamicNeedsClarificationMessageForQuietPrompt() throws Exception {
    when(promptValidationService.validate(anyString())).thenReturn(PromptValidationResult.ok());
    SearchIntent parsed =
        SearchIntent.builder()
            .lifestyleIntents(Map.of("QUIET", 0.5))
            .constraints(SearchConstraints.builder().roomsMin(3).offerType(OfferType.RENT).build())
            .build();
    when(ruleBasedPromptParser.parse(anyString())).thenReturn(parsed);

    mockMvc
        .perform(
            post("/api/parser/intent")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"prompt\":\"preciso de uma moradia T3 perto de escolas e de farmacias lugar tranquilo para arrendar\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("NEEDS_CLARIFICATION"))
        .andExpect(jsonPath("$.lifestyleIntents.QUIET").isNumber())
        .andExpect(jsonPath("$.message", containsString("cidade/concelho")))
        .andExpect(jsonPath("$.message", containsString("orcamento maximo")))
        .andExpect(jsonPath("$.message", not(containsString("tipologia"))))
        .andExpect(jsonPath("$.message", not(containsString("oferta"))));
  }

  @Test
  void shouldReturnOkWhenMandatoryCoreConstraintsExistWithoutPropertyType() throws Exception {
    when(promptValidationService.validate(anyString())).thenReturn(PromptValidationResult.ok());
    SearchIntent parsed =
        SearchIntent.builder()
            .lifestyleIntents(Map.of("FAMILY", 0.8))
            .constraints(
                SearchConstraints.builder()
                    .city("lisboa")
                    .offerType(OfferType.RENT)
                    .roomsMin(2)
                    .priceMax(1200)
                    .build())
            .build();
    when(ruleBasedPromptParser.parse(anyString())).thenReturn(parsed);

    mockMvc
        .perform(
            post("/api/parser/intent")
                .contentType(MediaType.APPLICATION_JSON)
        .content("{\"prompt\":\"arrendar T2 em lisboa ate 1200 para familia\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("OK"))
        .andExpect(jsonPath("$.message").value(nullValue()));
  }
}
