package com.properia.search.application.listing.usecase;

import com.properia.search.application.listing.command.UpdateListingCommand;
import com.properia.search.domain.listing.model.Listing;
import java.util.UUID;

public interface UpdateListingUseCase {
  Listing update(UUID id, UpdateListingCommand command);
}
