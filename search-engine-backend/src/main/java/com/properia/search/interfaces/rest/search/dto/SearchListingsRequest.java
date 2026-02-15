package com.properia.search.interfaces.rest.search.dto;

import java.util.ArrayList;
import java.util.List;

public record SearchListingsRequest(
    SearchConstraintsDto constraints,
    List<SearchRuleDto> must,
    List<SearchRuleDto> should,
    List<SearchRuleDto> avoid,
    List<String> requiredPropertyFeatures,
    List<String> preferredPropertyFeatures,
    List<String> avoidedPropertyFeatures,
    String queryId,
    Integer page,
    Integer limit,
    String normalizedQuery) {

  public SearchListingsRequest {
    constraints = constraints == null ? new SearchConstraintsDto() : constraints;
    must = must == null ? new ArrayList<>() : must;
    should = should == null ? new ArrayList<>() : should;
    avoid = avoid == null ? new ArrayList<>() : avoid;
    requiredPropertyFeatures =
        requiredPropertyFeatures == null ? new ArrayList<>() : requiredPropertyFeatures;
    preferredPropertyFeatures =
        preferredPropertyFeatures == null ? new ArrayList<>() : preferredPropertyFeatures;
    avoidedPropertyFeatures =
        avoidedPropertyFeatures == null ? new ArrayList<>() : avoidedPropertyFeatures;
    queryId = queryId == null ? "" : queryId;
    page = page == null || page < 1 ? 1 : page;
    limit = limit == null || limit < 1 ? 12 : Math.min(limit, 100);
    normalizedQuery = normalizedQuery == null ? "" : normalizedQuery;
  }
}
