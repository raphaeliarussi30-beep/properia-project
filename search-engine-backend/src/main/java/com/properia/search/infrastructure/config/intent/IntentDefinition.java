package com.properia.search.infrastructure.config.intent;

import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class IntentDefinition {
  private int threshold;
  private List<String> strong = new ArrayList<>();
  private List<String> medium = new ArrayList<>();
  private List<String> weak = new ArrayList<>();
}
