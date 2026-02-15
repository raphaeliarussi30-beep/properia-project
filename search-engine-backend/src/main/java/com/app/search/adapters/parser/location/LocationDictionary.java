package com.app.search.adapters.parser.location;

import com.app.search.adapters.parser.text.TextNormalizer;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Component;

@Component
public class LocationDictionary {
  private final Set<String> cities;
  private final Map<String, List<String>> regionAliases;

  public LocationDictionary() {
    this.cities =
        Set.copyOf(
            new LinkedHashSet<>(
                List.of(
                    "lisboa",
                    "cascais",
                    "oeiras",
                    "amadora",
                    "sintra",
                    "almada",
                    "seixal",
                    "porto",
                    "gaia",
                    "matosinhos")));

    Map<String, List<String>> aliases = new LinkedHashMap<>();
    aliases.put(
        normalize("grande lisboa"),
        normalizeCities(List.of("lisboa", "oeiras", "cascais", "amadora", "sintra")));
    aliases.put(
        normalize("linha de cascais"), normalizeCities(List.of("cascais", "oeiras", "lisboa")));
    aliases.put(normalize("margem sul"), normalizeCities(List.of("almada", "seixal")));
    aliases.put(normalize("grande porto"), normalizeCities(List.of("porto", "gaia", "matosinhos")));

    this.regionAliases = Map.copyOf(aliases);
  }

  public Set<String> getCities() {
    return cities;
  }

  public Map<String, List<String>> getRegionAliases() {
    return regionAliases;
  }

  private static String normalize(String text) {
    return TextNormalizer.normalize(text);
  }

  private static List<String> normalizeCities(List<String> rawCities) {
    return rawCities.stream().map(LocationDictionary::normalize).toList();
  }
}
