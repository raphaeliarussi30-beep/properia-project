package com.app.search.adapters.parser.text;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;
import org.junit.jupiter.api.Test;

class TextNormalizerTest {

  @Test
  void normalizeShouldHandleProvidedExamples() {
    assertEquals("familia", TextNormalizer.normalize("Família"));
    assertEquals("zona calma", TextNormalizer.normalize("zona calma"));
    assertEquals("a pe", TextNormalizer.normalize("a pé"));
    assertEquals("piso terreo", TextNormalizer.normalize("piso térreo"));
    assertEquals("meus putos", TextNormalizer.normalize("meus putos"));
  }

  @Test
  void tokenizeShouldSplitBySpaceAndRemoveEmpty() {
    assertEquals(List.of("zona", "calma", "perto", "metro"), TextNormalizer.tokenize("  zona   calma... perto metro! "));
  }

  @Test
  void ngramsShouldGenerateBigramsAndTrigrams() {
    List<String> tokens = TextNormalizer.tokenize("zona calma perto metro");

    assertEquals(
        List.of("zona calma", "calma perto", "perto metro"),
        TextNormalizer.ngrams(tokens, 2));

    assertEquals(
        List.of("zona calma perto", "calma perto metro"),
        TextNormalizer.ngrams(tokens, 3));
  }
}
