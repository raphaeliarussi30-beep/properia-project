package com.properia.search.infrastructure.persistence.listing;

import com.properia.search.domain.listing.model.Listing;

final class ListingPersistenceMapper {
  private ListingPersistenceMapper() {}

  static ListingJpaEntity toEntity(Listing listing) {
    ListingJpaEntity entity = new ListingJpaEntity();
    entity.setId(listing.getId());
    entity.setTitle(listing.getTitle());
    entity.setDescription(listing.getDescription());
    entity.setPrice(listing.getPrice());
    entity.setCity(listing.getCity());
    entity.setStatus(listing.getStatus());
    entity.setCreatedAt(listing.getCreatedAt());
    entity.setUpdatedAt(listing.getUpdatedAt());
    return entity;
  }

  static Listing toDomain(ListingJpaEntity entity) {
    return new Listing(
        entity.getId(),
        entity.getTitle(),
        entity.getDescription(),
        entity.getPrice(),
        entity.getCity(),
        entity.getStatus(),
        entity.getCreatedAt(),
        entity.getUpdatedAt());
  }
}
