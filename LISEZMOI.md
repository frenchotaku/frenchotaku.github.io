# Site de TheFrenchOtaku

Le site est dans `site/`. Toutes les heures, GitHub lance `scripts/maj.mjs`, qui récupère les miniatures des dernières vidéos YouTube, sans les Shorts.

## Modifier le site

Chaque changement envoyé sur la branche `main` est mis en ligne tout seul, en une minute environ. L'avancement se voit dans l'onglet « Actions ».

## Afficher un post Instagram

Les posts s'ajoutent dans `site/data/instagram.json` :

    { "elements": [
      { "lien": "https://www.instagram.com/p/CODE/", "fr": "Nom du personnage", "en": "Character name", "credits": ["compte"] }
    ] }

Le visiteur voit une carte avec un bouton. Rien n'est chargé depuis Instagram avant son clic, car Meta dépose des cookies. Pour retirer un post, supprimez sa ligne.

## Accord des personnes

- Photos : n'ajoutez un post que si la personne a choisi « J'accepte, sur Instagram et sur ce site ». « Sur Instagram seulement » ne suffit pas.
- Vidéos et miniatures : ne les affichez que si la personne a choisi « J'accepte ».

Gardez le message de chaque personne.

## Réglages (`reglages.json`)

- `titres` : titre affiché pour une vidéo, en français et en anglais.
- `masquer` : code d'une vidéo à retirer du site.

## Retirer une image pour de bon

`masquer` retire la vidéo du site, mais une copie de sa miniature reste dans l'historique public du dépôt. Pour l'effacer aussi de là, il faut nettoyer l'historique Git ou recréer le dépôt.
