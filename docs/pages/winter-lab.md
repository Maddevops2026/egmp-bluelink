---
title: Laboratoire d’hiver / Winter lab
layout: home
---

# Laboratoire d’hiver personnel

Dans l’app complète, ouvrez **Laboratoire d’hiver personnel**. Ce prototype compare deux **durées de préchauffage de l’habitacle**, avec une température visée commune, sur la même auto et le même parcours. Il ne commande pas le préconditionnement de la batterie.

## Première expérience

1. Créez une expérience : surnom de l’auto, surnom du parcours et capacité **utile** de la batterie en kWh. Évitez les adresses et les identifiants. Entrez la distance en km et la température visée de l’habitacle.
2. Choisissez deux durées différentes : par exemple A = 5 minutes et B = 15 minutes. Cet exemple n’est pas une recommandation de chauffage. Gardez les autres réglages et conditions aussi semblables que possible, en préservant visibilité et confort.
3. Juste **avant de préchauffer**, choisissez **Commencer une observation**, la routine et le branchement. Notez le pourcentage de batterie, l’odomètre en km et la température extérieure. Si l’auto est branchée, notez aussi le compteur de la borne ou remettez son compteur de session à zéro.
4. Après l’enregistrement, effectuez vous-même le préchauffage et le parcours. Aucune commande ni minuterie de chauffage n’est programmée par le laboratoire.
5. Juste après la conduite, rouvrez le laboratoire et choisissez **Terminer l’observation en cours**. Entrez le pourcentage final, l’odomètre final, le temps de conduite sans préchauffage et le confort ressenti **au départ** de 1 à 5.
6. Pour un essai branché, entrez tous les kWh fournis entre le relevé initial et le débranchement, recharge et préchauffage compris. Un total de session commencée avant le relevé ne convient pas. Si la mesure manque, annulez puis abandonnez l’observation.
7. Alternez A et B lors de journées comparables. Ouvrez **Comparer les routines**; il faut au moins trois paires, soit six observations admissibles, pour afficher un signal exploratoire.

Les virgules décimales sont acceptées. Toutes les mesures du laboratoire sont métriques, même si l’app ou l’auto utilise des milles. Une seule expérience est conservée par nom de script. Supprimez-la avant de changer d’auto, de parcours, de capacité ou de routines.

## Calcul et comparaison

L’énergie estimée du cycle complet est :

`(batterie initiale − batterie finale) × capacité utile / 100 + kWh fournis par la borne`

Cela inclut l’énergie du préchauffage et de la conduite, ainsi que les pertes de recharge comprises dans la mesure de la borne. Une hausse du pourcentage pendant le préchauffage branché est donc prise en compte. La capacité et le pourcentage restent des estimations; ce calcul n’est pas une mesure directe de consommation. Aucune recharge pendant le déplacement n’est admise dans le protocole.

Les observations sont appariées selon ces règles :

| Critère | Règle du prototype |
| --- | --- |
| Historique | 180 derniers jours |
| Écart entre A et B | 14 jours maximum |
| Température extérieure au départ | Écart d’au plus 3 °C; valeurs de −40 à +15 °C |
| Branchement | Même état pour A et B |
| Durée de conduite | Rapport maximum/minimum d’au plus 1,2 |
| Distance de chaque observation | À 10 % près du parcours prévu, normalisation selon les km réels |
| Durée totale | Conduite et préchauffage dans le temps écoulé, 12 heures maximum |
| Utilisation des observations | Une seule paire par observation |

L’appariement parcourt les A du plus ancien au plus récent et choisit le B admissible dont la température est la plus proche, puis le plus ancien en cas d’égalité. Cette méthode peut laisser des combinaisons valides non appariées. Le bilan compte les observations non appariées, y compris celles expirées.

Le bilan affiche la moyenne **B moins A** en kWh/100 km et le confort moyen de chaque routine. Un nombre positif favorise A pour l’énergie seulement.

Pour éviter de surinterpréter les petits écarts, le prototype suppose une erreur de **±1 point de batterie par relevé**, donc ±2 points par observation. Il ajoute ces marges aux écarts de chaque paire et affiche leur enveloppe minimale/maximale. **Cette hypothèse est illustrative; l’enveloppe n’est pas un intervalle de confiance.** Un signal directionnel exige au moins trois paires et une enveloppe entièrement du même côté de zéro. Sinon, le résultat est insuffisant ou non concluant.

Les erreurs de capacité, de compteur et d’odomètre ne sont pas quantifiées. Vent, précipitations, circulation, température de la batterie, charge et changements de conditions peuvent fausser les résultats. Le confort est subjectif. Le bilan ne prouve pas qu’une routine cause une économie et ne recommande pas de compromettre le confort ou la visibilité.

## Historique et confidentialité

L’expérience, le départ en cours et jusqu’à 60 observations sont conservés dans une entrée du trousseau iOS propre au nom du script. Le laboratoire ne lit pas Bluelink, le GPS, le calendrier ou les identifiants et ne transmet rien. Les surnoms et relevés peuvent néanmoins être personnels. La suppression dans le laboratoire et l’outil de réinitialisation enlèvent cette entrée; cela ne prétend pas effacer des sauvegardes iOS antérieures.

L’historique permet d’examiner et de supprimer une observation erronée après confirmation. On peut aussi abandonner un départ en cours ou supprimer toute l’expérience. Les annulations conservent les données existantes. Un historique illisible ou invalide est signalé sans remplacement automatique; une suppression explicite permet de recommencer.

L’ouverture de l’app complète peut toujours exécuter ses autres automatisations déjà configurées. Le laboratoire lui-même n’ajoute aucune commande, actualisation du véhicule ni tâche d’arrière-plan.

## Vérification locale et essai sur appareil

Les tests automatisés sont dans `tests/winterLab.test.ts` et `tests/winterLabView.test.ts` : bilan d’énergie incluant la borne, marge supposée, appariement, données invalides, persistance du départ, annulations et suppressions. Ils utilisent des données synthétiques, sans auto ni iPhone.

Avant de tirer une conclusion réelle, vérifiez sur iPhone la création, la reprise après fermeture de Scriptable, la saisie en français, l’affichage du bilan et la suppression. Collectez ensuite des observations comparables avec un compteur de borne adéquat si branché. Aucun résultat d’essai matériel n’est fourni avec ce prototype.

# Personal winter lab

Open **Personal winter lab** in the full app. Create one vehicle/route profile with usable battery capacity, route distance, a common cabin target and two different preheating durations. Record starting SOC, metric odometer and outdoor temperature **before** preheating, then perform the routine yourself. Immediately after driving, record final readings, driving minutes excluding preheating and departure comfort from 1 to 5. Plugged trials require all measured charger input between the start reading and unplugging; cancel and discard a trial if this measurement is unknown.

Alternate A and B. The report requires at least three matched pairs, pairs comparable temperatures/plug conditions/driving times and includes grid input in whole-cycle energy. Its assumed SOC allowance is illustrative, not calibrated accuracy or a confidence interval. Results are exploratory observations, not causal proof or guaranteed savings. The lab stores manual data in a script-specific Keychain entry, sends no data or commands, and supports individual or full deletion. Other app automations remain independent. Automated checks use synthetic data; iPhone and vehicle validation remain necessary.
