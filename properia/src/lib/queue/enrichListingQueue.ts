import { Queue } from "bullmq";
import IORedis from "ioredis";

import { REDIS_URL } from "@/lib/config";

const connection = new IORedis(REDIS_URL, {
  maxRetriesPerRequest: null,
});

export const ENRICH_LISTING_QUEUE = "ENRICH_LISTING";

export type EnrichListingJob = {
  listingId: string;
};

export const enrichListingQueue = new Queue<EnrichListingJob>(
  ENRICH_LISTING_QUEUE,
  {
    connection,
  }
);

export async function enqueueEnrichListing(listingId: string) {
  return enrichListingQueue.add(
    ENRICH_LISTING_QUEUE,
    { listingId },
    {
      attempts: 3,
      backoff: { type: "exponential", delay: 30_000 },
      removeOnComplete: true,
      removeOnFail: 1000,
    }
  );
}
