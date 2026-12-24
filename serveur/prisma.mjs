import { PrismaClient } from "./genere/index.js";
import { PrismaPg } from "@prisma/adapter-pg";

export const creerPrisma = (url = process.env.DATABASE_URL) =>
  new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
