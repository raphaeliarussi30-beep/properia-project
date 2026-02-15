package com.properia.search.interfaces.rest.search.dto;

public class SearchConstraintsDto {
  private String city;
  private String location;
  private String offerType;
  private String propertyType;
  private Integer priceMin;
  private Integer priceMax;
  private Integer roomsMin;
  private Integer roomsMax;
  private Integer bathsMin;
  private Integer areaMin;
  private Integer areaMax;
  private String status;

  public String getCity() {
    return city;
  }

  public void setCity(String city) {
    this.city = city;
  }

  public String getLocation() {
    return location;
  }

  public void setLocation(String location) {
    this.location = location;
  }

  public String getOfferType() {
    return offerType;
  }

  public void setOfferType(String offerType) {
    this.offerType = offerType;
  }

  public String getPropertyType() {
    return propertyType;
  }

  public void setPropertyType(String propertyType) {
    this.propertyType = propertyType;
  }

  public Integer getPriceMin() {
    return priceMin;
  }

  public void setPriceMin(Integer priceMin) {
    this.priceMin = priceMin;
  }

  public Integer getPriceMax() {
    return priceMax;
  }

  public void setPriceMax(Integer priceMax) {
    this.priceMax = priceMax;
  }

  public Integer getRoomsMin() {
    return roomsMin;
  }

  public void setRoomsMin(Integer roomsMin) {
    this.roomsMin = roomsMin;
  }

  public Integer getRoomsMax() {
    return roomsMax;
  }

  public void setRoomsMax(Integer roomsMax) {
    this.roomsMax = roomsMax;
  }

  public Integer getBathsMin() {
    return bathsMin;
  }

  public void setBathsMin(Integer bathsMin) {
    this.bathsMin = bathsMin;
  }

  public Integer getAreaMin() {
    return areaMin;
  }

  public void setAreaMin(Integer areaMin) {
    this.areaMin = areaMin;
  }

  public Integer getAreaMax() {
    return areaMax;
  }

  public void setAreaMax(Integer areaMax) {
    this.areaMax = areaMax;
  }

  public String getStatus() {
    return status;
  }

  public void setStatus(String status) {
    this.status = status;
  }
}

