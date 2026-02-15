package com.properia.search;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = {"com.properia.search", "com.app.search"})
public class SearchEngineBackendApplication {

  public static void main(String[] args) {
    SpringApplication.run(SearchEngineBackendApplication.class, args);
  }
}
