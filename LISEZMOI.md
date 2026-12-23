# Site de TheFrenchOtaku

Le site est dans `site/`. Toutes les heures, GitHub lance `scripts/maj.mjs`, qui récupère les miniatures des dernières vidéos YouTube, sans les Shorts.

## Modifier les textes

Ouvrez `https://frenchotaku.github.io/modifier/`, cliquez sur un texte, changez-le, puis « Publier ». Il faut une clé GitHub limitée à ce dépôt, avec la permission « Contents » seulement. La page explique comment la créer. Ne mettez jamais cette clé dans un fichier du dépôt.

Dans `site/index.html`, chaque texte modifiable porte un numéro `data-t`, le même en français et en anglais. Les mentions légales, les liens de contact et les titres de vidéos (`reglages.json`) se changent dans les fichiers.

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

## Vidéos montées pour d’autres créateurs

Elles sont écrites dans `site/index.html` (section `clients`), avec leurs images dans `site/media/clients/`. Elles ne se mettent pas à jour toutes seules.
