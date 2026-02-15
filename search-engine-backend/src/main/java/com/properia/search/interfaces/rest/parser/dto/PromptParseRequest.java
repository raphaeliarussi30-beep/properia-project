package com.properia.search.interfaces.rest.parser.dto;

import jakarta.validation.constraints.NotBlank;

public record PromptParseRequest(@NotBlank String prompt) {}
