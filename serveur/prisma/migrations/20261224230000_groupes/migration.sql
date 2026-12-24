-- Le classement entre amis : des groupes, leurs membres et leurs scores au défi du jour.

-- CreateTable
CREATE TABLE "participants" (
    "id" TEXT NOT NULL,
    "cle" TEXT NOT NULL,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "groupes" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "groupes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "membres" (
    "groupeId" INTEGER NOT NULL,
    "participantId" TEXT NOT NULL,
    "pseudo" TEXT NOT NULL,
    "pseudoCle" TEXT NOT NULL,
    "arriveLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "membres_pkey" PRIMARY KEY ("groupeId", "participantId")
);

-- CreateTable
CREATE TABLE "scores" (
    "participantId" TEXT NOT NULL,
    "jour" TEXT NOT NULL,
    "justes" INTEGER NOT NULL,

    CONSTRAINT "scores_pkey" PRIMARY KEY ("participantId", "jour")
);

-- CreateIndex
CREATE UNIQUE INDEX "participants_cle_key" ON "participants"("cle");
CREATE UNIQUE INDEX "groupes_code_key" ON "groupes"("code");
CREATE UNIQUE INDEX "membres_groupeId_pseudoCle_key" ON "membres"("groupeId", "pseudoCle");
CREATE INDEX "membres_participantId_idx" ON "membres"("participantId");

-- AddForeignKey
ALTER TABLE "membres" ADD CONSTRAINT "membres_groupeId_fkey" FOREIGN KEY ("groupeId") REFERENCES "groupes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "membres" ADD CONSTRAINT "membres_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "scores" ADD CONSTRAINT "scores_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Seul le serveur lit et écrit, comme pour les autres tables.
ALTER TABLE "participants" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "groupes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "membres" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "scores" ENABLE ROW LEVEL SECURITY;
