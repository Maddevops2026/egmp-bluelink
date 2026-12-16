# Checklist de tests iPhone (commits 953416d et antérieurs, branche feature/siri-departure-time)

Document interne (`.specs/`, non publié). À cocher sur l'iPhone, après chaque build.

## Préparation

- [ ] Compiler : `build/egmp-bluelink.js` est à jour (`build.sh` passé).
- [ ] Copier ce fichier dans Scriptable sur l'iPhone, sous le nom `egmp-bluelink`.
- [ ] Vérifier que le raccourci Siri envoie bien le texte au script (paramètre de raccourci).
- [ ] **Attention :** les tests de climatisation et de verrouillage envoient de vraies commandes à la voiture. Les lancer voiture branchée, à l'arrêt, à proximité.

## 1. Verrouillage : les questions ne verrouillent pas

- [ ] « Est-ce que tu peux verrouiller l'auto ? » → la voiture se verrouille (pas seulement un statut).
- [ ] « Est-ce que tu peux barrer l'auto ? » → la voiture se verrouille.
- [ ] « L'auto est-elle barrée ? » → réponse d'état, **aucune commande envoyée**.
- [ ] « Est-ce que l'auto est verrouillée ? » → réponse d'état.
- [ ] « Is the car unlocked? » → réponse d'état.

## 2. Mots courts : pas de faux déclenchement

- [ ] « Je me retire de la conversation » → ne lance pas le contrôle des pneus (réponse du copilote ou message de non-compréhension).

## 3. Départ : heure et durée

- [ ] « Je pars à 7 h 30 » → le message annonce 7 h 30.
- [ ] « Je pars à 7 » (sans h) → le message annonce 7 h.
- [ ] « Je pars dans 10 minutes » → climatisation lancée, ou départ noté pour environ 10 minutes.
- [ ] « Je pars avec 2 personnes » → **aucune commande**, message : « Dites-moi quand vous partez, par exemple « je pars dans 10 minutes ». »
- [ ] « Je pars dans 2 semaines » → **aucune commande**, message : « Je peux planifier un départ jusqu'à 12 heures à l'avance. »

## 4. Profils nommés

- [ ] « Démarre la clim matinée » → lance le profil **Matin** (si ce profil existe).
- [ ] « Arrête la clim Matin » → **arrête** la climatisation, ne la démarre pas.
- [ ] « Démarre la clim mat » → ne lance **pas** le profil Matin.

## 5. Climatisation : mots-clés

- [ ] « Démarre le chauffage » → chauffage lancé.
- [ ] « Ferme le chauffage » → chauffage arrêté.
- [ ] « Coupe la clim » → climatisation arrêtée.
- [ ] « Lance la clim » → climatisation lancée.

## 6. Widget

- [ ] Ajouter le widget, vérifier qu'il affiche les données normalement.
- [ ] Un timeout est difficile à reproduire : si le réseau échoue vite, le widget affiche une erreur au lieu du cache. Noter ce comportement. Le délai de 5 minutes après un timeout n'est vérifié que par les tests unitaires.

## 7. Journaux

- [ ] Après les tests, ouvrir le journal Siri (`egmp-bluelink-siri.log`, depuis la boîte d'erreur de l'app) et vérifier chaque phrase testée.

## En cas d'échec

Noter la phrase exacte, la réponse obtenue et l'heure, puis joindre le journal.

## Limites

Les textes ci-dessus sont vérifiés par Vitest sous Node, pas dans Scriptable. Seuls les tests sur iPhone confirment le comportement réel avec la voiture.
