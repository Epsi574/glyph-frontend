// Compare un prix à la cote du mot.
export function Ecart({ prix, cote }) {
  const ecart = Math.round((prix / cote - 1) * 100);
  if (ecart <= -5) return <span className="affaire">{-ecart} % sous la cote</span>;
  if (ecart >= 5) return <span className="cher">{ecart} % au-dessus</span>;
  return <span className="vendeur">au prix de la cote</span>;
}
