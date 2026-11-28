# La carte Angie's Cupcakes (iPad du comptoir)

Site statique, hébergé gratuitement sur GitHub Pages.

## Ce que ça fait
- La carte complète avec photos, tailles, parfums et prix, reprise de **angiescupcakes77.com**.
- Une catégorie **« En vitrine »** en fin de carte (cookies, cupcakes individuels, cinnamon rolls).
- Touchez un produit pour ouvrir sa fiche : photos à faire défiler, tableau des prix, parfums au choix.
- Une section **« Occasions »** (mariage, anniversaire enfant, entreprise, Saint-Valentin, fête des mères, Halloween, Noël, cactus) : galeries de photos, sur commande. Photos dans `occasions/`, liste dans `menu-config.json` (section `occasions`).
- Sans contact pendant 45 s, la fiche se ferme. Au bout de 90 s, un **écran de veille** fait défiler les photos (« Touchez l'écran pour voir la carte »).
- **Marche sans Wi-Fi** : après la première ouverture, la carte et toutes les photos sont gardées sur l'iPad.
- **Mise à jour automatique** : chaque nuit, GitHub relit la boutique en ligne et met à jour `menu.json`. L'iPad recharge la carte toutes les 30 min. Si vous changez un prix ou ajoutez un produit sur Shopify, il apparaît le lendemain matin, sans rien toucher.

## Installer sur l'iPad
1. Ouvrir l'adresse du site dans **Safari**.
2. Bouton Partager, puis **« Sur l'écran d'accueil »**. L'icône Angie's s'ouvre en plein écran, sans la barre Safari.
3. Pour que les clients ne sortent pas de la carte : **Réglages, Accessibilité, Accès guidé** (activer), puis ouvrir la carte et appuyer 3 fois sur le bouton latéral (ou le bouton principal).
4. **Réglages, Luminosité et affichage, Verrouillage automatique : Jamais** (l'iPad branché sur secteur).

## Modifier la carte
- **Prix, photos, descriptions** : on les change sur Shopify, la carte suit toute seule.
- **Forcer la mise à jour tout de suite** : sur GitHub, onglet *Actions*, « Mise à jour de la carte », *Run workflow*.
- **Nouveau produit Shopify** : il faut lui donner une catégorie dans `menu-config.json` (section `categoryOf`), sinon il n'apparaît pas.
- **Cacher un produit** : ajouter son identifiant (la fin de son adresse sur le site, ex. `bento-cake`) dans `"hidden"` de `menu-config.json`.
- Un produit en rupture totale sur Shopify disparaît de la carte automatiquement.

## En local
```
node sync-menu.mjs
npx http-server -p 5470
```

## Ajouter des photos d'occasion (sans ordinateur)
Ouvrir **photos.html** (`https://andilex77.github.io/andilex/photos.html`) sur l'iPad ou un téléphone connecté à GitHub :
bouton « Ajouter des photos » sous l'occasion, choisir les photos, puis le bouton vert *Commit changes*.
GitHub redresse et réduit les photos (`prepare-photos.mjs`) puis met la carte à jour, en ligne en 1 à 2 minutes.
Chaque dossier de `occasions/` est une occasion : le nom du dossier est le titre, et la 1re photo par ordre de nom est la photo principale.
