package com.properia.search.application.listing.usecase;

import com.properia.search.application.listing.command.CreateListingCommand;
import com.properia.search.domain.listing.model.Listing;

public interface CreateListingUseCase {
  Listing create(CreateListingCommand command);
}
