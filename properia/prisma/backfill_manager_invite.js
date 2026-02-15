const { randomBytes } = require("crypto");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function generateUniqueCode() {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = randomBytes(3).toString("hex").toUpperCase();
    const exists = await prisma.organization.findFirst({
      where: { managerInviteCode: code },
      select: { id: true },
    });
    if (!exists) return code;
  }
  throw new Error("Nao foi possivel gerar um codigo unico.");
}

async function run() {
  const orgs = await prisma.organization.findMany({
    where: { managerInviteCode: null },
    select: { id: true, name: true },
  });

  if (!orgs.length) {
    console.log("Nenhuma imobiliaria sem managerInviteCode.");
    return;
  }

  for (const org of orgs) {
    const code = await generateUniqueCode();
    await prisma.organization.update({
      where: { id: org.id },
      data: { managerInviteCode: code },
    });
    console.log(`Atualizado ${org.name} -> ${code}`);
  }
}

run()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
