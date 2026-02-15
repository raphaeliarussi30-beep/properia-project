import "dotenv/config";
import { Worker } from "bullmq";
import IORedis from "ioredis";

import { REDIS_URL } from "@/lib/config";
import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/logging/elk";
import {
  UPDATE_LISTING_POI_QUEUE,
  type UpdateListingPoiJob,
} from "@/lib/queue/updateListingPoiQueue";

const connection = new IORedis(REDIS_URL, { maxRetriesPerRequest: null });

const toShortError = (error: unknown) => {
  if (error instanceof Error) return error.message.slice(0, 200);
  return "unknown_error";
};

const worker = new Worker<UpdateListingPoiJob>(
  UPDATE_LISTING_POI_QUEUE,
  async (job) => {
    const listingId = job.data.listingId;
    logEvent({ event: "listing_poi_start", listingId });

    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      select: { id: true, latitude: true, longitude: true },
    });

    if (!listing) {
      logEvent({ event: "listing_poi_missing", listingId });
      return;
    }

    if (!Number.isFinite(listing.latitude) || !Number.isFinite(listing.longitude)) {
      logEvent({ event: "listing_poi_missing_coords", listingId });
      return;
    }

    try {
      await prisma.$executeRaw`
        SELECT update_listing_poi(${listingId}, ${listing.latitude}, ${listing.longitude})
      `;
      logEvent({ event: "listing_poi_done", listingId });
    } catch (error) {
      const message = toShortError(error);
      logEvent({ event: "listing_poi_error", listingId, message });
      throw error;
    }
  },
  { connection }
);

worker.on("failed", (job, error) => {
  logEvent({
    event: "listing_poi_failed",
    listingId: job?.data?.listingId,
    message: error.message,
  });
});

process.on("SIGINT", async () => {
  await worker.close();
  await connection.quit();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await worker.close();
  await connection.quit();
  process.exit(0);
});
