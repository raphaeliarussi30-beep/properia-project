package com.app.search.domain.intent;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@AllArgsConstructor
public class IntentRule {
  private final RuleType type;
  private final String target;
  private final FeatureKey featureKey;
  private final String operator;
  private final int value;
  private final int weight;
}
