/** Strings of the tomorrow plan (see lib/tomorrowPlan.ts) */
export const tomorrowEn = {
  'config.tomorrowSettings': 'Tomorrow plan',
  'config.tomorrow.title': 'Tomorrow plan',
  'config.tomorrow.subtitle':
    'Every evening, reads the calendar of the next day with trips (calendars of the departure settings), estimates the energy the day needs and recommends a charge target. Never changes the car by itself.',
  'config.tomorrow.enabled': 'Evening notification',
  'config.tomorrow.mode': 'Mode',
  'config.tomorrow.mode.notify': 'Inform only',
  'config.tomorrow.mode.suggest': 'Suggest the target',
  'config.tomorrow.reserve': 'Safety reserve',
  'config.tomorrow.summaryHour': 'Summary from',
  'tomorrow.title': 'Tomorrow plan',
  'tomorrow.summary': '{day}: {count} trip(s), {distance} {unit}, {temperature}. Charge target: {target} %.',
  'tomorrow.summaryNoTarget': '{day}: {count} trip(s), {distance} {unit}, {temperature}.',
  'tomorrow.finish': 'At {power} kW, charging to {target} % ends around {time}.',
  'tomorrow.guardian.ready': 'Energy Guardian: ready for departure. Confidence: {confidence}.',
  'tomorrow.guardian.plugIn':
    'Energy Guardian: plug in to add about {energy} kWh ({minutes} min) before departure. Confidence: {confidence}.',
  'tomorrow.guardian.charge':
    'Energy Guardian: about {energy} kWh ({minutes} min) is needed to reach {target} %. Confidence: {confidence}.',
  'tomorrow.guardian.fastCharge':
    'Energy Guardian: one battery is not enough; add a fast-charging stop. Confidence: {confidence}.',
  'tomorrow.guardian.refreshData':
    'Energy Guardian: refresh the vehicle status before making a decision. Confidence: {confidence}.',
  'tomorrow.guardian.confidence.high': 'high',
  'tomorrow.guardian.confidence.medium': 'medium',
  'tomorrow.guardian.confidence.low': 'low',
  'tomorrow.noTrips': 'No trip with a location in your calendar for the next day.',
  'tomorrow.unrecognized': 'Location not found (not counted): {places}.',
  'tomorrow.fallback': 'No road route for part of the day: that distance is estimated as the crow flies (× 1.3).',
  'tomorrow.unknown':
    'Charge needed unknown: the car data is too old or not usable. Refresh the car status and try again.',
  'tomorrow.noOrigin': 'Home position unknown: set it in the best time to charge settings.',
  'tomorrow.needsFastCharge': 'The day needs more than a full charge: plan a fast charging stop (Siri: "trip to …").',
  'tomorrow.alreadyOk': 'Your usual limit ({limit} %) is enough.',
  'tomorrow.raise': 'Your usual limit ({limit} %) is too low: raise it to {target} % for tomorrow.',
  'tomorrow.apply': 'Apply the {target} % target',
  'tomorrow.applied':
    'Charge limit set to {target} %. A reminder will ask you to put it back to {limit} % after the departure.',
  'tomorrow.applyFailed': 'The charge limit could not be changed. Nothing was changed on the car.',
  'tomorrow.restoreReminder': 'Put the charge limit back to {limit} % (raised for the tomorrow plan).',
  'tomorrow.disclaimer': 'Estimate from your calendar, the weather and your past consumption. Not a guarantee.',
  'menu.item.tomorrowPlan': 'Tomorrow plan',
  'help.tomorrowPlan':
    'Reads the calendar of the next day with trips, adds up the distances (home, each event, home) and recommends a charge target with a safety reserve. Locations are sent to Open-Meteo / OpenStreetMap to find them. An estimate, not a guarantee.',
}

export const tomorrowFr: Record<keyof typeof tomorrowEn, string> = {
  'config.tomorrowSettings': 'Plan du lendemain',
  'config.tomorrow.title': 'Plan du lendemain',
  'config.tomorrow.subtitle':
    'Chaque soir, lit le calendrier de la prochaine journée avec déplacements (calendriers des réglages de départ), estime l’énergie nécessaire et recommande une cible de charge. Ne modifie jamais la voiture seul.',
  'config.tomorrow.enabled': 'Notification du soir',
  'config.tomorrow.mode': 'Mode',
  'config.tomorrow.mode.notify': 'Informer seulement',
  'config.tomorrow.mode.suggest': 'Proposer la cible',
  'config.tomorrow.reserve': 'Réserve de sécurité',
  'config.tomorrow.summaryHour': 'Récapitulatif dès',
  'tomorrow.title': 'Plan du lendemain',
  'tomorrow.summary': '{day} : {count} déplacement(s), {distance} {unit}, {temperature}. Cible de charge : {target} %.',
  'tomorrow.summaryNoTarget': '{day} : {count} déplacement(s), {distance} {unit}, {temperature}.',
  'tomorrow.finish': 'À {power} kW, la charge à {target} % se termine vers {time}.',
  'tomorrow.guardian.ready': 'Gardien énergie : prêt pour le départ. Confiance : {confidence}.',
  'tomorrow.guardian.plugIn':
    'Gardien énergie : branchez l’auto pour ajouter environ {energy} kWh ({minutes} min) avant le départ. Confiance : {confidence}.',
  'tomorrow.guardian.charge':
    'Gardien énergie : environ {energy} kWh ({minutes} min) sont requis pour atteindre {target} %. Confiance : {confidence}.',
  'tomorrow.guardian.fastCharge':
    'Gardien énergie : une batterie ne suffit pas; ajoutez un arrêt à une borne rapide. Confiance : {confidence}.',
  'tomorrow.guardian.refreshData':
    'Gardien énergie : actualisez l’état de l’auto avant de décider. Confiance : {confidence}.',
  'tomorrow.guardian.confidence.high': 'élevée',
  'tomorrow.guardian.confidence.medium': 'moyenne',
  'tomorrow.guardian.confidence.low': 'faible',
  'tomorrow.noTrips': 'Aucun déplacement avec un lieu dans votre calendrier pour la prochaine journée.',
  'tomorrow.unrecognized': 'Lieu non reconnu (non compté) : {places}.',
  'tomorrow.fallback':
    'Pas de route pour une partie de la journée : cette distance est estimée à vol d’oiseau (× 1,3).',
  'tomorrow.unknown':
    'Charge nécessaire inconnue : les données de l’auto sont trop vieilles ou inutilisables. Actualisez l’état et réessayez.',
  'tomorrow.noOrigin':
    'Position de la maison inconnue : enregistrez-la dans les réglages du meilleur moment de recharge.',
  'tomorrow.needsFastCharge':
    'La journée demande plus d’une charge complète : prévoyez un arrêt à une borne rapide (Siri : « trajet vers … »).',
  'tomorrow.alreadyOk': 'Votre limite habituelle ({limit} %) suffit.',
  'tomorrow.raise': 'Votre limite habituelle ({limit} %) est trop basse : montez-la à {target} % pour demain.',
  'tomorrow.apply': 'Appliquer la cible de {target} %',
  'tomorrow.applied':
    'Limite de charge réglée à {target} %. Un rappel vous demandera de la remettre à {limit} % après le départ.',
  'tomorrow.applyFailed': 'La limite de charge n’a pas pu être modifiée. Rien n’a changé dans l’auto.',
  'tomorrow.restoreReminder': 'Remettez la limite de charge à {limit} % (montée pour le plan du lendemain).',
  'tomorrow.disclaimer':
    'Estimation selon votre calendrier, la météo et votre consommation passée. Ce n’est pas une garantie.',
  'menu.item.tomorrowPlan': 'Plan du lendemain',
  'help.tomorrowPlan':
    'Lit le calendrier de la prochaine journée avec déplacements, additionne les distances (maison, chaque rendez-vous, maison) et recommande une cible de charge avec une réserve de sécurité. Les lieux sont envoyés à Open-Meteo / OpenStreetMap pour les trouver. Une estimation, pas une garantie.',
}
