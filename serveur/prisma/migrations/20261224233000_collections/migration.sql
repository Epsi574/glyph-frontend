-- Les paliers de collection dont un joueur a déjà reçu les pièces.
-- La clé interdit de toucher deux fois le même, même avec dix clics en même temps.
CREATE TABLE "recompenses" (
    "joueurId" TEXT NOT NULL,
    "collection" TEXT NOT NULL,
    "objectif" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recompenses_pkey" PRIMARY KEY ("joueurId","collection","objectif")
);

ALTER TABLE "recompenses" ADD CONSTRAINT "recompenses_joueurId_fkey" FOREIGN KEY ("joueurId") REFERENCES "joueurs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "recompenses" ENABLE ROW LEVEL SECURITY;
