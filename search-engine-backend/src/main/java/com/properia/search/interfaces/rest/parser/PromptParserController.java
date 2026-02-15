package com.properia.search.interfaces.rest.parser;

import com.app.search.adapters.parser.RuleBasedPromptParser;
import com.app.search.application.parser.PromptValidationResult;
import com.app.search.application.parser.PromptValidationService;
import com.app.search.domain.intent.ParseStatus;
import com.app.search.domain.intent.SearchConstraints;
import com.app.search.domain.intent.SearchIntent;
import java.util.ArrayList;
import java.util.List;
import com.properia.search.interfaces.rest.parser.dto.PromptParseRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/parser")
@RequiredArgsConstructor
public class PromptParserController {
  private final RuleBasedPromptParser ruleBasedPromptParser;
  private final PromptValidationService promptValidationService;

  @PostMapping("/intent")
  public SearchIntent parseIntent(@Valid @RequestBody PromptParseRequest request) {
    PromptValidationResult validation = promptValidationService.validate(request.prompt());
    if (validation.status() != ParseStatus.OK) {
      return SearchIntent.emptyWithStatus(validation.status(), validation.message());
    }
    SearchIntent intent = ruleBasedPromptParser.parse(request.prompt());
    List<String> missingFields = missingFields(intent.getConstraints());
    if (hasIntentSignals(intent) && !missingFields.isEmpty()) {
      intent.setStatus(ParseStatus.NEEDS_CLARIFICATION);
      intent.setMessage(buildNeedsClarificationMessage(missingFields));
      return intent;
    }
    intent.setStatus(ParseStatus.OK);
    intent.setMessage(null);
    return intent;
  }

  private boolean hasIntentSignals(SearchIntent intent) {
    return !intent.getLifestyleIntents().isEmpty()
        || !intent.getPropertyIntents().isEmpty()
        || !intent.getMust().isEmpty()
        || !intent.getAvoid().isEmpty()
        || !intent.getShould().isEmpty();
  }

  private List<String> missingFields(SearchConstraints constraints) {
    List<String> missing = new ArrayList<>();
    if (constraints == null) {
      missing.add("cidade/concelho");
      missing.add("orcamento maximo");
      missing.add("tipo de oferta (comprar/arrendar)");
      missing.add("tipologia (T1, T2...)");
      return missing;
    }
    if (constraints.getCity() == null || constraints.getCity().isBlank()) {
      missing.add("cidade/concelho");
    }
    if (constraints.getPriceMax() == null) {
      missing.add("orcamento maximo");
    }
    if (constraints.getOfferType() == null) {
      missing.add("tipo de oferta (comprar/arrendar)");
    }
    if (constraints.getRoomsMin() == null) {
      missing.add("tipologia (T1, T2...)");
    }
    return missing;
  }

  private String buildNeedsClarificationMessage(List<String> missingFields) {
    return "Para continuar, informe: " + String.join(", ", missingFields) + ".";
  }
}
