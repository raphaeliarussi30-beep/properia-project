package com.app.search.application.parser;

import java.util.LinkedHashMap;
import java.util.Map;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LexiconDetectionResult {
  @Builder.Default
  private Map<String, Double> lifestyleIntents = new LinkedHashMap<>();

  @Builder.Default
  private Map<String, Double> propertyIntents = new LinkedHashMap<>();
}
