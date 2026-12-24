// Une règle du jeu n'est pas respectée. `statut` est le code HTTP que l'API renvoie.
export class ErreurJeu extends Error {
  constructor(message, statut = 400, detail) {
    super(message);
    this.name = "ErreurJeu";
    this.statut = statut;
    this.detail = detail;
  }
}
