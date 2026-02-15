const { PrismaClient } = require("@prisma/client");
const fs = require("fs");
const path = require("path");

const prisma = new PrismaClient();

const sampleTags = [
  "Vista mar",
  "Centro historico",
  "Piscina",
  "Varanda",
  "Cozinha equipada",
  "Jardim",
  "Garagem",
  "Elevador",
  "Ar condicionado",
  "Bons acessos",
];

const sampleFeatures = [
  "Piso radiante",
  "Estores eletricos",
  "Roupeiros embutidos",
  "Video porteiro",
  "Janelas duplas",
  "Churrasqueira",
  "Piscina comum",
  "Closet",
  "Despensa",
];

const cities = [
  { city: "Lisboa", council: "Lisboa", district: "Lisboa", lat: 38.736946, lng: -9.142685 },
  { city: "Porto", council: "Porto", district: "Porto", lat: 41.14961, lng: -8.61099 },
  { city: "Braga", council: "Braga", district: "Braga", lat: 41.54545, lng: -8.42651 },
  { city: "Faro", council: "Faro", district: "Faro", lat: 37.01936, lng: -7.93044 },
];

const randomPick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const shuffle = (arr) => arr.sort(() => Math.random() - 0.5);

async function main() {
  // Clean listings and related data, keep users/organizations.
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.visit.deleteMany();
  await prisma.priceAlert.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.listingView.deleteMany();
  await prisma.listingPriceHistory.deleteMany();
  await prisma.listing.deleteMany();

  const advertiser =
    (await prisma.user.findFirst({ where: { role: "ADVERTISER" } })) ||
    (await prisma.user.findFirst());

  if (!advertiser) {
    throw new Error("Nenhum usuario encontrado para associar os anuncios.");
  }

  const membership = await prisma.organizationMember.findFirst({
    where: { userId: advertiser.id },
    select: { organizationId: true },
  });

  const organizationId = membership?.organizationId ?? null;

  const uploadsDir = path.join(process.cwd(), "public", "uploads", "listings");
  let images = [];
  if (fs.existsSync(uploadsDir)) {
    images = fs
      .readdirSync(uploadsDir)
      .filter((file) => /\.(png|jpe?g|webp)$/i.test(file))
      .map((file) => `/uploads/listings/${file}`);
  }

  if (!images.length) {
    console.warn("Nenhuma imagem encontrada em public/uploads/listings.");
  }

  const total = 3030;
  for (let i = 1; i <= total; i += 1) {
    const rooms = Math.floor(Math.random() * 4) + 1;
    const baths = Math.max(1, Math.floor(Math.random() * rooms));
    const area = Math.floor(Math.random() * 120) + 50;
    const price = Math.floor(Math.random() * 400000) + 120000;
    const location = randomPick(cities);

    const imagesForListing = images.length
      ? shuffle([...images]).slice(0, Math.min(6, Math.max(3, images.length)))
      : [];

    await prisma.listing.create({
      data: {
        title: `Imovel ${i} • ${location.city}`,
        location: `${location.city} • ${location.council} • ${location.district}`,
        address: `Rua ${100 + i}, ${location.city}`,
        price,
        details: `${rooms} quartos • ${baths} wc • ${area} m2`,
        description:
          "Imovel mock com excelente localizacao, ideal para visitas e testes de dashboard.",
        aiEmbeddingText:
          "Imovel mock para testes. Boa localizacao, ambientes claros e confortaveis. Perto de servicos e com facil acesso.",
        rooms,
        baths,
        area,
        yearBuilt: 2005 + (i % 15),
        offerType: i % 2 === 0 ? "Venda" : "Arrendamento",
        tags: shuffle([...sampleTags]).slice(0, 4),
        features: shuffle([...sampleFeatures]).slice(0, 5),
        images: imagesForListing,
        latitude: location.lat + (Math.random() - 0.5) * 0.02,
        longitude: location.lng + (Math.random() - 0.5) * 0.02,
        status: "ACTIVE",
        advertiserId: advertiser.id,
        organizationId,
        priceHistory: {
          create: [{ price }],
        },
      },
    });
  }

  console.log(`Criados ${total} imoveis para ${advertiser.email}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
