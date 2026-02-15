package com.app.search.application.parser;

public interface LexiconIntentDetector {
  LexiconDetectionResult detect(String normalizedPrompt);
}
