package com.properia.search.infrastructure.persistence.listing;

import com.properia.search.domain.listing.model.Listing;
import com.properia.search.domain.listing.port.ListingRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class ListingRepositoryAdapter implements ListingRepository {
  private final ListingJpaRepository listingJpaRepository;

  @Override
  public Listing save(Listing listing) {
    ListingJpaEntity saved = listingJpaRepository.save(ListingPersistenceMapper.toEntity(listing));
    return ListingPersistenceMapper.toDomain(saved);
  }

  @Override
  public Optional<Listing> findById(UUID id) {
    return listingJpaRepository.findById(id).map(ListingPersistenceMapper::toDomain);
  }

  @Override
  public List<Listing> findAll() {
    return listingJpaRepository.findAll().stream().map(ListingPersistenceMapper::toDomain).toList();
  }

  @Override
  public void deleteById(UUID id) {
    listingJpaRepository.deleteById(id);
  }

  @Override
  public boolean existsById(UUID id) {
    return listingJpaRepository.existsById(id);
  }
}
