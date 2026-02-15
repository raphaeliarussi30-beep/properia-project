package com.app.search.application.parser;

import com.app.search.adapters.parser.location.LocationDictionary;
import com.app.search.adapters.parser.text.TextNormalizer;
import com.app.search.domain.intent.ParseStatus;
import com.properia.search.infrastructure.config.intent.IntentDefinition;
import com.properia.search.infrastructure.config.intent.IntentLexiconProperties;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;

@Service
public class PromptValidationService {
  private static final List<String> PROFANITY_TERMS =
      List.of(
          "merda",
          "caralho",
          "porra",
          "foda",
          "foder",
          "fdp",
          "filho da puta",
          "puta",
          "otario",
          "otario",
          "idiota",
          "babaca",
          "estupido",
          "burro",
          "arrombado",
          "cuzao",
          "cuzao",
          "cacete");

  private static final List<String> BUY_RENT_TERMS =
      List.of("comprar", "compra", "venda", "adquirir", "arrendar", "arrendamento", "alugar", "aluguel");

  private static final List<String> TEMPLATE_TERMS =
      List.of("perto", "proximo", "ao lado", "evitar", "raio", "num raio");

  private static final Pattern TIPOLOGIA_PATTERN = Pattern.compile("\\bt\\s*[1-6]\\+?\\b");
  private static final Pattern PRICE_PATTERN =
      Pattern.compile("(?:\\bate\\b|\\baté\\b|\\bmax\\b|<=)\\s*€?\\s*[0-9][0-9\\.,]*");

  private final IntentLexiconProperties intentLexiconProperties;
  private final LocationDictionary locationDictionary;

  public PromptValidationService(
      IntentLexiconProperties intentLexiconProperties, LocationDictionary locationDictionary) {
    this.intentLexiconProperties = intentLexiconProperties;
    this.locationDictionary = locationDictionary;
  }

  public PromptValidationResult validate(String prompt) {
    String normalized = TextNormalizer.normalize(prompt);
    if (normalized.isBlank()) {
      return new PromptValidationResult(
          ParseStatus.NEEDS_CLARIFICATION, "Descreva o que voce procura (cidade, tipologia, preco, etc).");
    }

    int profanityScore = profanityScore(normalized);
    int usefulSignalScore = usefulSignalScore(normalized);

    if (profanityScore >= 1 && usefulSignalScore == 0) {
      return new PromptValidationResult(
          ParseStatus.INVALID_PROMPT, "Nao consegui identificar uma busca imobiliaria nesse texto.");
    }
    if (profanityScore == 0 && usefulSignalScore == 0) {
      return new PromptValidationResult(
          ParseStatus.NEEDS_CLARIFICATION,
          "Preciso de mais detalhes para buscar imoveis (ex.: cidade, tipologia, preco, proximidade).");
    }
    return PromptValidationResult.ok();
  }

  private int profanityScore(String normalizedPrompt) {
    int score = 0;
    for (String term : PROFANITY_TERMS) {
      if (containsTerm(normalizedPrompt, term)) {
        score++;
      }
    }
    return score;
  }

  private int usefulSignalScore(String normalizedPrompt) {
    int score = 0;
    if (containsAny(normalizedPrompt, BUY_RENT_TERMS)) {
      score++;
    }
    if (TIPOLOGIA_PATTERN.matcher(normalizedPrompt).find()) {
      score++;
    }
    if (PRICE_PATTERN.matcher(normalizedPrompt).find()) {
      score++;
    }
    if (containsCity(normalizedPrompt)) {
      score++;
    }
    if (containsAnyLexiconKeyword(normalizedPrompt)) {
      score++;
    }
    if (containsAny(normalizedPrompt, TEMPLATE_TERMS)) {
      score++;
    }
    return score;
  }

  private boolean containsCity(String normalizedPrompt) {
    for (String city : locationDictionary.getCities()) {
      if (containsTerm(normalizedPrompt, city)) {
        return true;
      }
    }
    return false;
  }

  private boolean containsAnyLexiconKeyword(String normalizedPrompt) {
    return containsLexiconTerms(normalizedPrompt, intentLexiconProperties.getLifestyleIntents())
        || containsLexiconTerms(normalizedPrompt, intentLexiconProperties.getPropertyIntents());
  }

  private boolean containsLexiconTerms(
      String normalizedPrompt, Map<String, IntentDefinition> intentDefinitions) {
    for (IntentDefinition def : intentDefinitions.values()) {
      if (containsAnyTerm(normalizedPrompt, def.getStrong())
          || containsAnyTerm(normalizedPrompt, def.getMedium())
          || containsAnyTerm(normalizedPrompt, def.getWeak())) {
        return true;
      }
    }
    return false;
  }

  private boolean containsAnyTerm(String normalizedPrompt, List<String> terms) {
    for (String term : terms) {
      if (containsTerm(normalizedPrompt, term)) {
        return true;
      }
    }
    return false;
  }

  private boolean containsAny(String normalizedPrompt, List<String> terms) {
    for (String term : terms) {
      if (containsTerm(normalizedPrompt, term)) {
        return true;
      }
    }
    return false;
  }

  private boolean containsTerm(String normalizedPrompt, String rawTerm) {
    String term = TextNormalizer.normalize(rawTerm);
    if (term.isBlank()) {
      return false;
    }
    if (term.contains(" ")) {
      return normalizedPrompt.contains(term);
    }
    Matcher matcher =
        Pattern.compile("(^|\\s)" + Pattern.quote(term) + "(\\s|$)").matcher(normalizedPrompt);
    return matcher.find();
  }
}
