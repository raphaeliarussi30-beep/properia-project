package com.app.search.adapters.parser;

import com.app.search.application.parser.LexiconDetectionResult;
import com.app.search.application.parser.LexiconIntentDetector;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnMissingBean(LexiconIntentDetector.class)
public class NoopLexiconIntentDetector implements LexiconIntentDetector {
  @Override
  public LexiconDetectionResult detect(String normalizedPrompt) {
    return LexiconDetectionResult.builder().build();
  }
}
