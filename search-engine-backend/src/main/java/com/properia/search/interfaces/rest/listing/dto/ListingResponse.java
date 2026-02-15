package com.properia.search.interfaces.rest.listing.dto;

import com.properia.search.domain.listing.model.Listing;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record ListingResponse(
    UUID id,
    String title,
    String description,
    BigDecimal price,
    String city,
    String status,
    Instant createdAt,
    Instant updatedAt) {
  public static ListingResponse fromDomain(Listing listing) {
    return new ListingResponse(
        listing.getId(),
        listing.getTitle(),
        listing.getDescription(),
        listing.getPrice(),
        listing.getCity(),
        listing.getStatus(),
        listing.getCreatedAt(),
        listing.getUpdatedAt());
  }
}
