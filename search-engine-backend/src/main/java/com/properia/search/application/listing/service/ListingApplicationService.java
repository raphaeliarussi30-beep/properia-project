package com.properia.search.application.listing.service;

import com.properia.search.application.listing.command.CreateListingCommand;
import com.properia.search.application.listing.command.UpdateListingCommand;
import com.properia.search.application.listing.exception.ListingNotFoundException;
import com.properia.search.application.listing.usecase.CreateListingUseCase;
import com.properia.search.application.listing.usecase.DeleteListingUseCase;
import com.properia.search.application.listing.usecase.GetListingByIdUseCase;
import com.properia.search.application.listing.usecase.ListListingsUseCase;
import com.properia.search.application.listing.usecase.UpdateListingUseCase;
import com.properia.search.domain.listing.model.Listing;
import com.properia.search.domain.listing.port.ListingRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
@RequiredArgsConstructor
public class ListingApplicationService
    implements
        CreateListingUseCase,
        GetListingByIdUseCase,
        ListListingsUseCase,
        UpdateListingUseCase,
        DeleteListingUseCase {

  private final ListingRepository listingRepository;

  @Override
  public Listing create(CreateListingCommand command) {
    Instant now = Instant.now();
    Listing listing =
        new Listing(
            null,
            command.title(),
            command.description(),
            command.price(),
            command.city(),
            "ACTIVE",
            now,
            now);
    return listingRepository.save(listing);
  }

  @Override
  @Transactional(readOnly = true)
  public Listing getById(UUID id) {
    return listingRepository.findById(id).orElseThrow(() -> new ListingNotFoundException(id));
  }

  @Override
  @Transactional(readOnly = true)
  public List<Listing> list() {
    return listingRepository.findAll();
  }

  @Override
  public Listing update(UUID id, UpdateListingCommand command) {
    Listing current = listingRepository.findById(id).orElseThrow(() -> new ListingNotFoundException(id));
    current.update(
        command.title(),
        command.description(),
        command.price(),
        command.city(),
        command.status());
    return listingRepository.save(current);
  }

  @Override
  public void delete(UUID id) {
    if (!listingRepository.existsById(id)) {
      throw new ListingNotFoundException(id);
    }
    listingRepository.deleteById(id);
  }
}
