package com.properia.search.infrastructure.persistence.listing;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ListingJpaRepository extends JpaRepository<ListingJpaEntity, UUID> {}
