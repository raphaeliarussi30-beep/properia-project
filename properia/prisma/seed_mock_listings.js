require("dotenv/config");
const fs = require("node:fs");
const path = require("node:path");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const cities = [
  {
    name: "Lisboa",
    code: "lis",
    baseLat: 38.736946,
    baseLng: -9.142685,
    neighborhoods: ["Arroios", "Campo de Ourique", "Alvalade", "Estrela", "Avenidas Novas"],
    streets: ["Rua da Palma", "Rua Rodrigo da Fonseca", "Avenida Almirante Reis", "Rua Tomaz Ribeiro", "Rua Castilho"],
  },
  {
    name: "Porto",
    code: "por",
    baseLat: 41.157944,
    baseLng: -8.629105,
    neighborhoods: ["Boavista", "Cedofeita", "Foz", "Bonfim", "Lordelo"],
    streets: ["Rua de Cedofeita", "Rua do Bonfim", "Avenida da Boavista", "Rua de Mouzinho", "Rua de Passos Manuel"],
  },
  {
    name: "Braga",
    code: "brg",
    baseLat: 41.545448,
    baseLng: -8.426507,
    neighborhoods: ["Sao Vicente", "Sao Vitor", "Gualtar", "Real", "Lomar"],
    streets: ["Rua do Castelo", "Avenida da Liberdade", "Rua dos Capelistas", "Rua do Souto", "Rua de Santa Cruz"],
  },
  {
    name: "Coimbra",
    code: "coi",
    baseLat: 40.203314,
    baseLng: -8.410257,
    neighborhoods: ["Baixa", "Solum", "Santa Clara", "Celas", "Norton de Matos"],
    streets: ["Rua Ferreira Borges", "Avenida Fernao de Magalhaes", "Rua da Sofia", "Rua do Brasil", "Rua Larga"],
  },
  {
    name: "Faro",
    code: "far",
    baseLat: 37.019356,
    baseLng: -7.93044,
    neighborhoods: ["Se", "Montenegro", "Estoi", "Penha", "Bom Joao"],
    streets: ["Rua de Santo Antonio", "Avenida 5 de Outubro", "Rua de Portugal", "Rua Jose Lopes", "Rua do Prior"],
  },
  {
    name: "Aveiro",
    code: "avi",
    baseLat: 40.640505,
    baseLng: -8.653754,
    neighborhoods: ["Gloria", "Vera Cruz", "Barrocas", "Esgueira", "Sao Bernardo"],
    streets: ["Rua de Coimbra", "Rua Clube dos Galitos", "Rua Direita", "Rua de Viseu", "Rua Mario Sacramento"],
  },
  {
    name: "Cascais",
    code: "cas",
    baseLat: 38.696683,
    baseLng: -9.42012,
    neighborhoods: ["Centro", "Estoril", "Carcavelos", "Parede", "Alcabideche"],
    streets: ["Rua Amarela", "Rua Frederico Arouca", "Avenida Marginal", "Rua do Poco Novo", "Rua de Oeiras"],
  },
  {
    name: "Setubal",
    code: "set",
    baseLat: 38.524371,
    baseLng: -8.892587,
    neighborhoods: ["Baixa", "Bonfim", "Sado", "Azeitao", "Gambelas"],
    streets: ["Avenida Luisa Todi", "Rua da Saude", "Rua do Quebedo", "Rua de Antonio Maria Eusébio", "Rua dos Pescadores"],
  },
  {
    name: "Leiria",
    code: "lei",
    baseLat: 39.74441,
    baseLng: -8.80754,
    neighborhoods: ["Centro", "Marrazes", "Pousos", "Gandara", "Parceiros"],
    streets: ["Rua da Figueira", "Avenida Marquês de Pombal", "Rua Mouzinho de Albuquerque", "Rua da Restauraçao", "Rua das Olarias"],
  },
  {
    name: "Viana do Castelo",
    code: "vnc",
    baseLat: 41.691827,
    baseLng: -8.834451,
    neighborhoods: ["Santa Maria Maior", "Monserrate", "Areosa", "Darque", "Meadela"],
    streets: ["Rua do Gontim", "Rua Grande", "Avenida dos Combatentes", "Rua de Caminha", "Rua Manuel Espregueira"],
  },
];

const propertyTypes = ["Apartamento", "Moradia", "Loft", "Duplex", "Penthouse"];
const offerTypes = ["Venda", "Arrendamento"];
const energyRatings = ["A", "A-", "B+", "B", "B-", "C"];

const baseFeatures = [
  "Varanda",
  "Garagem",
  "Elevador",
  "Cozinha equipada",
  "Ar condicionado",
  "Roupeiros embutidos",
  "Vista aberta",
  "Suite",
];

const profiles = [
  {
    key: "bright_modern",
    tags: ["Bem iluminado", "Moderno"],
    features: ["Open space", "Cozinha moderna"],
    signals: { r: 0.6, nr: 0.1, m: 0.85, b: 0.9, k: 0.8, ba: 0.4, os: 0.7, iq: 0.85, c: 0.7 },
    poi: { mt: 750, sc: 1200, sp: 500, pk1: 1, rs1: 10 },
  },
  {
    key: "renovated_balcony",
    tags: ["Renovado", "Varanda"],
    features: ["Varanda", "Acabamentos atuais"],
    signals: { r: 0.88, nr: 0.05, m: 0.7, b: 0.75, k: 0.6, ba: 0.8, os: 0.4, iq: 0.8, c: 0.75 },
    poi: { mt: 900, sc: 800, sp: 650, pk1: 2, rs1: 6 },
  },
  {
    key: "near_metro",
    tags: ["Perto do metro", "Mobilidade"],
    features: ["Acesso rapido", "Transportes"],
    signals: { r: 0.4, nr: 0.2, m: 0.5, b: 0.6, k: 0.55, ba: 0.3, os: 0.4, iq: 0.7, c: 0.6 },
    poi: { mt: 220, sc: 1000, sp: 550, pk1: 1, rs1: 12 },
  },
  {
    key: "family_parks",
    tags: ["Familia", "Zona tranquila"],
    features: ["Jardim", "Boa exposicao solar"],
    signals: { r: 0.5, nr: 0.15, m: 0.55, b: 0.75, k: 0.6, ba: 0.5, os: 0.45, iq: 0.78, c: 0.65 },
    poi: { mt: 1100, sc: 420, sp: 480, pk1: 3, rs1: 5 },
  },
  {
    key: "many_restaurants",
    tags: ["Centro", "Vida noturna"],
    features: ["Zona central", "Servicos"],
    signals: { r: 0.55, nr: 0.1, m: 0.65, b: 0.65, k: 0.7, ba: 0.3, os: 0.35, iq: 0.7, c: 0.6 },
    poi: { mt: 650, sc: 1100, sp: 400, pk1: 1, rs1: 22 },
  },
  {
    key: "rustic_dark",
    tags: ["Rustico", "Classico"],
    features: ["Madeira original", "Detalhes classicos"],
    signals: { r: 0.2, nr: 0.4, m: 0.2, b: 0.25, k: 0.4, ba: 0.2, os: 0.2, iq: 0.55, c: 0.55 },
    poi: { mt: 1600, sc: 1300, sp: 900, pk1: 0, rs1: 2 },
  },
  {
    key: "needs_renovation",
    tags: ["Precisa de obras"],
    features: ["Boa estrutura", "Potencial de remodelacao"],
    signals: { r: 0.1, nr: 0.85, m: 0.2, b: 0.3, k: 0.3, ba: 0.2, os: 0.25, iq: 0.5, c: 0.7 },
    poi: { mt: 1400, sc: 900, sp: 700, pk1: 1, rs1: 4 },
  },
  {
    key: "premium_view",
    tags: ["Vista mar", "Destaque"],
    features: ["Vista panoramica", "Varanda"],
    signals: { r: 0.7, nr: 0.05, m: 0.8, b: 0.8, k: 0.75, ba: 0.75, os: 0.5, iq: 0.88, c: 0.8 },
    poi: { mt: 900, sc: 1100, sp: 650, pk1: 1, rs1: 9 },
  },
];

const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pickOne = (items) => items[randomInt(0, items.length - 1)];
const shuffle = (items) =>
  items
    .map((value) => ({ value, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map((item) => item.value);

const readImagePool = () => {
  const folder = path.join(process.cwd(), "public", "uploads", "listings");
  if (!fs.existsSync(folder)) return [];
  return fs
    .readdirSync(folder)
    .filter((file) => !file.startsWith("."))
    .map((file) => `/uploads/listings/${file}`);
};

const buildDetails = (rooms, baths, area) => `${rooms} quartos - ${baths} wc - ${area} m2`;

const buildAddress = (city) => {
  const street = pickOne(city.streets);
  const number = randomInt(10, 220);
  const postal = `${randomInt(10, 99)}${randomInt(0, 9)}-${randomInt(100, 999)}`;
  return `${street}, ${number}, ${postal} ${city.name}`;
};

const buildEmbeddingText = (listing, profile) =>
  [
    listing.title,
    listing.description,
    listing.location,
    listing.address,
    `features: ${(listing.features || []).join(", ")}`,
    `tags: ${(listing.tags || []).join(", ")}`,
    profile?.key ? `profile: ${profile.key}` : "",
  ]
    .filter(Boolean)
    .join("\n");

async function main() {
  const user =
    (await prisma.user.findFirst({ where: { role: "ADVERTISER" } })) ||
    (await prisma.user.findFirst({ where: { role: "ADMIN" } })) ||
    (await prisma.user.findFirst());

  if (!user) {
    throw new Error("Nenhum usuario encontrado para associar aos imoveis.");
  }

  const membership = await prisma.organizationMember.findFirst({
    where: { userId: user.id },
  });

  const imagePool = readImagePool();
  if (!imagePool.length) {
    throw new Error("Nenhuma imagem local encontrada em public/uploads/listings.");
  }

  const now = new Date();
  const listingsToCreate = 50;

  for (let i = 0; i < listingsToCreate; i += 1) {
    const city = pickOne(cities);
    const profile = pickOne(profiles);
    const rooms = randomInt(1, 5);
    const baths = Math.max(1, Math.min(3, rooms - 1 + randomInt(0, 1)));
    const area = randomInt(45 + rooms * 12, 80 + rooms * 28);
    const pricePerM2 =
      city.name === "Lisboa" || city.name === "Cascais"
        ? randomInt(4800, 8200)
        : city.name === "Porto"
          ? randomInt(3600, 6200)
          : randomInt(2100, 4200);
    const price = Math.round(area * pricePerM2);
    const propertyType = pickOne(propertyTypes);
    const offerType = pickOne(offerTypes);
    const neighborhood = pickOne(city.neighborhoods);
    const location = `${city.name}, ${neighborhood}`;
    const title = `${propertyType} T${rooms} ${profile.tags[0] || ""} em ${city.name}`.trim();

    const tags = Array.from(new Set([
      ...profile.tags,
      pickOne(["Destaque", "Novo", "Exclusivo", "Premium"]),
    ]));

    const features = Array.from(
      new Set([
        ...shuffle(baseFeatures).slice(0, 3),
        ...profile.features,
      ])
    );

    const images = shuffle(imagePool).slice(0, randomInt(3, 5));

    const listing = await prisma.listing.create({
      data: {
        slug: null,
        advertiserId: user.id,
        assignedAgentId: user.id,
        organizationId: membership?.organizationId ?? null,
        title,
        location,
        address: buildAddress(city),
        price,
        details: buildDetails(rooms, baths, area),
        description:
          profile.key === "rustic_dark"
            ? "Imovel rustico com charme tradicional e potencial de valorizacao."
            : profile.key === "needs_renovation"
              ? "Imovel com grande potencial para remodelacao total."
              : "Imovel com boa exposicao solar, acabamentos atuais e localizacao estrategica.",
        aiEmbeddingText: "",
        rooms,
        baths,
        area,
        yearBuilt: randomInt(1990, 2024),
        floor: randomInt(0, 9),
        condoFee: randomInt(25, 120),
        imi: randomInt(140, 980),
        energy: pickOne(energyRatings),
        tags,
        features,
        images,
        latitude: city.baseLat + (Math.random() - 0.5) * 0.04,
        longitude: city.baseLng + (Math.random() - 0.5) * 0.04,
        status: "ACTIVE",
        offerType,
        propertyType,
        featured: Math.random() > 0.7,
        viewCount: randomInt(0, 1200),
        enrichmentStatus: "DONE",
        enrichmentAttempts: 1,
        enrichmentUpdatedAt: now,
      },
    });

    await prisma.listingSignals.create({
      data: {
        listingId: listing.id,
        v: 1,
        ...profile.signals,
      },
    });

    await prisma.listingPoiSummary.create({
      data: {
        listingId: listing.id,
        v: 1,
        ...profile.poi,
      },
    });

    const aiEmbeddingText = buildEmbeddingText(
      { ...listing, features, tags },
      profile
    );

    await prisma.listing.update({
      where: { id: listing.id },
      data: { aiEmbeddingText },
    });
  }

  const total = await prisma.listing.count();
  console.log(`Seed mock concluido. Total listings no banco: ${total}.`);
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
