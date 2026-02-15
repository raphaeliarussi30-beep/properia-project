package com.app.search.domain.intent;

public enum FeatureKey {
  TRANSPORT_METRO_MIN_M("transport_metro_min_m"),
  TRANSPORT_STATION_MIN_M("transport_station_min_m"),
  EDUCATION_SCHOOL_MIN_M("education_school_min_m"),
  EDUCATION_CHILDCARE_MIN_M("education_childcare_min_m"),
  HEALTH_HOSPITAL_MIN_M("health_hospital_min_m"),
  HEALTH_PHARMACY_MIN_M("health_pharmacy_min_m"),
  SHOP_SUPERMARKET_MIN_M("shop_supermarket_min_m"),
  FOOD_BAR_MIN_M("food_bar_min_m"),
  FOOD_NIGHTCLUB_MIN_M("food_nightclub_min_m"),
  BEACH_MIN_M("beach_min_m"),
  ROAD_MAJOR_MIN_M("road_major_min_m"),
  ROAD_MOTORWAY_MIN_M("road_motorway_min_m"),
  ROAD_MOTORWAY_LINK_MIN_M("road_motorway_link_min_m"),
  AMENITY_PARKING_MIN_M("amenity_parking_min_m"),
  FOOD_RESTAURANT_COUNT_1000M("food_restaurant_count_1000m"),
  FOOD_BAR_COUNT_1000M("food_bar_count_1000m"),
  LEISURE_PARK_COUNT_1000M("leisure_park_count_1000m"),
  TOURISM_SPOTS_COUNT_1500M("tourism_spots_count_1500m");

  private final String key;

  FeatureKey(String key) {
    this.key = key;
  }

  public String key() {
    return key;
  }
}
