export const winterEn = {
  'winter.title': 'Personal winter lab',
  'winter.intro':
    'Compare two preheating durations on the same vehicle and route. Manual metric readings saved in the iPhone Keychain. The lab sends no data or vehicle commands. Record the start BEFORE preheating. Results are exploratory.',
  'winter.create': 'Create an A/B experiment',
  'winter.setupProfile':
    'Name the vehicle and route without identifiers or addresses (1–40 letters, numbers, spaces, underscores or hyphens). Enter usable battery capacity, not gross capacity. Delete the experiment before changing vehicles or routes.',
  'winter.vehicle': 'Vehicle nickname',
  'winter.route': 'Route nickname',
  'winter.capacity': 'Usable capacity (kWh, 10–200)',
  'winter.setupRoutines':
    'Change only preheating duration. Keep route, cabin target, heating settings, tires and load comparable. Metric units only, even if the vehicle uses miles. A and B must differ.',
  'winter.distance': 'Route distance (km, 5–300)',
  'winter.cabin': 'Cabin target (°C, 16–26)',
  'winter.routineA': 'A preheating (whole minutes, 0–30)',
  'winter.routineB': 'B preheating (whole minutes, 0–30)',
  'winter.profile':
    '{vehicle} / {route}\nUsable battery: {capacity} kWh; route: {distance} km; cabin: {cabin} °C.\nA: {a} min; B: {b} min.',
  'winter.protocol':
    'Alternate A and B on comparable days. Start readings immediately before preheating; end readings immediately after driving. If plugged in, measure ALL charger kWh between the start reading and unplugging, including preheating and charging. Reset a session meter at the start or record its initial reading. No charging during the drive. Unknown grid energy makes the energy comparison unusable. Follow the vehicle manual and preserve visibility and comfort.',
  'winter.invalidProfile':
    'Use nicknames of 1–40 letters, numbers, spaces, underscores or hyphens; capacity 10–200 kWh; distance 5–300 km; cabin 16–26 °C; two different whole-minute durations from 0 to 30.',
  'winter.save': 'Save experiment',
  'winter.saved': 'Saved in the Keychain. Reopen the lab for the next step.',
  'winter.start': 'Begin an observation',
  'winter.finish': 'Finish the pending observation',
  'winter.report': 'Compare routines',
  'winter.history': 'View or delete observations',
  'winter.discard': 'Discard the pending observation',
  'winter.deleteAll': 'Delete experiment and history',
  'winter.alternate':
    'Suggested next routine: {routine}. Alternate routines to reduce ordering effects. Begin when ready to record BEFORE preheating; keep other conditions comparable.',
  'winter.plugged': 'Plugged in for preheating — meter available',
  'winter.unplugged': 'Unplugged for the entire observation',
  'winter.plugPrompt':
    'Can you meter all grid input for this observation? If plugged in, note or reset the charger meter now. Only trials with the same plug condition will be paired.',
  'winter.startPrompt':
    'Read the vehicle immediately BEFORE preheating. Odometer must be in km. Enter actual outdoor temperature (−40 to +15 °C).',
  'winter.soc': 'Battery before preheating (%)',
  'winter.odometer': 'Starting odometer (km)',
  'winter.temperature': 'Outdoor temperature (°C)',
  'winter.invalidStart':
    'Enter battery 0–100%, odometer 0–2,000,000 km and temperature −40 to +15 °C. Decimal commas are accepted.',
  'winter.started':
    'Routine {routine} started. Now preheat for {minutes} minutes at {cabin} °C, then drive the planned route. Reopen the lab immediately after driving for final readings. The lab sends no command.',
  'winter.followed': 'I followed the protocol',
  'winter.finishProtocol':
    'Confirm the planned preheating duration, cabin target, route and comparable settings, with no charging during the drive. If conditions changed, discard the observation instead. Take end readings immediately after driving.',
  'winter.endPrompt':
    'Enter final readings, driving time EXCLUDING preheating, and cabin comfort at departure: 1 = very uncomfortable, 5 = very comfortable. Actual distance must be within 10% of the planned route.',
  'winter.endSoc': 'Battery after driving (%)',
  'winter.endOdometer': 'Final odometer (km)',
  'winter.drivingMinutes': 'Driving time (minutes, 1–600)',
  'winter.comfort': 'Departure comfort (integer 1–5)',
  'winter.gridPrompt':
    'Enter charger kWh delivered BETWEEN the start reading and unplugging, including all preheating and charging. Use a meter difference, not lifetime or session energy from before the observation. If unknown, cancel and discard this observation; do not guess or enter zero.',
  'winter.grid': 'Measured grid input (kWh, 0–200)',
  'winter.invalidEnd':
    'Check battery 0–100%, meter 0–200 kWh, comfort integer 1–5, positive energy up to 150 kWh/100 km, distance within 10% of the route. Driving plus preheating must fit elapsed time (12 hours maximum). Start readings are kept; correct or discard the observation.',
  'winter.finished':
    'Routine {routine} saved. Estimated whole-cycle energy (preheating + drive): {energy} kWh, including metered grid input. Open the report to compare.',
  'winter.insufficient':
    'Insufficient data: at least three matched A/B pairs are required. Any values below are descriptive only.',
  'winter.inconclusive': 'Inconclusive: differences do not consistently exceed the assumed battery-reading allowance.',
  'winter.signal':
    'Exploratory energy signal favouring {routine}. An observation, not proof of causation or a recommendation to reduce comfort.',
  'winter.counts': 'Matched A/B pairs: {pairs}. Unpaired observations (including expired ones): {unpaired}.',
  'winter.results':
    'Average B minus A: {delta} kWh/100 km (positive favours A).\nObserved difference envelope with assumed SOC allowance: {lower} to {upper} kWh/100 km. NOT a confidence interval.\nAverage departure comfort: A {comfortA}/5; B {comfortB}/5.',
  'winter.matching':
    'Pairing: last 180 days, within 14 days, temperatures within 3 °C, same plug condition, driving times within 20%. Each observation is used once; greedy matching may leave valid alternatives unmatched.',
  'winter.limits':
    'Energy = estimated battery decrease + measured grid input. Assumes ±1 battery percentage point per reading (±2 per observation): an illustrative allowance, not calibrated accuracy. Capacity, meter and odometer errors are unquantified. Wind, precipitation, traffic, battery temperature and load remain confounders. No causal conclusion or guaranteed savings. Comfort is subjective.',
  'winter.historyPrompt':
    'Choose an observation to inspect or delete a mistake. Recalculate the report after deletion.',
  'winter.trialDetails':
    'Routine {routine}; {temperature} °C; {distance} km.\nBattery: {start}% → {end}%; grid: {grid} kWh; driving: {driving} min; departure comfort: {comfort}/5.',
  'winter.deleteTrial': 'Delete this observation',
  'winter.deleteTrialWarning': 'Permanently delete this observation? Other observations and pending readings are kept.',
  'winter.confirmDelete': 'Confirm deletion',
  'winter.discardWarning': 'Permanently discard pending start readings? Completed observations are kept.',
  'winter.deleteWarning':
    'Permanently delete this experiment, all observations and pending readings? You can then configure another vehicle, route or routines.',
  'winter.deleted': 'Experiment and history deleted from this script’s Keychain entry.',
  'winter.corrupt':
    'Winter history is unreadable or invalid. It has not been overwritten. Cancel to keep it or explicitly delete this winter history to start over. A phone clock change may invalidate timestamps.',
  'winter.storageError':
    'The operation could not be completed. Reopen the lab and check whether the observation was saved before retrying.',
  'winter.full':
    'The experiment contains 60 observations. Delete individual old observations from history before adding another.',
} as const

export const winterFr: Record<keyof typeof winterEn, string> = {
  'winter.title': 'Laboratoire d’hiver personnel',
  'winter.intro':
    'Comparez deux durées de préchauffage sur la même auto et le même parcours. Relevés manuels en unités métriques, conservés dans le trousseau de l’iPhone. Le laboratoire n’envoie aucune donnée ni commande. Notez le départ AVANT de préchauffer. Résultats exploratoires.',
  'winter.create': 'Créer une expérience A/B',
  'winter.setupProfile':
    'Nommez l’auto et le parcours sans identifiant ni adresse (1 à 40 lettres, chiffres, espaces, traits de soulignement ou traits d’union). Entrez la capacité utile, pas la capacité brute. Supprimez l’expérience avant de changer d’auto ou de parcours.',
  'winter.vehicle': 'Surnom de l’auto',
  'winter.route': 'Surnom du parcours',
  'winter.capacity': 'Capacité utile (kWh, 10 à 200)',
  'winter.setupRoutines':
    'Changez seulement la durée du préchauffage. Gardez le parcours, la température visée, les réglages de chauffage, les pneus et la charge comparables. Unités métriques seulement, même si l’auto affiche des milles. A et B doivent être différentes.',
  'winter.distance': 'Distance du parcours (km, 5 à 300)',
  'winter.cabin': 'Température visée (°C, 16 à 26)',
  'winter.routineA': 'Préchauffage A (minutes entières, 0 à 30)',
  'winter.routineB': 'Préchauffage B (minutes entières, 0 à 30)',
  'winter.profile':
    '{vehicle} / {route}\nBatterie utile : {capacity} kWh; parcours : {distance} km; habitacle : {cabin} °C.\nA : {a} min; B : {b} min.',
  'winter.protocol':
    'Alternez A et B lors de journées comparables. Relevés de départ juste avant le préchauffage; relevés finaux juste après la conduite. Si l’auto est branchée, mesurez TOUS les kWh de la borne entre le relevé de départ et le débranchement, préchauffage et recharge compris. Remettez le compteur de session à zéro ou notez sa valeur initiale. Aucune recharge pendant le déplacement. Sans mesure de la borne, la comparaison d’énergie est inutilisable. Suivez le manuel et préservez visibilité et confort.',
  'winter.invalidProfile':
    'Surnoms de 1 à 40 lettres, chiffres, espaces, traits de soulignement ou traits d’union; capacité de 10 à 200 kWh; distance de 5 à 300 km; habitacle de 16 à 26 °C; deux durées différentes de 0 à 30 minutes entières.',
  'winter.save': 'Enregistrer l’expérience',
  'winter.saved': 'Enregistré dans le trousseau. Rouvrez le laboratoire pour la prochaine étape.',
  'winter.start': 'Commencer une observation',
  'winter.finish': 'Terminer l’observation en cours',
  'winter.report': 'Comparer les routines',
  'winter.history': 'Voir ou supprimer des observations',
  'winter.discard': 'Abandonner l’observation en cours',
  'winter.deleteAll': 'Supprimer l’expérience et son historique',
  'winter.alternate':
    'Prochaine routine suggérée : {routine}. Alternez pour limiter l’effet de l’ordre. Commencez quand vous êtes prêt à noter les relevés AVANT de préchauffer; gardez les autres conditions comparables.',
  'winter.plugged': 'Branchée au préchauffage — compteur disponible',
  'winter.unplugged': 'Débranchée pendant toute l’observation',
  'winter.plugPrompt':
    'Pouvez-vous mesurer toute l’énergie de la borne pendant l’observation? Si l’auto est branchée, notez ou remettez le compteur à zéro maintenant. Seuls les essais avec le même branchement seront appariés.',
  'winter.startPrompt':
    'Lisez l’auto juste AVANT le préchauffage. L’odomètre doit être en km. Notez la température extérieure réelle (−40 à +15 °C).',
  'winter.soc': 'Batterie avant préchauffage (%)',
  'winter.odometer': 'Odomètre au départ (km)',
  'winter.temperature': 'Température extérieure (°C)',
  'winter.invalidStart':
    'Batterie de 0 à 100 %, odomètre de 0 à 2 000 000 km et température de −40 à +15 °C. Virgules décimales acceptées.',
  'winter.started':
    'Routine {routine} commencée. Préchauffez maintenant {minutes} minutes à {cabin} °C, puis faites le parcours prévu. Rouvrez le laboratoire juste après la conduite pour les relevés finaux. Le laboratoire n’envoie aucune commande.',
  'winter.followed': 'J’ai respecté le protocole',
  'winter.finishProtocol':
    'Confirmez la durée de préchauffage, la température visée, le parcours et des réglages comparables, sans recharge pendant le déplacement. Si les conditions ont changé, abandonnez plutôt l’observation. Notez les relevés finaux juste après la conduite.',
  'winter.endPrompt':
    'Entrez les relevés finaux, la durée de conduite SANS le préchauffage et le confort de l’habitacle au départ : 1 = très inconfortable, 5 = très confortable. Distance réelle à 10 % près du parcours prévu.',
  'winter.endSoc': 'Batterie après conduite (%)',
  'winter.endOdometer': 'Odomètre à l’arrivée (km)',
  'winter.drivingMinutes': 'Conduite (minutes, 1 à 600)',
  'winter.comfort': 'Confort au départ (entier de 1 à 5)',
  'winter.gridPrompt':
    'Entrez les kWh fournis par la borne ENTRE le relevé de départ et le débranchement, préchauffage et recharge compris. Utilisez une différence de compteur, pas le total d’une session commencée avant l’observation. Si la mesure est inconnue, annulez et abandonnez l’observation; n’inventez pas de valeur et n’entrez pas zéro.',
  'winter.grid': 'Énergie mesurée à la borne (kWh, 0 à 200)',
  'winter.invalidEnd':
    'Vérifiez : batterie de 0 à 100 %, compteur de 0 à 200 kWh, confort entier de 1 à 5, énergie positive d’au plus 150 kWh/100 km, distance à 10 % près du parcours. La conduite et le préchauffage doivent tenir dans le temps écoulé (12 heures maximum). Le départ est conservé; corrigez ou abandonnez l’observation.',
  'winter.finished':
    'Routine {routine} enregistrée. Énergie estimée du cycle complet (préchauffage + conduite) : {energy} kWh, mesure de la borne comprise. Ouvrez le bilan pour comparer.',
  'winter.insufficient':
    'Données insuffisantes : au moins trois paires A/B comparables sont requises. Les valeurs ci-dessous sont seulement descriptives.',
  'winter.inconclusive':
    'Résultat non concluant : les écarts ne dépassent pas systématiquement la marge supposée des relevés de batterie.',
  'winter.signal':
    'Signal exploratoire d’énergie en faveur de {routine}. Une observation, pas une preuve de causalité ni une recommandation de réduire le confort.',
  'winter.counts':
    'Paires A/B comparables : {pairs}. Observations non appariées, incluant celles expirées : {unpaired}.',
  'winter.results':
    'Moyenne B moins A : {delta} kWh/100 km (positif en faveur de A).\nEnveloppe des écarts observés avec marge supposée des relevés : de {lower} à {upper} kWh/100 km. Ce n’est PAS un intervalle de confiance.\nConfort moyen au départ : A {comfortA}/5; B {comfortB}/5.',
  'winter.matching':
    'Appariement : 180 derniers jours, écart d’au plus 14 jours, températures à 3 °C près, même branchement, durées de conduite à 20 % près. Chaque observation sert une seule fois; l’appariement successif peut laisser des solutions valides non appariées.',
  'winter.limits':
    'Énergie = baisse estimée de batterie + énergie mesurée à la borne. Hypothèse de ±1 point de batterie par relevé (±2 par observation) : marge illustrative, pas une précision calibrée. Erreurs de capacité, compteur et odomètre non quantifiées. Vent, précipitations, circulation, température de batterie et charge peuvent fausser la comparaison. Aucune conclusion causale ni économie garantie. Confort subjectif.',
  'winter.historyPrompt':
    'Choisissez une observation pour examiner ses relevés ou supprimer une erreur. Recalculez le bilan après suppression.',
  'winter.trialDetails':
    'Routine {routine}; {temperature} °C; {distance} km.\nBatterie : {start} % → {end} %; borne : {grid} kWh; conduite : {driving} min; confort au départ : {comfort}/5.',
  'winter.deleteTrial': 'Supprimer cette observation',
  'winter.deleteTrialWarning':
    'Supprimer définitivement cette observation? Les autres observations et le départ en cours sont conservés.',
  'winter.confirmDelete': 'Confirmer la suppression',
  'winter.discardWarning': 'Supprimer définitivement le départ en cours? Les observations terminées sont conservées.',
  'winter.deleteWarning':
    'Supprimer définitivement cette expérience, toutes ses observations et le départ en cours? Vous pourrez ensuite changer d’auto, de parcours ou de routines.',
  'winter.deleted': 'Expérience et historique supprimés de l’entrée du trousseau de ce script.',
  'winter.corrupt':
    'Historique d’hiver illisible ou invalide. Il n’a pas été remplacé. Annulez pour le conserver ou supprimez explicitement cet historique pour recommencer. Un changement d’heure du téléphone peut aussi invalider les dates.',
  'winter.storageError':
    'L’opération n’a pas pu être terminée. Rouvrez le laboratoire et vérifiez si l’observation a été enregistrée avant de réessayer.',
  'winter.full':
    'L’expérience contient 60 observations. Supprimez d’anciennes observations dans l’historique avant d’en ajouter.',
}
