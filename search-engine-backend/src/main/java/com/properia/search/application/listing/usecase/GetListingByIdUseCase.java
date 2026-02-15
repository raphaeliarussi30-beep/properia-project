package com.properia.search.application.listing.usecase;

import com.properia.search.domain.listing.model.Listing;
import java.util.UUID;

public interface GetListingByIdUseCase {
  Listing getById(UUID id);
}
