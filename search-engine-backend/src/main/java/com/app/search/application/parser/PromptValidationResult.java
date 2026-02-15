package com.app.search.application.parser;

import com.app.search.domain.intent.ParseStatus;

public record PromptValidationResult(ParseStatus status, String message) {
  public static PromptValidationResult ok() {
    return new PromptValidationResult(ParseStatus.OK, null);
  }
}
