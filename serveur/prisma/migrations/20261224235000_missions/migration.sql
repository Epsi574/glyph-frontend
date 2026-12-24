-- Les missions du jour déjà payées.
CREATE TABLE "missions" (
    "joueurId" TEXT NOT NULL,
    "jour" TEXT NOT NULL,
    "mission" TEXT NOT NULL,

    CONSTRAINT "missions_pkey" PRIMARY KEY ("joueurId","jour","mission")
);

ALTER TABLE "missions" ADD CONSTRAINT "missions_joueurId_fkey" FOREIGN KEY ("joueurId") REFERENCES "joueurs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
