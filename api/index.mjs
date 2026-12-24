// Sur Vercel, toutes les adresses en /api arrivent ici, puis dans le serveur Express.
const sansBase = (req, res) => {
  res.statusCode = 503;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify({ erreur: "Le jeu en ligne n'est pas encore ouvert" }));
};

export default process.env.DATABASE_URL ? (await import("../serveur/index.mjs")).default : sansBase;
