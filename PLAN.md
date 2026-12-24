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
| 8. Défi du jour, sans compte, avec un résultat à partager | En ligne depuis le 24 décembre |
| 9. Classement entre amis, sur le défi du jour | En ligne depuis le 24 décembre |
| 10. Collections à compléter | Codées, attendent l'essai et l'accord de Pierre |

## En cours

Les collections à compléter, sur la branche `claude/project-thread-znk12t`. À la fusion, la table `recompenses` se crée toute seule. Avant, elles ne marchent que dans la démo.

## À essayer par Pierre

- Créer un compte sur le site public (https://glyph-frontend-beta.vercel.app/register), ouvrir un pack, vendre un mot. Personne ne l'a encore fait sur la vraie base.
- Le défi du jour (`/defi`), et coller le résultat dans WhatsApp.
- Le classement entre amis (`/amis`) : créer un groupe et envoyer le lien à quelqu'un.
- Les collections à compléter (Collection, puis « À compléter »).
- La démo sur un vrai téléphone.
- Dire si les choix faits par Claude lui vont (liste dans `docs/idees/a-faire.md`).

## À faire à la fusion

1. Vérifier que Vercel met bien le site à jour : la fusion précédente ne l'avait pas déclenché, il a fallu créer le déploiement à la main.
2. Vérifier l'inscription sur l'adresse publique. Si elle est refusée avec une erreur 403, voir « Les adresses du site » dans `docs/technique/en-ligne-et-comptes.md`.
3. Retirer le dépôt `glyph-backend` du projet Claude Code : une session y lirait l'ancien serveur.

## Ensuite, au choix de Pierre

1. Retrouver un mot de passe perdu, ce qui demande un service d'envoi de mails.
2. Une autre grande idée d'avril, comme des vagues de nouveaux mots (voir `docs/idees/a-faire.md`).
3. Renommer le dépôt en `glyph` et archiver `glyph-backend`.
