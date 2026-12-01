# Atelier Boîtes & Tiroirs 3.0 — Alpha 2

Cette version conserve l'interface de l'Alpha 1 et remplace la boîte 3D de démonstration par le moteur géométrique de la version 2, extrait dans un module JavaScript indépendant.

## Démarrage sous Windows

Prérequis : Node.js 20.19+ ou 22.12+.

```cmd
npm install
npm run dev
```

Ouvrir l'adresse locale affichée par Vite, généralement `http://localhost:5173/`.

## Nouveautés Alpha 2

- Génération paramétrique des panneaux pour les trois modes : séparateurs, bloc tiroirs et plateaux coulissants.
- Génération des volumes 3D à partir des mêmes paramètres que les panneaux de découpe.
- Affichage Three.js des pièces réellement calculées, avec rotation à la souris et zoom à la molette.
- Paramètres de construction : dimensions intérieures, épaisseur, kerf, nombre de compartiments, tiroirs et niveaux coulissants.
- Nomenclature des pièces avec quantités et dimensions.
- Migration des anciens projets vers le schéma de données version 2.
- Moteur historique conservé dans `public/legacy/atelier-v2.html` et géométrie extraite dans `src/geometry/box-geometry.js`.

## Ce qui n'est pas encore terminé

- Le nesting 2D et l'aperçu des contours ne sont pas encore raccordés à l'écran Découpe.
- Les exports SVG/DXF doivent être raccordés au nouveau modèle paramétrique.
- Les opérations booléennes Manifold sont préparées mais pas encore exécutées.
- Les volumes 3D affichent des composants géométriques simples. Les détails de fabrication et les découpes complexes restent représentés par les panneaux 2D du moteur historique.
- Pas de pilotage direct de la machine laser à ce stade.

Cette Alpha 2 est une étape de développement. Avant toute fabrication, vérifier les dimensions et les tracés dans le logiciel laser et effectuer un essai matière.


## Alpha 3 : navigation de la vue 3D

- Navigation OrbitControls : clic gauche pour orbiter, molette pour zoomer, clic milieu/droit pour déplacer la vue.
- Vues rapides ISO, dessus, face et droite.
- Bouton Ajuster pour recadrer le modèle.
- Grille recalculée selon l'encombrement de la construction et placée sous l'objet recentré.
- Les trois modes de construction sont accessibles par des boutons directs et par la liste déroulante. Les valeurs de chaque mode sont conservées lorsque l'on passe de l'un à l'autre.

Le modèle reste un aperçu volumique par panneaux rectangulaires : ce n'est pas encore un moteur de rendu des profils de découpe ou des booléens 3D.
