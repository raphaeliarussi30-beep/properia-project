const SPRING_BASE_URL = process.env.SPRING_SEARCH_BASE_URL ?? "http://localhost:8081";
const USE_SPRING_SEARCH_ENGINE = process.env.USE_SPRING_SEARCH_ENGINE !== "false";

export async function GET() {
  const engine = USE_SPRING_SEARCH_ENGINE ? "spring_v1" : "legacy_ts";

  return Response.json({
    ok: true,
    engine,
    config: {
      useSpringSearchEngine: USE_SPRING_SEARCH_ENGINE,
      springBaseUrl: SPRING_BASE_URL,
    },
    checkedAt: new Date().toISOString(),
  });
}
