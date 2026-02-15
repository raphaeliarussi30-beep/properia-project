const { PrismaClient } = require("@prisma/client");
const crypto = require("crypto");

const prisma = new PrismaClient();

const randomCode = (prefix) =>
  `${prefix}-${crypto.randomBytes(4).toString("hex")}`.toUpperCase();

const startOfMonth = (date) =>
  new Date(date.getFullYear(), date.getMonth(), 1, 9, 0, 0, 0);

const addMonths = (date, months) =>
  new Date(date.getFullYear(), date.getMonth() + months, 1, 9, 0, 0, 0);

const addDays = (date, days) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

async function upsertUser({ email, name, role }) {
  return prisma.user.upsert({
    where: { email },
    update: { name, role },
    create: { email, name, role },
  });
}

async function main() {
  const orgName = "Era Imobiliaria";
  const corretorEmail = "corretor1@era.com";

  let organization = await prisma.organization.findFirst({
    where: { name: orgName },
  });
  if (!organization) {
    organization = await prisma.organization.create({
      data: {
        name: orgName,
        inviteCode: randomCode("ERA"),
        managerInviteCode: randomCode("ERA-M"),
      },
    });
  }

  const corretor = await upsertUser({
    email: corretorEmail,
    name: "Corretor 1",
    role: "ADVERTISER",
  });

  await prisma.organizationMember.upsert({
    where: {
      organizationId_userId: {
        organizationId: organization.id,
        userId: corretor.id,
      },
    },
    update: { role: "AGENT" },
    create: {
      organizationId: organization.id,
      userId: corretor.id,
      role: "AGENT",
    },
  });

  const listingTitles = ["Mock Era Listing 1", "Mock Era Listing 2"];
  const listings = [];
  for (const title of listingTitles) {
    let listing = await prisma.listing.findFirst({
      where: { organizationId: organization.id, title },
    });
    if (!listing) {
      listing = await prisma.listing.create({
        data: {
          title,
          location: "Lisboa",
          address: "Rua Mock 123",
          price: 250000,
          details: "T2 · 80 m2",
          description: "Anuncio mock para testes de dashboard.",
          rooms: 2,
          baths: 1,
          area: 80,
          tags: [],
          features: [],
          images: [],
          latitude: 38.736946,
          longitude: -9.142685,
          offerType: "Venda",
          status: "ACTIVE",
          advertiserId: corretor.id,
          organizationId: organization.id,
        },
      });
    }
    listings.push(listing);
  }

  const clients = [];
  for (let i = 1; i <= 20; i += 1) {
    const client = await upsertUser({
      email: `cliente${i}@mock-era.com`,
      name: `Cliente ${i}`,
      role: "CLIENT",
    });
    clients.push(client);
  }

  const now = new Date();
  const forcedMonth = process.env.MOCK_MONTH;
  const baseDate = forcedMonth
    ? new Date(`${forcedMonth}-01T09:00:00`)
    : now;
  const monthStart = startOfMonth(baseDate);
  const prevMonthStart = addMonths(monthStart, -1);

  const conversationDates = Array.from({ length: 10 }, (_, idx) =>
    addDays(monthStart, idx + 1)
  );
  const prevConversationDates = Array.from({ length: 10 }, (_, idx) =>
    addDays(prevMonthStart, idx + 1)
  );

  const allConversationDates = [
    ...conversationDates.map((date, idx) => ({ date, idx })),
    ...prevConversationDates.map((date, idx) => ({ date, idx: idx + 10 })),
  ];

  for (const { date, idx } of allConversationDates) {
    const client = clients[idx % clients.length];
    const listing = listings[idx % listings.length];
    const lastClientMessageAt = addDays(date, 0);
    const lastAdvertiserMessageAt =
      idx % 3 === 0 ? null : addDays(date, 0);
    const nextFollowUpAt = idx % 4 === 0 ? addDays(date, 2) : null;
    await prisma.conversation.upsert({
      where: {
        listingId_clientId_organizationId: {
          listingId: listing.id,
          clientId: client.id,
          organizationId: organization.id,
        },
      },
      update: {
        assignedAgentId: corretor.id,
        status: idx % 2 === 0 ? "ACTIVE" : "NEW",
        createdAt: date,
        lastClientMessageAt,
        lastAdvertiserMessageAt,
        nextFollowUpAt,
      },
      create: {
        listingId: listing.id,
        clientId: client.id,
        organizationId: organization.id,
        assignedAgentId: corretor.id,
        status: idx % 2 === 0 ? "ACTIVE" : "NEW",
        createdAt: date,
        lastClientMessageAt,
        lastAdvertiserMessageAt,
        nextFollowUpAt,
      },
    });
  }

  const visitDates = Array.from({ length: 10 }, (_, idx) =>
    addDays(monthStart, idx + 2)
  );
  const prevVisitDates = Array.from({ length: 10 }, (_, idx) =>
    addDays(prevMonthStart, idx + 2)
  );

  const allVisitDates = [
    ...visitDates.map((date, idx) => ({ date, idx })),
    ...prevVisitDates.map((date, idx) => ({ date, idx: idx + 10 })),
  ];

  for (const { date, idx } of allVisitDates) {
    const client = clients[idx % clients.length];
    const listing = listings[idx % listings.length];
    await prisma.visit.create({
      data: {
        listingId: listing.id,
        clientId: client.id,
        advertiserId: corretor.id,
        scheduledAt: addDays(date, 0),
        status: "CONFIRMED",
      },
    });
  }

  console.log("Mock dashboard data created for Era Imobiliaria.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
