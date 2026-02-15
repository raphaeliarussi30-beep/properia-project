require("dotenv/config");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const cities = [
  {
    name: "Lisboa",
    code: "lx",
    baseLat: 38.736946,
    baseLng: -9.142685,
    postalPrefix: "10",
    neighborhoods: ["Arroios", "Campo de Ourique", "Alvalade", "Estrela", "Avenidas Novas"],
    streets: [
      "Rua da Palma",
      "Rua Rodrigo da Fonseca",
      "Avenida Almirante Reis",
      "Rua Tomaz Ribeiro",
      "Rua Castilho",
      "Rua Pascoal de Melo",
    ],
  },
  {
    name: "Porto",
    code: "prt",
    baseLat: 41.157944,
    baseLng: -8.629105,
    postalPrefix: "40",
    neighborhoods: ["Boavista", "Cedofeita", "Foz", "Bonfim", "Lordelo"],
    streets: [
      "Rua de Cedofeita",
      "Rua do Bonfim",
      "Avenida da Boavista",
      "Rua de Mouzinho da Silveira",
      "Rua de Costa Cabral",
      "Rua de Passos Manuel",
    ],
  },
];

const energyRatings = ["A", "A-", "B+", "B", "B-", "C"];
const offerTypes = ["Arrendamento", "Venda"];
const offerBadges = ["Oferta privada", "Exclusivo", "Novo no mercado"];
const adjectives = ["luminoso", "moderno", "renovado", "contemporaneo", "acolhedor"];
const featureTags = [
  "Varanda",
  "Garagem",
  "Elevador",
  "Vista aberta",
  "Metro",
  "Suite",
  "Cozinha equipada",
  "Ar condicionado",
];

const categories = [
  {
    key: "tranquilo",
    label: "zona tranquila",
    description:
      "Apartamento em zona tranquila, com boa exposicao solar e ambientes silenciosos.",
    tags: ["Zona tranquila", "Zona residencial", "Boa exposicao solar", "Varanda"],
    features: ["Cozinha equipada", "Janelas duplas", "Isolamento acustico"],
  },
  {
    key: "vida-noturna",
    label: "vida noturna",
    description:
      "Imovel central com acesso rapido a comercio, restaurantes e vida noturna.",
    tags: [
      "Zona central",
      "Centro historico",
      "Perto de comercio",
      "Perto de servicos",
      "Perto do metro",
    ],
    features: ["Elevador", "Cozinha open space", "Iluminacao embutida"],
  },
  {
    key: "natureza",
    label: "natureza",
    description:
      "Imovel com contacto direto com natureza, vista aberta e jardim.",
    tags: ["Vista jardim", "Jardim", "Vista serra", "Zona tranquila"],
    features: ["Varanda", "Boa exposicao solar", "Ventilacao natural"],
  },
];

const randomInt = (min, max) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const pickOne = (items) => items[randomInt(0, items.length - 1)];

const shuffle = (items) =>
  items
    .map((value) => ({ value, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map((item) => item.value);

const formatDetails = (rooms, baths, area) =>
  `${rooms} quartos - ${baths} wc - ${area} m2`;

const buildAddress = (street, cityName, prefix) => {
  const number = randomInt(12, 198);
  const suffix = randomInt(100, 999);
  return `${street}, ${number}, ${prefix}${randomInt(0, 9)}-${suffix} ${cityName}`;
};

const buildListing = ({
  city,
  index,
  advertiserId,
  organizationId,
  pricePerM2,
  category,
}) => {
  const rooms = randomInt(1, 4);
  const baths = Math.max(1, Math.min(3, rooms - 1 + randomInt(0, 1)));
  const area = randomInt(45 + rooms * 10, 80 + rooms * 30);
  const price = Math.round(area * pricePerM2);
  const neighborhood = pickOne(city.neighborhoods);
  const street = pickOne(city.streets);
  const baseTags = shuffle(featureTags).slice(0, randomInt(2, 4));
  const tags = Array.from(
    new Set([...(category?.tags ?? []), ...baseTags, pickOne(offerBadges)])
  );
  const title = `T${rooms} ${pickOne(adjectives)} ${category ? `para ${category.label}` : ""} em ${city.name}`;
  const slug = `${city.code}-${String(index + 1).padStart(3, "0")}`;
  return {
    slug,
    title,
    location: `${city.name}, ${neighborhood}`,
    address: buildAddress(street, city.name, city.postalPrefix),
    price,
    rooms,
    baths,
    area,
    yearBuilt: randomInt(1998, 2023),
    floor: randomInt(0, 9),
    condoFee: randomInt(20, 95),
    imi: randomInt(160, 920),
    energy: pickOne(energyRatings),
    description:
      category?.description ??
      "Apartamento com boa exposicao solar, acabamentos atuais e acesso rapido a servicos.",
    details: formatDetails(rooms, baths, area),
    tags,
    features: Array.from(
      new Set(
        shuffle([
          "Cozinha equipada",
          "Roupeiros embutidos",
          "Ar condicionado",
          "Boa exposicao solar",
          "Estacionamento",
          "Pronto a habitar",
          "Varanda ampla",
          ...(category?.features ?? []),
        ]).slice(0, 4)
      )
    ),
    images: [
      `https://picsum.photos/seed/${slug}-1/1200/800`,
      `https://picsum.photos/seed/${slug}-2/1200/800`,
      `https://picsum.photos/seed/${slug}-3/1200/800`,
    ],
    latitude: city.baseLat + (Math.random() - 0.5) * 0.04,
    longitude: city.baseLng + (Math.random() - 0.5) * 0.04,
    status: "ACTIVE",
    offerType: pickOne(offerTypes),
    featured: Math.random() > 0.75,
    advertiserId,
    organizationId,
  };
};

async function main() {
  const users = await prisma.user.findMany({
    where: { role: { in: ["ADVERTISER", "ADMIN"] } },
    select: { id: true },
  });
  const members = await prisma.organizationMember.findMany({
    select: { userId: true, organizationId: true },
  });
  const memberMap = new Map(
    members.map((member) => [member.userId, member.organizationId])
  );
  const candidates = Array.from(
    new Set([...members.map((m) => m.userId), ...users.map((u) => u.id)])
  );
  if (!candidates.length) {
    throw new Error("Nenhum corretor encontrado para associar aos imoveis.");
  }

  await prisma.listing.deleteMany();

  const listings = [];
  const cityPool = cities;
  categories.forEach((category, categoryIndex) => {
    for (let i = 0; i < 5; i += 1) {
      const city = cityPool[(categoryIndex + i) % cityPool.length];
      const pricePerM2 =
        city.name === "Lisboa"
          ? randomInt(5200, 7400)
          : randomInt(3300, 5200);
      const advertiserId = pickOne(candidates);
      const organizationId = memberMap.get(advertiserId) ?? null;
      listings.push(
        buildListing({
          city,
          index: categoryIndex * 5 + i,
          advertiserId,
          organizationId,
          pricePerM2,
          category,
        })
      );
    }
  });

  await prisma.listing.createMany({ data: listings });
  const count = await prisma.listing.count();
  console.log(`Seed concluido. ${count} imoveis inseridos.`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
