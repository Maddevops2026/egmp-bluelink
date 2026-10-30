# Autopilote du lendemain — conception

Date : 2026-10-30 — Statut : **brouillon à approuver** (aucun code écrit)

## Intention

Aujourd'hui, la charge nocturne vise la limite configurée dans la voiture (souvent 80 % ou 100 %), peu importe ce que la journée du lendemain exige. L'utilisateur doit y penser lui-même : « ai-je assez pour demain ? ».

L'autopilote du lendemain lit le calendrier iOS, calcule l'énergie réellement nécessaire pour la journée (aller, entre-deux et retour à la maison, selon la météo), puis agit : il avertit, propose ou ajuste la cible de charge. Le soir, l'utilisateur reçoit une phrase du genre « Demain : 3 déplacements, 142 km, −12 °C. Cible 85 %, prête à 7 h 30 », ou une alerte si la journée n'est pas faisable sans borne rapide.

## Ce qui existe déjà (à réutiliser, pas à refaire)

| Brique | Fichier | Rôle actuel |
|---|---|---|
| Prochain départ du calendrier | `precondition.ts` : `getNextCalendarDeparture` | 1 seul événement, fenêtre de 2 h (18 h pour la charge) |
| Plan de charge nocturne | `smartCharge.ts` : `computeChargePlan` | Heure de début/fin selon départ et pointes HQ, mais **cible = limite de la voiture** |
| Bilan avant départ | `departureAdvice*.ts` | Texte de conseil, **distance saisie à la main** |
| Géocodage + routes | `tripPlanner.ts` : `geocodeDestination`, `getRoutes` (non exportée) | Pour un trajet demandé par l'utilisateur |
| Autonomie personnelle | `innovation.ts` : `estimatePersonalRange` | Fourchette selon température, apprise des trajets passés |
| Météo | `weather.ts` | Prévision horaire (Open-Meteo) |
| Préchauffage | `precondition.ts` : `runPreconditionCheck` | Déclenche la clim au bon moment |

**Ce qui manque** : le lien entre le calendrier et la cible de charge. Les événements ne sont jamais convertis en distance, et la cible n'est jamais calculée selon la journée.

## Objectifs

1. Calculer, pour la prochaine journée avec déplacements, la **charge minimale requise** (avec réserve de sécurité).
2. Prévenir la veille si la journée n'est pas faisable avec une seule charge à la maison.
3. Au choix de l'utilisateur, **ajuster automatiquement la cible de charge** et la passer à `computeChargePlan`.
4. Fonctionner sans serveur, avec les mécanismes déjà en place : automatisation Raccourcis, widget, Siri.

## Non-objectifs

- Réserver ou lancer une charge rapide en route (on renvoie vers le planificateur de trajet existant).
- Remplacer le redémarrage de charge de `smartCharge.ts`.
- Prédire des déplacements sans événement au calendrier (apprentissage des habitudes : idée future).
- Un backend ou des notifications poussées depuis un nuage.

## Anti-objectifs (échec même si « ça marche »)

- Laisser la batterie à 100 % ou à une limite modifiée parce que la limite d'origine n'a pas été restaurée.
- Donner une fausse assurance : toute sortie doit se présenter comme une estimation.
- Modifier la voiture sans que l'utilisateur ait choisi ce mode.
- Journaliser ou envoyer ailleurs les titres et lieux des événements, en dehors des appels de géocodage et de météo déjà divulgués.

## Conception

### Modules (même découpage que `departureAdvice`)

- `src/lib/tomorrowPlanCalculations.ts` : fonctions **pures** (testables dans `tests/`) : énergie, cible, verdict.
- `src/lib/tomorrowPlan.ts` : lecture du calendrier, géocodage, routes, météo, application des actions, notifications.
- `getRoutes` de `tripPlanner.ts` est exportée (ou on ajoute un petit `getRouteDistanceKm`), sans changer son comportement.

### Étape 1 — Définir la « journée »

- Point de départ : les événements non « toute la journée » entre maintenant et la fin de la prochaine journée qui en contient. Le calendrier choisi suit les réglages du préchauffage (`getPreconditionConfig().calendars`).
- On ignore les événements sans lieu (option « seulement avec lieu » déjà présente côté préchauffage). Les lieux non reconnus sont listés dans le message (« lieu non reconnu : … ») au lieu d'être ignorés en silence.
- Parcours : maison (ou position actuelle de la voiture) → événement 1 → … → événement N → maison. Les trajets vont d'un événement au suivant, sans retour intermédiaire à la maison ; deux événements au même endroit donnent un trajet de 0 km.
- Première version : modes `notify` et `suggest` seulement ; `auto` est reporté (décision du 2026-10-30). Les événements sans lieu sont ignorés et listés dans le message.

### Étape 2 — Distances

- Géocodage via `geocodeDestination` (Open-Meteo, puis Nominatim). **Cache local** `lieu → coordonnées` (Keychain, taille bornée, entrées expirées après 90 jours), pour respecter la politique d'usage légère de Nominatim et accélérer les récurrences.
- Distance routière via OSRM (comme le planificateur). En cas d'échec réseau : repli sur la distance à vol d'oiseau × 1,3, signalé dans le message.

### Étape 3 — Énergie et cible

- Consommation : `estimatePersonalRange` (fourchette min/max) à la température prévue à l'heure du départ, **valeur pessimiste (min)** ; sans historique suffisant, repli sur le rapport autonomie/charge actuel de la voiture, avec facteur froid.
- `énergieRequise = distanceTotale / autonomiePessimisteParPourcent`.
- `cibleSoc = ceil(besoin% + réserve%)`, arrondie au multiple de 5 supérieur, bornée entre le minimum utile et 100.
- Verdict :
  - `ok` : cible ≤ limite habituelle de l'utilisateur ;
  - `raise` : cible > limite habituelle mais ≤ 100 (on propose ou applique l'augmentation) ;
  - `needsFastCharge` : > 100 % ; message qui renvoie vers « trajet vers … » pour le plan avec arrêts.
- Si le préchauffage est nécessaire (`getPreconditionLead`), il est déjà géré par `runPreconditionCheck` ; le message du soir le mentionne seulement.

### Étape 4 — Trois niveaux d'autonomie (réglage)

| Mode | Comportement | Défaut |
|---|---|---|
| `notify` | Notification/texte du soir seulement | **oui** |
| `suggest` | Notification qui, au toucher, ouvre l'app avec « Appliquer la cible 85 % » | |
| `auto` | Applique la cible sans intervention, si la voiture est **à la maison et branchée** | |

En mode `auto` :

1. Mémoriser la limite AC d'origine dans le Keychain **avant** de la modifier (même principe que le plan de redémarrage de `smartCharge.ts`, enregistré avant l'arrêt).
2. Envoyer `setChargeLimit` avec la nouvelle cible via les méthodes publiques de `Bluelink` (`processRequest`).
3. Passer la cible à `computeChargePlan` (nouveau paramètre optionnel `targetOverride`) pour que l'heure de début/fin respecte départ et pointes HQ.
4. **Restauration** : à la prochaine exécution après l'heure de départ, ou dès que la voiture est débranchée, remettre la limite d'origine. Une notification de secours (comme `FAILSAFE_ID`) rappelle de la restaurer si rien ne s'exécute.

### Étape 5 — Déclenchement

Scriptable ne peut pas se planifier lui-même (déjà noté dans `smartCharge.ts`). On suit le même schéma :

- Automatisation Raccourcis à une heure du soir (réglable, 21 h par défaut) ou « quand la voiture est branchée à la maison ».
- Rafraîchissement du widget (avec `refreshAfterDate`).
- Siri : « plan de demain » / « tomorrow plan » dans `siri.ts`, avec les motifs de phrases existants.

### Interface et textes

- Réglages dans `config.ts` : activer, mode, réserve (%), heure du récapitulatif, calendriers (réutilise ceux du préchauffage).
- Tous les textes via `t('tomorrow.*')` dans `en.ts` (référence) et `fr.ts` ; valeurs enregistrées en anglais, étiquettes traduites (`mapDisplayValue`).
- Section ajoutée à `docs/pages/features.md` (bilingue, comme les autres).

### Confidentialité

- Titres et lieux d'événements ne sont jamais écrits dans les journaux ; vérifier `readAndRedact` si un nouveau champ est journalisé.
- Documenter que le texte des lieux est envoyé à Open-Meteo/Nominatim (comme le planificateur de trajet).

### Tests (vitest, déjà en place)

`tests/tomorrowPlan.test.ts` sur les fonctions pures : trajet unique, plusieurs événements, retour intermédiaire évité, réserve, arrondi à 5 %, dépassement de 100 %, données invalides (NaN, négatifs), repli sans historique, restauration de limite. Les appels réseau et Scriptable restent hors tests, comme pour `departureAdvice`.

## Mes choix (à confirmer ou corriger)

1. Mode par défaut `notify`, pour ne rien changer à la voiture sans consentement.
2. Réserve par défaut 15 %, arrondi aux 5 %.
3. Estimation pessimiste (côté sûr) plutôt que médiane.
4. Cache de géocodage de 90 jours.
5. Heure du récapitulatif : 21 h.

## Questions ouvertes (seul l'utilisateur peut trancher)

- Le mode `auto` doit-il exister dès la première version, ou seulement `notify` et `suggest` ? Il touche à la voiture et demande la logique de restauration, donc c'est la partie la plus risquée.
- Faut-il aussi gérer les événements **sans lieu** avec une distance moyenne apprise, ou les ignorer ?

## Laissé au réalisateur

Nom exact des clés Keychain et des réglages, structure des types, découpage des commits, formulation précise des messages, détails visuels de l'écran de réglages.

## Suite

Après approbation : plan d'implémentation (`superpowers:writing-plans`), puis exécution par étapes sur une branche locale, sans push.
