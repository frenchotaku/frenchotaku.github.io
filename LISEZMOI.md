# Site de TheFrenchOtaku

Le site est dans `site/`. Toutes les heures, GitHub lance `scripts/maj.mjs`, qui récupère :

- les miniatures des dernières vidéos YouTube, sans les Shorts ;
- la première photo de chaque post de @frenchotaku.photo, une fois Instagram relié.

## Modifier le site

Chaque changement envoyé sur la branche `main` est mis en ligne tout seul, en une minute environ. L'avancement se voit dans l'onglet « Actions ».

## Relier Instagram (une seule fois)

À lire avant : « Accord des personnes », plus bas.

1. Le compte Instagram doit être professionnel (type « Créateur »).
2. Sur https://developers.facebook.com, créez une application avec le cas d'usage Instagram, puis « API setup with Instagram login ».
3. Dans « Generate access tokens », cliquez sur « Add account », connectez @frenchotaku.photo et copiez le jeton.
4. Sur GitHub : Settings > Secrets and variables > Actions > New repository secret. Nom : `INSTAGRAM_TOKEN`. Valeur : le jeton. Ne le partagez jamais ailleurs.

Le jeton est ensuite renouvelé tout seul et gardé chiffré dans `etat/jeton.json`, illisible sans le secret `INSTAGRAM_TOKEN`.

## Créditer les gens

Les crédits sont lus dans la légende Instagram, une ligne par rôle :

    Cosplay : @compte
    Perruque : @compte
    📍 Parc de Bercy

Un post sans aucun @compte n'est pas affiché. Si personne n'est reconnaissable, ajoutez son code dans `sansCredit`.

## Accord des personnes

- Photos : la demande de séance ne demande l'accord que pour Instagram. **Avant de relier Instagram au site**, il faut redemander aussi l'accord pour le site, et ajouter `#horssite` aux posts des personnes qui n'ont accepté qu'Instagram.
- Vidéos et miniatures : la demande contient l'accord pour l'affichage sur le site. Sans « J'accepte », ne pas les afficher.

Gardez le message de chaque personne.

Une photo supprimée d'Instagram disparaît du site à la mise à jour suivante. Pour garder un post hors du site, ajoutez `#horssite` dans sa légende.

## Réglages (`reglages.json`)

- `titres` : titre affiché pour une vidéo, en français et en anglais.
- `photos` : photos ajoutées à la main, par exemple un post publié par quelqu'un d'autre.
- `masquer` : code d'une vidéo ou d'un post à retirer du site. À utiliser dès que quelqu'un demande le retrait de sa photo.

## Retirer une photo pour de bon

`masquer` la retire du site, mais une copie reste dans l'historique public du dépôt. Pour l'effacer aussi de là, il faut nettoyer l'historique Git ou recréer le dépôt.
