import { createClient } from "redis";
import { REDIS_URL } from "@/lib/config";

let client: ReturnType<typeof createClient> | null = null;

client = createClient({ url: REDIS_URL });
client.on("error", (error) => {
  console.error("Redis error:", error);
});
client.connect().catch((error) => {
  console.error("Redis connect error:", error);
});

export const redis = client;
