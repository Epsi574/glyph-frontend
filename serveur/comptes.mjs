// Les comptes des joueurs, avec Better Auth. Tout reste dans la base du jeu : un joueur est
// un utilisateur, et son pseudo est son nom. La session tient dans un cookie que le code
// de la page ne peut pas lire.
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { fromNodeHeaders, toNodeHandler } from "better-auth/node";
import { prismaAdapter } from "better-auth/adapters/prisma";

const UN_JOUR = 60 * 60 * 24;

export function creerComptes({ prisma, secret, hotes, derriereVercel = false }) {
  const auth = betterAuth({
    appName: "Glyph",
    secret,
    baseURL: { allowedHosts: hotes, fallback: `https://${hotes[0]}` },
    database: prismaAdapter(prisma, { provider: "postgresql", transaction: true }),
    emailAndPassword: { enabled: true, minPasswordLength: 8 },
    user: {
      modelName: "joueur",
      fields: { name: "pseudo", emailVerified: "mailVerifie", createdAt: "dateInscription", updatedAt: "modifieLe" },
    },
    session: { expiresIn: 30 * UN_JOUR, updateAge: UN_JOUR },
    account: { modelName: "acces" },
    // Par adresse IP : 5 connexions par minute, 10 inscriptions par heure.
    rateLimit: {
      enabled: true,
      storage: "database",
      modelName: "essais",
      customRules: { "/sign-in/email": { window: 60, max: 5 }, "/sign-up/email": { window: 3600, max: 10 } },
    },
    advanced: { trustedProxyHeaders: derriereVercel, cookiePrefix: "glyph" },
    telemetry: { enabled: false },
    databaseHooks: { user: { create: { before: verifierPseudo } } },
  });

  async function verifierPseudo({ name: pseudo }) {
    if (!/^[a-zA-Z0-9_-]{3,20}$/.test(pseudo)) {
      throw new APIError("BAD_REQUEST", { message: "Le pseudo doit faire de 3 à 20 caractères : lettres sans accent, chiffres, tiret et tiret bas", code: "PSEUDO" });
    }
    // Dans le jeu, « toi » désigne le joueur lui-même.
    if (pseudo === "toi" || (await prisma.joueur.findUnique({ where: { pseudo } }))) {
      throw new APIError("CONFLICT", { message: "Ce pseudo est déjà pris", code: "PSEUDO" });
    }
  }

  return {
    repondre: toNodeHandler(auth),
    // Une session utilisée est prolongée : il faut alors renvoyer le cookie au navigateur.
    async identifier(req, res) {
      const { headers, response } = await auth.api.getSession({ headers: fromNodeHeaders(req.headers), returnHeaders: true });
      const cookies = headers.getSetCookie();
      if (cookies.length) res.append("Set-Cookie", cookies);
      return response?.user;
    },
  };
}
