package com.app.search.adapters.parser;

import com.app.search.adapters.parser.text.TextNormalizer;
import com.app.search.application.parser.LexiconDetectionResult;
import com.app.search.application.parser.LexiconIntentDetector;
import com.properia.search.infrastructure.config.intent.IntentDefinition;
import com.properia.search.infrastructure.config.intent.IntentLexiconProperties;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class LexiconYamlIntentDetector implements LexiconIntentDetector {
  private static final int STRONG_WEIGHT = 4;
  private static final int MEDIUM_WEIGHT = 2;
  private static final int WEAK_WEIGHT = 1;
  private static final int LUXURY_NEGATION_PENALTY = 4;
  private static final List<String> NEGATION_TOKENS = List.of("nao", "nem", "evitar", "sem");

  private final IntentLexiconProperties properties;

  @Override
  public LexiconDetectionResult detect(String normalizedPrompt) {
    String prompt = TextNormalizer.normalize(normalizedPrompt);
    Map<String, Double> lifestyle = detectIntents(prompt, properties.getLifestyleIntents(), true);
    Map<String, Double> property = detectIntents(prompt, properties.getPropertyIntents(), false);
    return LexiconDetectionResult.builder().lifestyleIntents(lifestyle).propertyIntents(property).build();
  }

  private Map<String, Double> detectIntents(
      String prompt, Map<String, IntentDefinition> defs, boolean lifestyle) {
    Map<String, Double> out = new LinkedHashMap<>();
    for (Map.Entry<String, IntentDefinition> entry : defs.entrySet()) {
      String intentName = entry.getKey();
      IntentDefinition def = entry.getValue();
      int strongHits = countHits(prompt, def.getStrong());
      int mediumHits = countHits(prompt, def.getMedium());
      int weakHits = countHits(prompt, def.getWeak());
      int score = (strongHits * STRONG_WEIGHT) + (mediumHits * MEDIUM_WEIGHT) + (weakHits * WEAK_WEIGHT);
      int adjustedScore = applyIntentAdjustments(prompt, intentName, score, def);

      if (adjustedScore < def.getThreshold()) {
        continue;
      }

      if (lifestyle
          && ("FAMILY".equals(intentName) || "NIGHTLIFE".equals(intentName))
          && strongHits == 0
          && mediumHits == 0) {
        continue;
      }

      double confidence =
          Math.min(1.0, adjustedScore / (double) Math.max(def.getThreshold() + 4, 1));
      out.put(intentName, confidence);
    }
    return out;
  }

  private int applyIntentAdjustments(
      String prompt, String intentName, int score, IntentDefinition definition) {
    if (!"LUXURY".equals(intentName)) {
      return score;
    }
    if (!hasNegatedLuxury(prompt, definition)) {
      return score;
    }

    int adjusted = Math.max(0, score - LUXURY_NEGATION_PENALTY);
    boolean hasNonNegatedLuxuryCue = hasNonNegatedLuxuryCue(prompt, definition);
    if (hasNonNegatedLuxuryCue && adjusted < definition.getThreshold()) {
      return definition.getThreshold();
    }
    return adjusted;
  }

  private boolean hasNegatedLuxury(String prompt, IntentDefinition definition) {
    List<String> luxuryTerms = new ArrayList<>(definition.getStrong());
    luxuryTerms.addAll(definition.getMedium());
    luxuryTerms.addAll(definition.getWeak());
    return isAnyTermNegated(prompt, luxuryTerms);
  }

  private boolean hasNonNegatedLuxuryCue(String prompt, IntentDefinition definition) {
    List<String> luxuryTerms = new ArrayList<>(definition.getStrong());
    luxuryTerms.addAll(definition.getMedium());
    luxuryTerms.addAll(definition.getWeak());
    for (String term : luxuryTerms) {
      if (!containsTerm(prompt, term)) {
        continue;
      }
      if (!isTermNegated(prompt, term)) {
        return true;
      }
    }
    return false;
  }

  private boolean isAnyTermNegated(String prompt, Iterable<String> terms) {
    for (String term : terms) {
      if (isTermNegated(prompt, term)) {
        return true;
      }
    }
    return false;
  }

  private boolean isTermNegated(String prompt, String term) {
    List<String> tokens = TextNormalizer.tokenize(prompt);
    List<String> termTokens = TextNormalizer.tokenize(term);
    if (tokens.isEmpty() || termTokens.isEmpty() || tokens.size() < termTokens.size()) {
      return false;
    }

    for (int i = 0; i <= tokens.size() - termTokens.size(); i++) {
      if (!matchesAt(tokens, termTokens, i)) {
        continue;
      }
      int start = Math.max(0, i - 5);
      for (int j = start; j < i; j++) {
        if (NEGATION_TOKENS.contains(tokens.get(j))) {
          return true;
        }
      }
    }
    return false;
  }

  private boolean matchesAt(List<String> tokens, List<String> termTokens, int start) {
    for (int k = 0; k < termTokens.size(); k++) {
      if (!tokens.get(start + k).equals(termTokens.get(k))) {
        return false;
      }
    }
    return true;
  }

  private int countHits(String prompt, Iterable<String> terms) {
    int hits = 0;
    for (String term : terms) {
      if (containsTerm(prompt, term)) {
        hits++;
      }
    }
    return hits;
  }

  private boolean containsTerm(String normalizedPrompt, String term) {
    String normalizedTerm = TextNormalizer.normalize(term);
    if (normalizedTerm.isBlank()) {
      return false;
    }
    if (normalizedTerm.contains(" ")) {
      return normalizedPrompt.contains(normalizedTerm);
    }
    String regex = "(^|\\s)" + Pattern.quote(normalizedTerm) + "(\\s|$)";
    return Pattern.compile(regex).matcher(normalizedPrompt).find();
  }
}
