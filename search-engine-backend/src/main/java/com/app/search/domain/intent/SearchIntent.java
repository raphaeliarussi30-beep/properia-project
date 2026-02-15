package com.app.search.domain.intent;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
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
public class SearchIntent {
  @Builder.Default
  private ParseStatus status = ParseStatus.OK;

  private String message;

  @Builder.Default
  private Map<String, Double> lifestyleIntents = new LinkedHashMap<>();

  @Builder.Default
  private Map<String, Double> propertyIntents = new LinkedHashMap<>();

  @Builder.Default
  private List<IntentRule> must = new ArrayList<>();

  @Builder.Default
  private List<IntentRule> avoid = new ArrayList<>();

  @Builder.Default
  private List<IntentRule> should = new ArrayList<>();

  @Builder.Default
  private SearchConstraints constraints = new SearchConstraints();

  @Builder.Default
  private List<String> requiredPropertyFeatures = new ArrayList<>();

  @Builder.Default
  private List<String> preferredPropertyFeatures = new ArrayList<>();

  @Builder.Default
  private List<String> avoidedPropertyFeatures = new ArrayList<>();

  public static SearchIntent emptyWithStatus(ParseStatus status, String message) {
    return SearchIntent.builder().status(status).message(message).build();
  }
}
