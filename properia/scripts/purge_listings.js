const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.visit.deleteMany();
  await prisma.priceAlert.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.listingView.deleteMany();
  await prisma.listingPriceHistory.deleteMany();
  await prisma.listing.deleteMany();
  console.log("Listings e dados relacionados removidos.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
