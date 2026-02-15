const { createServer } = require("http");
const { Server } = require("socket.io");
const { PrismaClient } = require("@prisma/client");

require("dotenv").config({ path: ".env.local" });

const prisma = new PrismaClient();
const port = Number(process.env.SOCKET_PORT || 3001);
const httpServer = createServer();

const randomItem = (items) => items[Math.floor(Math.random() * items.length)];

const buildFakeLead = () => {
  const budgets = [
    "150.000-220.000",
    "220.000-320.000",
    "320.000-450.000",
    "450.000-600.000",
  ];
  const rooms = [1, 2, 3, 4];
  const cities = ["Lisboa", "Porto", "Braga", "Faro", "Cascais", "Coimbra"];
  const mustHave = [
    "varanda",
    "garagem",
    "vista mar",
    "metro proximo",
    "suite",
    "ar condicionado",
  ];
  const preference = {
    budgetRange: randomItem(budgets),
    rooms: randomItem(rooms),
    cities: [randomItem(cities), randomItem(cities)].filter(
      (value, index, self) => self.indexOf(value) === index
    ),
    mustHave: [randomItem(mustHave), randomItem(mustHave)].filter(
      (value, index, self) => self.indexOf(value) === index
    ),
  };
  const summary = `Cliente busca ${preference.rooms} quartos em ${preference.cities.join(
    " ou "
  )}, com ${preference.mustHave.join(", ")} e budget ${preference.budgetRange}.`;
  return {
    aiSummary: summary,
    aiPreferences: preference,
    aiLeadScore: Math.floor(45 + Math.random() * 50),
    nextFollowUpAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 2),
  };
};

const io = new Server(httpServer, {
  cors: {
    origin: ["http://localhost:3000"],
    credentials: true,
  },
});

io.on("connection", (socket) => {
  console.log("socket connected", { id: socket.id });
  socket.on("joinUserRoom", (payload) => {
    const { userId } = payload ?? {};
    if (!userId) return;
    socket.join(`user:${userId}`);
  });

  socket.on("notifyUser", (payload) => {
    const { userId, notification } = payload ?? {};
    if (!userId || !notification) return;
    io.to(`user:${userId}`).emit("notification", notification);
  });
  socket.on("joinConversation", async (payload, ack) => {
    try {
      const { listingId, clientId, advertiserId, createIfMissing } = payload ?? {};
      if (!listingId || !clientId) {
        if (typeof ack === "function") {
          ack({ error: "Parametros invalidos." });
        }
        return;
      }

      const listing = await prisma.listing.findUnique({
        where: { id: listingId },
        select: { advertiserId: true, organizationId: true },
      });

      if (!listing) {
        if (typeof ack === "function") {
          ack({ error: "Imovel nao encontrado." });
        }
        return;
      }

      const resolvedAdvertiserId = listing.organizationId
        ? null
        : advertiserId || listing.advertiserId;

      const assignedAgentId = listing.organizationId
        ? listing.advertiserId
        : null;

      const shouldCreate = createIfMissing !== false;

      const conversation = listing.organizationId
        ? shouldCreate
          ? await prisma.conversation.upsert({
              where: {
                listingId_clientId_organizationId: {
                  listingId,
                  clientId,
                  organizationId: listing.organizationId,
                },
              },
              update: {
                clientLastReadAt: new Date(),
                organizationId: listing.organizationId,
              },
              create: {
                listingId,
                clientId,
                organizationId: listing.organizationId,
                assignedAgentId,
                clientLastReadAt: new Date(),
              },
            })
          : await prisma.conversation.findUnique({
              where: {
                listingId_clientId_organizationId: {
                  listingId,
                  clientId,
                  organizationId: listing.organizationId,
                },
              },
            })
        : shouldCreate
          ? await prisma.conversation.upsert({
              where: {
                listingId_clientId_advertiserId: {
                  listingId,
                  clientId,
                  advertiserId: resolvedAdvertiserId,
                },
              },
              update: {
                clientLastReadAt: new Date(),
              },
              create: {
                listingId,
                clientId,
                advertiserId: resolvedAdvertiserId,
                clientLastReadAt: new Date(),
              },
            })
          : await prisma.conversation.findUnique({
              where: {
                listingId_clientId_advertiserId: {
                  listingId,
                  clientId,
                  advertiserId: resolvedAdvertiserId,
                },
              },
            });

      if (!conversation) {
        if (typeof ack === "function") {
          ack({ conversationId: null, messages: [] });
        }
        return;
      }

      // Debug: track assignment on join
      console.log("joinConversation", {
        listingId,
        clientId,
        organizationId: listing.organizationId ?? null,
        assignedAgentId: conversation.assignedAgentId ?? null,
      });

      const messages = await prisma.message.findMany({
        where: { conversationId: conversation.id },
        orderBy: { createdAt: "asc" },
        take: 50,
      });

      const room = `conversation:${conversation.id}`;
      socket.join(room);

      if (typeof ack === "function") {
        ack({
          conversationId: conversation.id,
          messages: messages.map((message) => ({
            id: message.id,
            conversationId: conversation.id,
            senderId: message.senderId,
            body: message.body,
            createdAt: message.createdAt.toISOString(),
          })),
        });
      }
    } catch (error) {
      if (typeof ack === "function") {
        ack({ error: "Nao foi possivel entrar na conversa." });
      }
    }
  });

  socket.on("joinConversationById", async (payload, ack) => {
    try {
      const { conversationId, userId } = payload ?? {};
      console.log("joinConversationById", { conversationId, userId });
      if (!conversationId || !userId) {
        if (typeof ack === "function") {
          ack({ error: "Parametros invalidos." });
        }
        return;
      }

      const conversation = await prisma.conversation.findUnique({
        where: { id: conversationId },
        select: {
          id: true,
          clientId: true,
          advertiserId: true,
          assignedAgentId: true,
          organizationId: true,
        },
      });

      if (
        !conversation ||
        (userId !== conversation.clientId &&
          userId !== conversation.advertiserId &&
          userId !== conversation.assignedAgentId)
      ) {
        if (typeof ack === "function") {
          ack({ error: "Nao autorizado." });
        }
        return;
      }

      await prisma.conversation.update({
        where: { id: conversationId },
        data:
          userId === conversation.clientId
            ? { clientLastReadAt: new Date() }
            : { advertiserLastReadAt: new Date() },
      });

      const messages = await prisma.message.findMany({
        where: { conversationId },
        orderBy: { createdAt: "asc" },
        take: 50,
      });

      const room = `conversation:${conversationId}`;
      socket.join(room);

      if (typeof ack === "function") {
        ack({
          conversationId,
          messages: messages.map((message) => ({
            id: message.id,
            conversationId,
            senderId: message.senderId,
            body: message.body,
            createdAt: message.createdAt.toISOString(),
          })),
        });
      }
    } catch (error) {
      if (typeof ack === "function") {
        ack({ error: "Nao foi possivel entrar na conversa." });
      }
    }
  });

  socket.on("sendMessage", async (payload, ack) => {
    try {
      const { conversationId, senderId, body } = payload ?? {};
      console.log("sendMessage", {
        conversationId,
        senderId,
        hasBody: Boolean(body),
      });
      if (!conversationId || !senderId || !body) {
        if (typeof ack === "function") {
          ack({ error: "Mensagem invalida." });
        }
        return;
      }

      const conversation = await prisma.conversation.findUnique({
        where: { id: conversationId },
        select: {
          id: true,
          clientId: true,
          advertiserId: true,
          assignedAgentId: true,
          listing: { select: { title: true } },
          client: { select: { name: true } },
        },
      });

      if (
        !conversation ||
        (senderId !== conversation.clientId &&
          senderId !== conversation.advertiserId &&
          senderId !== conversation.assignedAgentId)
      ) {
        if (typeof ack === "function") {
          ack({ error: "Nao autorizado." });
        }
        return;
      }

      const message = await prisma.message.create({
        data: {
          conversationId,
          senderId,
          body: String(body).trim(),
        },
      });

      const isClient = senderId === conversation.clientId;
      await prisma.conversation.update({
        where: { id: conversationId },
        data: {
          updatedAt: new Date(),
          lastMessageAt: new Date(),
          lastClientMessageAt: isClient ? new Date() : undefined,
          lastAdvertiserMessageAt: !isClient ? new Date() : undefined,
        },
      });

      if (isClient) {
        const clientMessageCount = await prisma.message.count({
          where: { conversationId, senderId: conversation.clientId },
        });
        if (clientMessageCount % 5 === 0) {
          const lead = buildFakeLead();
          await prisma.conversation.update({
            where: { id: conversationId },
            data: {
              aiSummary: lead.aiSummary,
              aiPreferences: lead.aiPreferences,
              aiLeadScore: lead.aiLeadScore,
              nextFollowUpAt: lead.nextFollowUpAt,
              sourcePrompt: String(body).slice(0, 500),
            },
          });
        }
      }

      const room = `conversation:${conversationId}`;
      const payloadMessage = {
        id: message.id,
        conversationId,
        senderId: message.senderId,
        body: message.body,
        createdAt: message.createdAt.toISOString(),
      };

      io.to(room).emit("message", payloadMessage);
      if (isClient) {
        const listingTitle = conversation.listing?.title ?? "Imovel";
        const clientName = conversation.client?.name ?? "Cliente";
        const notification = {
          id: message.id,
          type: "message",
          title: "Nova mensagem",
          body: message.body,
          conversationId,
          listingTitle,
          clientName,
          href: "/leads",
          createdAt: message.createdAt.toISOString(),
        };
        if (conversation.advertiserId) {
          await prisma.notification.create({
            data: {
              userId: conversation.advertiserId,
              type: "message",
              title: "Nova mensagem",
              body: message.body,
              clientName,
              listingTitle,
              href: "/leads",
              createdAt: message.createdAt,
            },
          });
          io.to(`user:${conversation.advertiserId}`).emit(
            "notification",
            notification
          );
        }
        if (conversation.assignedAgentId) {
          await prisma.notification.create({
            data: {
              userId: conversation.assignedAgentId,
              type: "message",
              title: "Nova mensagem",
              body: message.body,
              clientName,
              listingTitle,
              href: "/leads",
              createdAt: message.createdAt,
            },
          });
          io.to(`user:${conversation.assignedAgentId}`).emit(
            "notification",
            notification
          );
        }
      }
      if (typeof ack === "function") {
        ack({ ok: true });
      }
    } catch (error) {
      if (typeof ack === "function") {
        ack({ error: "Nao foi possivel enviar a mensagem." });
      }
    }
  });

  socket.on("typing", (payload) => {
    const { conversationId, senderId, isTyping } = payload ?? {};
    if (!conversationId || !senderId) return;
    const room = `conversation:${conversationId}`;
    socket.to(room).emit("typing", { conversationId, senderId, isTyping: !!isTyping });
  });
});

httpServer.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Socket server rodando em http://localhost:${port}`);
});

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  process.exit(0);
});
