# Où on en est

Mis à jour le 24 décembre 2026. À actualiser à chaque étape finie. Ce fichier reste court : le passé va dans `docs/historique.md`, les idées dans `docs/idees/a-faire.md`.

## Aujourd'hui

Glyph a été repris presque entièrement le 24 décembre 2026. La nouvelle version est en ligne sur le site public depuis ce jour.

| Étape | État |
|---|---|
| 1. Première version, avec comptes, packs et marché | Faite en avril |
| 2. Nouvelle règle de rareté et nouveau dictionnaire | Faite |
| 3. Nouveau site, duels et démo sans compte | Faite |
| 4. Un seul dépôt, serveur protégé contre les clics simultanés | Faite |
| 5. Base et comptes sur Neon, serveur sur Vercel | Faite |
| 6. README et images | Faite |
| 7. Mise en ligne sur le site public | Faite le 24 décembre |
| 8. Défi du jour, sans compte, avec un résultat à partager | Codée, attend l'essai et l'accord de Pierre |
| 9. Classement entre amis, sur le défi du jour | Codé, attend l'accord de Pierre |
| 10. Offres entre joueurs, pour un mot qui n'est pas en vente | Codées, attendent l'essai et l'accord de Pierre |
| 11. Missions du jour et lots vendus au jeu | Codés, attendent l'essai et l'accord de Pierre |

## En cours

Les offres, les missions et les lots, sur la branche `claude/project-thread-f2y7uz` (PR 6).

Le défi du jour, sur la branche `claude/project-thread-zaagn8`. Le classement entre amis, sur `claude/project-thread-v1j6au`, construit par-dessus : fusionner le défi d'abord.

## À essayer par Pierre

- Créer un compte sur le site public (https://glyph-frontend-beta.vercel.app/register), ouvrir un pack, vendre un mot. Personne ne l'a encore fait sur la vraie base.
- Le défi du jour (`/defi`), et coller le résultat dans WhatsApp.
- Le classement entre amis (`/amis`) : créer un groupe et envoyer le lien à quelqu'un. Possible seulement après la fusion, car il lui faut ses nouvelles tables.
- La démo sur un vrai téléphone.
- Dire si les choix faits par Claude lui vont (liste dans `docs/idees/a-faire.md`).

## À faire à la fusion

1. Vérifier que Vercel met bien le site à jour : la fusion précédente ne l'avait pas déclenché, il a fallu créer le déploiement à la main.
2. Vérifier l'inscription sur l'adresse publique. Si elle est refusée avec une erreur 403, voir « Les adresses du site » dans `docs/technique/en-ligne-et-comptes.md`.
3. Retirer le dépôt `glyph-backend` du projet Claude Code : une session y lirait l'ancien serveur.

## Ensuite, au choix de Pierre

1. Retrouver un mot de passe perdu, ce qui demande un service d'envoi de mails.
2. Une des grandes idées d'avril : collections (voir `docs/idees/a-faire.md`).
3. Renommer le dépôt en `glyph` et archiver `glyph-backend`.
