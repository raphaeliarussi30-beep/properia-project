package com.properia.search.application.listing.command;

import java.math.BigDecimal;

public record CreateListingCommand(
    String title,
    String description,
    BigDecimal price,
    String city
) {}
