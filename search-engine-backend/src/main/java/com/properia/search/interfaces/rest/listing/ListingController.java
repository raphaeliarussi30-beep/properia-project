package com.properia.search.interfaces.rest.listing;

import com.properia.search.application.listing.command.CreateListingCommand;
import com.properia.search.application.listing.command.UpdateListingCommand;
import com.properia.search.application.listing.usecase.CreateListingUseCase;
import com.properia.search.application.listing.usecase.DeleteListingUseCase;
import com.properia.search.application.listing.usecase.GetListingByIdUseCase;
import com.properia.search.application.listing.usecase.ListListingsUseCase;
import com.properia.search.application.listing.usecase.UpdateListingUseCase;
import com.properia.search.interfaces.rest.listing.dto.CreateListingRequest;
import com.properia.search.interfaces.rest.listing.dto.ListingResponse;
import com.properia.search.interfaces.rest.listing.dto.UpdateListingRequest;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/listings")
@RequiredArgsConstructor
public class ListingController {
  private final CreateListingUseCase createListingUseCase;
  private final GetListingByIdUseCase getListingByIdUseCase;
  private final ListListingsUseCase listListingsUseCase;
  private final UpdateListingUseCase updateListingUseCase;
  private final DeleteListingUseCase deleteListingUseCase;

  @PostMapping
  public ResponseEntity<ListingResponse> create(@Valid @RequestBody CreateListingRequest request) {
    var listing =
        createListingUseCase.create(
            new CreateListingCommand(
                request.title(), request.description(), request.price(), request.city()));
    ListingResponse body = ListingResponse.fromDomain(listing);
    return ResponseEntity.created(URI.create("/api/listings/" + body.id())).body(body);
  }

  @GetMapping
  public List<ListingResponse> list() {
    return listListingsUseCase.list().stream().map(ListingResponse::fromDomain).toList();
  }

  @GetMapping("/{id}")
  public ListingResponse getById(@PathVariable UUID id) {
    return ListingResponse.fromDomain(getListingByIdUseCase.getById(id));
  }

  @PutMapping("/{id}")
  public ListingResponse update(@PathVariable UUID id, @Valid @RequestBody UpdateListingRequest request) {
    var listing =
        updateListingUseCase.update(
            id,
            new UpdateListingCommand(
                request.title(),
                request.description(),
                request.price(),
                request.city(),
                request.status()));
    return ListingResponse.fromDomain(listing);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<Void> delete(@PathVariable UUID id) {
    deleteListingUseCase.delete(id);
    return ResponseEntity.noContent().build();
  }
}
