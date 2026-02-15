import { Queue } from "bullmq";
import IORedis from "ioredis";

import { REDIS_URL } from "@/lib/config";

const connection = new IORedis(REDIS_URL, {
  maxRetriesPerRequest: null,
});

export const UPDATE_LISTING_POI_QUEUE = "UPDATE_LISTING_POI";

export type UpdateListingPoiJob = {
  listingId: string;
};

export const updateListingPoiQueue = new Queue<UpdateListingPoiJob>(
  UPDATE_LISTING_POI_QUEUE,
  {
    connection,
  }
);

export async function enqueueUpdateListingPoi(listingId: string) {
  return updateListingPoiQueue.add(
    UPDATE_LISTING_POI_QUEUE,
    { listingId },
    {
      attempts: 3,
      backoff: { type: "exponential", delay: 30_000 },
      removeOnComplete: true,
      removeOnFail: 1000,
    }
  );
}
