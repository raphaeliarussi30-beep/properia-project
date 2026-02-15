package com.properia.search.interfaces.rest.listing.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record CreateListingRequest(
    @NotBlank String title,
    @NotBlank String description,
    @NotNull @DecimalMin(value = "0.0", inclusive = false) BigDecimal price,
    @NotBlank String city) {}
