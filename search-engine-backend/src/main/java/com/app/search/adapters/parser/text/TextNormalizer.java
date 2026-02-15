package com.app.search.adapters.parser.text;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

public final class TextNormalizer {
  private TextNormalizer() {}

  public static String normalize(String input) {
    if (input == null || input.isBlank()) {
      return "";
    }

    String text = input.toLowerCase(Locale.ROOT);
    text = Normalizer.normalize(text, Normalizer.Form.NFD);
    text = text.replaceAll("\\p{M}+", "");
    text = text.replaceAll("[^\\p{L}\\p{N}\\s]+", " ");
    text = text.replaceAll("(\\p{L})\\1{2,}", "$1");
    text = text.replaceAll("\\s+", " ").trim();
    return text;
  }

  public static List<String> tokenize(String input) {
    String normalized = normalize(input);
    if (normalized.isEmpty()) {
      return Collections.emptyList();
    }
    return List.of(normalized.split(" "));
  }

  public static List<String> ngrams(List<String> tokens, int n) {
    if (tokens == null || tokens.isEmpty() || n <= 0 || tokens.size() < n) {
      return Collections.emptyList();
    }

    List<String> grams = new ArrayList<>();
    for (int i = 0; i <= tokens.size() - n; i++) {
      StringBuilder sb = new StringBuilder();
      for (int j = 0; j < n; j++) {
        if (j > 0) {
          sb.append(' ');
        }
        sb.append(tokens.get(i + j));
      }
      grams.add(sb.toString());
    }
    return grams;
  }
}
