-- CreateTable
CREATE TABLE "mots" (
    "id" INTEGER NOT NULL,
    "mot" TEXT NOT NULL,
    "tier" INTEGER NOT NULL,
    "categorie" TEXT NOT NULL DEFAULT 'nom',
    "longueur" INTEGER NOT NULL,
    "frequence" DOUBLE PRECISION NOT NULL,
    "cote" INTEGER NOT NULL,

    CONSTRAINT "mots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "joueurs" (
    "id" TEXT NOT NULL,
    "pseudo" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "mailVerifie" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "modifieLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "monnaie" INTEGER NOT NULL DEFAULT 150,
    "dernierPack" TIMESTAMP(3),
    "dateInscription" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "duelJour" TEXT,
    "duelJoues" INTEGER NOT NULL DEFAULT 0,
    "duelGagnes" INTEGER NOT NULL DEFAULT 0,
    "duelMotA" INTEGER,
    "duelMotB" INTEGER,

    CONSTRAINT "joueurs_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "joueurs_monnaie_positive" CHECK ("monnaie" >= 0)
);

-- CreateTable
CREATE TABLE "inventaire" (
    "motId" INTEGER NOT NULL,
    "joueurId" TEXT NOT NULL,
    "obtenuLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "slot" INTEGER,

    CONSTRAINT "inventaire_pkey" PRIMARY KEY ("motId")
);

-- CreateTable
CREATE TABLE "marche" (
    "id" SERIAL NOT NULL,
    "motId" INTEGER NOT NULL,
    "vendeurId" TEXT NOT NULL,
    "prix" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "marche_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" SERIAL NOT NULL,
    "motId" INTEGER NOT NULL,
    "acheteurId" TEXT NOT NULL,
    "vendeurId" TEXT NOT NULL,
    "prix" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "acces" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "password" TEXT,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "acces_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verifications" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "essais" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "lastRequest" BIGINT NOT NULL,

    CONSTRAINT "essais_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "mots_mot_key" ON "mots"("mot");
CREATE INDEX "mots_tier_idx" ON "mots"("tier");
CREATE INDEX "mots_frequence_idx" ON "mots"("frequence");
CREATE UNIQUE INDEX "joueurs_pseudo_key" ON "joueurs"("pseudo");
CREATE UNIQUE INDEX "joueurs_email_key" ON "joueurs"("email");
CREATE INDEX "inventaire_joueurId_idx" ON "inventaire"("joueurId");
CREATE UNIQUE INDEX "marche_motId_key" ON "marche"("motId");
CREATE INDEX "marche_vendeurId_idx" ON "marche"("vendeurId");
CREATE UNIQUE INDEX "sessions_token_key" ON "sessions"("token");
CREATE INDEX "sessions_userId_idx" ON "sessions"("userId");
CREATE UNIQUE INDEX "acces_providerId_accountId_key" ON "acces"("providerId", "accountId");
CREATE INDEX "acces_userId_idx" ON "acces"("userId");
CREATE INDEX "verifications_identifier_idx" ON "verifications"("identifier");
CREATE UNIQUE INDEX "essais_key_key" ON "essais"("key");

-- AddForeignKey
ALTER TABLE "inventaire" ADD CONSTRAINT "inventaire_joueurId_fkey" FOREIGN KEY ("joueurId") REFERENCES "joueurs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "inventaire" ADD CONSTRAINT "inventaire_motId_fkey" FOREIGN KEY ("motId") REFERENCES "mots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "marche" ADD CONSTRAINT "marche_vendeurId_fkey" FOREIGN KEY ("vendeurId") REFERENCES "joueurs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "marche" ADD CONSTRAINT "marche_motId_fkey" FOREIGN KEY ("motId") REFERENCES "mots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_motId_fkey" FOREIGN KEY ("motId") REFERENCES "mots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_acheteurId_fkey" FOREIGN KEY ("acheteurId") REFERENCES "joueurs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_vendeurId_fkey" FOREIGN KEY ("vendeurId") REFERENCES "joueurs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "joueurs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "acces" ADD CONSTRAINT "acces_userId_fkey" FOREIGN KEY ("userId") REFERENCES "joueurs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Seul le serveur lit et écrit, en propriétaire des tables. Si un jour quelqu'un ouvre
-- un accès public à la base, aucune table n'est lisible sans règle écrite exprès.
ALTER TABLE "mots" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "joueurs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "inventaire" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "marche" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "transactions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "acces" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "verifications" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "essais" ENABLE ROW LEVEL SECURITY;
