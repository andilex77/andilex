# Carte iPad — Angie's Cupcakes

Menu affiché sur l'iPad du comptoir de la boutique (Lagny-sur-Marne). Site statique sur GitHub Pages :
https://andilex77.github.io/andilex/ — dépôt github.com/andilex77/andilex, branche `main`.

La personne qui écrit est souvent **Angie (la gérante), pas une développeuse** : réponds en français simple,
sans jargon, fais le travail sans poser de questions techniques, et confirme à la fin ce qui a changé sur la carte.

## « Mets ces photos sur le menu, dans <catégorie> »
Les photos ajoutées à la main vont dans les **occasions** (Mariage, Anniversaire enfant, Entreprise,
Saint-Valentin, Fête des mères, Halloween, Noël, Cactus et succulentes…).
1. Chaque occasion = un dossier `occasions/<Nom exact>/` (le nom du dossier est le titre affiché).
   Retrouve le dossier même si le nom est approximatif (« noel » → `Noël`, « st valentin » → `Saint-Valentin`).
   Occasion qui n'existe pas encore → crée le dossier avec un nom propre (ex. `Baptême`).
2. Copie les fichiers photo dans ce dossier, nommés à la suite des existants (`05.jpg`, `06.jpg`…).
   « En photo principale » → nomme-la `00.jpg` (la 1re par ordre de nom est celle de la carte).
   Si tu vois une photo dans la conversation mais n'as **pas de fichier** à copier, demande d'envoyer la photo
   comme pièce jointe / fichier plutôt que d'en recréer une.
3. Commit + push sur `main`. Pas besoin de réduire les photos ni de toucher `menu.json` : l'Action GitHub
   « Mise à jour de la carte » les redresse, les réduit (`prepare-photos.mjs`) et reconstruit le menu
   (`sync-menu.mjs`). En ligne 1 à 2 min après ; l'iPad se met à jour tout seul (rouvrir la carte pour forcer).
4. Si le push sur `main` est refusé (session dans le cloud), pousse sur une branche, ouvre une pull request
   et fusionne-la si tu en as le droit ; sinon explique simplement à Angie qu'il faut demander à son fils
   de valider la proposition sur GitHub.

**Photos pour un produit** (ex. « bouquet XXL », « bento cake ») : dossier `produits/<handle Shopify>/`
(handle = clé de `categoryOf` dans `menu-config.json`, ex. `bouquets-xxl-sur-mesure`). Ces photos passent
**avant** celles de Shopify, la 1re devient la photo de la carte. Même procédure (copie, commit, push), Shopify n'est pas modifié.

Renommer un produit sur la carte (sans toucher Shopify) : `titles` dans `menu-config.json` (ex. bouquet XXL → « Bouquets mariage / XXL »).

Supprimer une photo : supprime le fichier, commit + push. Texte sous une occasion : `occasionText` dans
`menu-config.json` (`{"Mariage": "…"}`). Ordre des occasions : `occasionsOrder`.

## Le reste de la carte
- Produits, prix, photos produits : viennent de la boutique Shopify **angiescupcakes77.com**, synchro chaque nuit.
  Pour les changer, c'est sur Shopify, pas ici. Un nouveau produit Shopify doit recevoir une catégorie dans
  `menu-config.json` → `categoryOf`, sinon il n'apparaît pas.
- Ordre des catégories voulu : Bouquets, Number cakes, Boîtes, Gâteaux & créations, Gourmandises, Occasions,
  Options, **En vitrine en dernier**. Pas de QR codes (retirés à la demande).
- Page `photos.html` : alternative sans Claude pour ajouter des photos via le site GitHub.
- Design « vitrine » (validé le 2026-12-04) : fond = le rose des photos studio Shopify (fichiers `-rose`, voir `isStage`),
  bandeau « Nos incontournables » = `FEATURED` dans `index.html`, petites phrases des catégories = `TAGS`, phrases de l'écran
  de veille = `MESSAGES` / `TICKER`. Fiche : simulateur de taille (bouquet / boîte / chiffre dessinés en SVG, d'après les
  libellés de taille) et récap « Mon choix » à montrer au comptoir.
- Icônes : `icons/*.png` (style emoji 3D, générées sur Arena en planches 3×3 sur fond blanc, découpées avec
  `tools/slice_icons.py`). Une catégorie = `icons/<id>.png` ; si une icône manque, l'emoji d'origine s'affiche à la place.
- Après toute modification de `index.html` : **changer le numéro `carte-shell-vN` dans `sw.js`**, sinon les iPad gardent
  l'ancienne version en cache ; avec le nouveau numéro ils la récupèrent et se rechargent seuls (au calme, fiche fermée).
- Test local : `node sync-menu.mjs --offline` puis servir le dossier (ex. `npx http-server -p 5470`).

## Écran de vitrine (LG StanbyME 2, webOS)
- `tv.html` : diaporama pour la TV posée derrière la vitrine (produits de `menu.json`, statut ouvert/fermé en direct,
  horaires de la semaine, gros QR vers angiescupcakes77.com, diapo « Bonne nuit » quand c'est fermé le soir).
  En ligne : https://andilex77.github.io/andilex/tv.html — se recharge seul quand tv.html change, et chaque nuit vers 5 h.
- Horaires : `horaires.json`, écrit par `sync-menu.mjs` depuis la page d'accueil Shopify (`var horaires` / `horairesExc`
  du snippet ouvertures-exceptionnelles) → on change les horaires sur Shopify, pas ici (synchro 4h30 et midi).
- `tv-awake.mp4` : vidéo muette de 16 px en boucle, empêche l'économiseur d'écran de la TV.
- `tv-app/` : l'app webOS (.ipk) qui ouvre simplement tv.html en ligne ; `installer.bat` l'installe (mode développeur LG).
- **Fermer un jour sur l'écran de vitrine (tv.html)** : `horaires_exceptions` dans `menu-config.json` (`"2026-12-29": []` = fermé), puis
  `node sync-menu.mjs --offline`, commit, push. Ne pas modifier `horaires.json` à la main : il est réécrit depuis le site deux fois par jour.
- **Écran de vitrine (`tv.html`)** : `STARS` = produits qui reviennent toutes les 30 s ; `SEASONS` = fêtes affichées seulement avant leur date ;
  `UNIT_PRICES` = prix à la pièce en boutique, par date (Shopify ne connaît que la plaque de 6). Tester une date sans rien publier :
  `tv.html?date=2027-02-04T16:00`.
