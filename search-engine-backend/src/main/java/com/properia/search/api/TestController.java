package com.properia.search.api;

import java.time.Instant;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class TestController {
  private final JdbcTemplate jdbcTemplate;

  @GetMapping("/test")
  public Map<String, Object> test() {
    return Map.of(
        "service", "search-engine-backend",
        "status", "ok",
        "timestamp", Instant.now().toString());
  }

  @GetMapping("/test/db")
  public Map<String, Object> db() {
    Integer one = jdbcTemplate.queryForObject("select 1", Integer.class);
    return Map.of(
        "database", "postgresql",
        "status", (one != null && one == 1) ? "up" : "down",
        "timestamp", Instant.now().toString());
  }
}
