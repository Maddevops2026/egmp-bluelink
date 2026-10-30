export const decisionToolsEn = {
  'planB.action': 'Simulate unavailable charger',
  'planB.title': 'Charger backup scenario',
  'planB.select': 'Choose the charger to exclude',
  'planB.excluded':
    'Hypothetically excluded: {site}. First comparison row is the original plan; later rows exclude this site.',
  'planB.unavailable': 'No routes could be calculated. This does not establish whether an alternative exists.',
  'planB.warning':
    'Scenario only: recalculates from the cached car position (or phone position), not from the failed charger. No live charger availability or road detours to chargers are checked. Routes may change and only known Circuit électrique sites are considered. No vehicle command or navigation is started. Confirm access, range, status and route independently.',
  'trace.title': 'Decision black box — local',
  'trace.save': 'Record calculation',
  'trace.saveWarning':
    'Save this departure range and charging calculation locally? It includes timestamp, battery, range, departure time, distance and configuration. No location, VIN, account, calendar title or weather is stored. Maximum 20; the oldest is removed when full.',
  'trace.saved': 'Saved on this device only.',
  'trace.empty':
    'No saved calculations. From Departure energy check, choose Record calculation after reviewing the result.',
  'trace.scope':
    'Only the departure range and charge calculation is recorded; weather, calendar selection and other advice are not replayed. Times are Unix milliseconds. Replay uses saved inputs and the current calculation implementation, not live data.',
  'trace.same': 'Replay matches the recorded calculation.',
  'trace.different': 'Replay differs from the recorded calculation; code or stored data may have changed.',
  'trace.times': 'Calculation: {created}; vehicle status: {observed}; departure: {departure}.',
  'trace.inputs':
    'Battery: {soc}%; range: {range} {unit}; trip: {distance} {unit}; AC target: {target}%; capacity: {capacity} kWh; charger: {power} kW.',
  'trace.statusFresh': 'Recorded status passed the one-hour freshness check.',
  'trace.statusStale': 'Recorded status was stale or invalid; estimates requiring fresh status were unavailable.',
  'trace.rangeSufficient': 'Recorded range assessment: sufficient with the 20% margin.',
  'trace.rangeInsufficient': 'Recorded range assessment: insufficient with the 20% margin.',
  'trace.rangeUnknown': 'Recorded range assessment: unknown (missing or invalid inputs).',
  'trace.chargeAtTarget': 'Recorded charging assessment: already at target.',
  'trace.chargePossible': 'Recorded charging assessment: estimated to finish with 30 minutes to spare.',
  'trace.chargeLate': 'Recorded charging assessment: estimated late for the 30-minute margin.',
  'trace.chargeUnknown': 'Recorded charging assessment: unknown (missing or invalid inputs).',
  'trace.timesResult': 'Estimated finish: {finish}; latest start for 30-minute margin: {latest}.',
  'trace.assumptions':
    'Current model: 80% of displayed range for distance, constant charger power at 90% efficiency, 30-minute departure margin. Estimates, not guarantees.',
  'trace.replayResult': 'Current replay:',
  'trace.shareWarning':
    'This JSON contains sensitive times, battery, range, distance and configuration. Share only with someone you trust; recipients can keep copies.',
  'trace.deleteAll': 'Delete local calculations',
  'trace.deleteWarning': 'Delete all local decision calculations? Shared copies are unaffected.',
  'trace.corrupt':
    'Local calculations cannot be read. They will not be overwritten. You may explicitly delete the unreadable data.',
  'trace.error': 'Local storage operation failed; verify device storage and try again.',
  'shared.title': 'Shared charger schedule',
  'shared.prompt':
    'One charger, all cars present now. Enter charger kW and up to 5 cars: name/capacity-kWh/current-%/target-%/car-limit-kW/departure-hours-from-now. Separate cars with ;. Uses earliest deadline first and assumes manual cable swaps.',
  'shared.power': 'Charger power kW',
  'shared.cars': 'Cars: name/capacity/start/target/kW/hours',
  'shared.invalid':
    'Invalid input. Use 1–5 cars, capacity 1–200 kWh, percentages 0–100 with target ≥ current, charger and car power 0.1–50 kW, and deadlines over 0–168 hours.',
  'shared.slot':
    '{name}: {energy} kWh to battery; start +{start} h, finish +{end} h, departure +{deadline} h — {status}.',
  'shared.onTime': 'target estimated by departure',
  'shared.late': 'target estimated late',
  'shared.warning':
    'Illustrative schedule, not an optimality or safety guarantee. Assumes fixed power, 90% efficiency, immediate manual swaps, no competing loads, tapering, interruptions or battery limits. No reservations, notifications, charger control or data storage. Verify actual vehicle and charger behavior.',
} as const

export const decisionToolsFr: Record<keyof typeof decisionToolsEn, string> = {
  'planB.action': 'Simuler une borne indisponible',
  'planB.title': 'Scénario de rechange pour la borne',
  'planB.select': 'Choisir la borne à exclure',
  'planB.excluded':
    'Exclusion hypothétique : {site}. La première ligne compare le plan original; les suivantes excluent ce site.',
  'planB.unavailable': 'Aucun trajet calculé. Cela ne démontre pas qu’il n’existe aucune solution de rechange.',
  'planB.warning':
    'Simulation seulement : recalcul depuis la position en cache de l’auto (ou du téléphone), pas depuis la borne en panne. La disponibilité en direct et les détours routiers vers les bornes ne sont pas vérifiés. Les parcours peuvent changer; seuls les sites connus du Circuit électrique sont considérés. Aucune commande ni navigation lancée. Vérifiez accès, autonomie, état et parcours indépendamment.',
  'trace.title': 'Boîte noire des décisions — local',
  'trace.save': 'Enregistrer le calcul',
  'trace.saveWarning':
    'Enregistrer localement ce calcul d’autonomie et de recharge au départ? Il comprend heures, batterie, autonomie, distance et configuration. Aucune position, aucun NIV, compte, titre de calendrier ou météo. Maximum 20; le plus ancien est retiré quand le registre est plein.',
  'trace.saved': 'Enregistré sur cet appareil seulement.',
  'trace.empty':
    'Aucun calcul enregistré. Dans le bilan énergie, choisissez Enregistrer le calcul après avoir vérifié le résultat.',
  'trace.scope':
    'Seul le calcul d’autonomie et de recharge au départ est enregistré; météo, choix du calendrier et autres conseils ne sont pas rejoués. Les heures sont en millisecondes Unix. La reprise utilise les données enregistrées et le calcul actuel, pas de données en direct.',
  'trace.same': 'Le calcul rejoué correspond au résultat enregistré.',
  'trace.different': 'Le calcul rejoué diffère du résultat enregistré; le code ou les données ont peut-être changé.',
  'trace.times': 'Calcul : {created}; état de l’auto : {observed}; départ : {departure}.',
  'trace.inputs':
    'Batterie : {soc} %; autonomie : {range} {unit}; trajet : {distance} {unit}; cible CA : {target} %; capacité : {capacity} kWh; borne : {power} kW.',
  'trace.statusFresh': 'L’état enregistré respectait le seuil de fraîcheur d’une heure.',
  'trace.statusStale':
    'L’état enregistré était périmé ou invalide; les estimations exigeant un état récent étaient indisponibles.',
  'trace.rangeSufficient': 'Autonomie enregistrée : suffisante avec la marge de 20 %.',
  'trace.rangeInsufficient': 'Autonomie enregistrée : insuffisante avec la marge de 20 %.',
  'trace.rangeUnknown': 'Évaluation d’autonomie enregistrée : inconnue (données absentes ou invalides).',
  'trace.chargeAtTarget': 'Recharge enregistrée : cible déjà atteinte.',
  'trace.chargePossible': 'Recharge enregistrée : fin estimée avec 30 minutes de marge.',
  'trace.chargeLate': 'Recharge enregistrée : fin estimée trop tard pour la marge de 30 minutes.',
  'trace.chargeUnknown': 'Évaluation de recharge enregistrée : inconnue (données absentes ou invalides).',
  'trace.timesResult': 'Fin estimée : {finish}; départ de recharge au plus tard pour 30 minutes de marge : {latest}.',
  'trace.assumptions':
    'Modèle actuel : 80 % de l’autonomie affichée pour la distance, puissance constante avec rendement de 90 %, marge de 30 minutes avant le départ. Ce sont des estimations, pas des garanties.',
  'trace.replayResult': 'Calcul rejoué actuel :',
  'trace.shareWarning':
    'Ce JSON contient des heures, la batterie, l’autonomie, la distance et la configuration. Partagez seulement avec une personne de confiance; les copies peuvent être conservées.',
  'trace.deleteAll': 'Effacer les calculs locaux',
  'trace.deleteWarning': 'Effacer tous les calculs locaux? Les copies partagées restent inchangées.',
  'trace.corrupt':
    'Les calculs locaux sont illisibles. Ils ne seront pas écrasés. Vous pouvez choisir explicitement de les effacer.',
  'trace.error': 'Échec du stockage local; vérifiez l’espace de l’appareil et réessayez.',
  'shared.title': 'Horaire de borne partagée',
  'shared.prompt':
    'Une borne, toutes les autos présentes maintenant. Entrez les kW de la borne et jusqu’à 5 autos : nom/capacité-kWh/batterie-%/cible-%/limite-auto-kW/départ-heures-à-partir-de-maintenant. Séparez les autos par ;. Ordre : départ le plus proche; changements de câble manuels.',
  'shared.power': 'Puissance de la borne en kW',
  'shared.cars': 'Autos : nom/capacité/départ/cible/kW/heures',
  'shared.invalid':
    'Entrées invalides. Utilisez 1 à 5 autos, capacité de 1 à 200 kWh, pourcentages de 0 à 100 avec cible ≥ batterie, puissance de borne et d’auto de 0,1 à 50 kW et départ de plus de 0 à 168 heures.',
  'shared.slot':
    '{name} : {energy} kWh à la batterie; début +{start} h, fin +{end} h, départ +{deadline} h — {status}.',
  'shared.onTime': 'cible estimée avant le départ',
  'shared.late': 'cible estimée en retard',
  'shared.warning':
    'Horaire illustratif, sans garantie d’optimalité ni de sécurité. Puissance fixe, rendement supposé de 90 %, changements manuels immédiats, aucune autre charge, aucun ralentissement, interruption ou limite de batterie. Aucune réservation, notification, commande ou sauvegarde. Vérifiez le comportement réel de l’auto et de la borne.',
}
