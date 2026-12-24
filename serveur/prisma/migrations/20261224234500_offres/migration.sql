-- Proposer un prix pour un mot qui n'est pas en vente.
CREATE TABLE "offres" (
    "id" SERIAL NOT NULL,
    "motId" INTEGER NOT NULL,
    "acheteurId" TEXT NOT NULL,
    "prix" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "offres_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "offres_acheteurId_idx" ON "offres"("acheteurId");

CREATE UNIQUE INDEX "offres_motId_acheteurId_key" ON "offres"("motId", "acheteurId");

ALTER TABLE "offres" ADD CONSTRAINT "offres_motId_fkey" FOREIGN KEY ("motId") REFERENCES "inventaire"("motId") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "offres" ADD CONSTRAINT "offres_acheteurId_fkey" FOREIGN KEY ("acheteurId") REFERENCES "joueurs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
