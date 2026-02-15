package com.properia.search.domain.listing.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Listing {
  private UUID id;
  private String title;
  private String description;
  private BigDecimal price;
  private String city;
  private String status;
  private Instant createdAt;
  private Instant updatedAt;

  public void update(String title, String description, BigDecimal price, String city, String status) {
    this.title = title;
    this.description = description;
    this.price = price;
    this.city = city;
    this.status = status;
    this.updatedAt = Instant.now();
  }
}
