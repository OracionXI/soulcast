import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const prisma = new PrismaClient();

async function main() {
  console.log("Starting seed...");

  console.log("🤖 Seeding AI models...");

  const models = [
    {
      name: "bartowski/cognitivecomputations_Dolphin-Mistral-24B-Venice-Edition-GGUF",
      displayName: "Dolphin Mistral 24B Venice",
      provider: "local",
      description: "Large model with excellent reasoning capabilities",
      isActive: true,
      order: 1,
    },
    {
      name: "KoboldAI/LLaMA2-13B-Psyfighter2-GGUF",
      displayName: "LLaMA2 13B Psyfighter",
      provider: "local",
      description: "Optimized for roleplay and creative writing",
      isActive: true,
      order: 2,
    },
    {
      name: "TheBloke/MythoMax-L2-13B-GGUF",
      displayName: "MythoMax 13B",
      provider: "local",
      description: "Excellent for creative storytelling and roleplay",
      isActive: true,
      order: 3,
    },
  ];

  for (const model of models) {
    const created = await prisma.model.upsert({
      where: { name: model.name },
      update: {
        displayName: model.displayName,
        provider: model.provider,
        description: model.description,
        isActive: model.isActive,
        order: model.order,
      },
      create: model,
    });
    console.log("✅ Created/Updated AI model:", created.displayName);
  }

  console.log("🎉 Seeding completed!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:");
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });