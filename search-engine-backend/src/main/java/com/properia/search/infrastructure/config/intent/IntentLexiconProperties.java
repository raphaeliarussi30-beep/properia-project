package com.properia.search.infrastructure.config.intent;

import java.util.LinkedHashMap;
import java.util.Map;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Getter
@Setter
@NoArgsConstructor
@Component
@ConfigurationProperties
public class IntentLexiconProperties {
  private Map<String, IntentDefinition> lifestyleIntents = new LinkedHashMap<>();
  private Map<String, IntentDefinition> propertyIntents = new LinkedHashMap<>();
}
