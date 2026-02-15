package com.app.search.domain.intent;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SearchConstraints {
  private Integer roomsMin;
  private Integer priceMax;
  private Integer radiusMeters;
  private OfferType offerType;
  private PropertyType propertyType;
  private String city;
  @Builder.Default
  private List<String> cities = new ArrayList<>();
  @Builder.Default
  private List<String> excludedCities = new ArrayList<>();
}
