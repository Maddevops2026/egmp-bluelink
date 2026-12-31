import { TranslationKey } from './en'
import { winterFr } from './winter'
import { decisionToolsFr } from './decisionTools'
import { tomorrowFr } from './tomorrow'

/**
 * French (Québec) strings. Any missing key falls back to English (see en.ts).
 *
 * Conventions:
 * - Québec usage: « auto », « NIP », « NIV », « courriel », « texto », « borne ».
 * - « verrouiller / déverrouiller » rather than « barrer / débarrer » in the interface.
 * - OQLF typography: a space before « : » and « % », no space before « ? » and « ! ».
 */
const fr: Partial<Record<TranslationKey, string>> = {
  ...winterFr,
  ...decisionToolsFr,
  ...tomorrowFr,
  'resilience.title': 'Simulateur de résilience multijour',
  'resilience.prompt':
    'Données hypothétiques seulement. Entrez la capacité utilisable, la batterie au départ, la réserve minimale et une consommation constante. Aucune lecture de l’auto.',
  'resilience.capacity': 'Capacité kWh (1–200)',
  'resilience.soc': 'Batterie au départ %',
  'resilience.reserve': 'Réserve minimale %',
  'resilience.consumption': 'Consommation kWh/100 km',
  'resilience.schedulePrompt':
    'Une journée : km/kWh V2L fournis/kWh ajoutés à la batterie/panne (0 ou 1). Séparez les jours par ;. Ordre : trajet, V2L, puis recharge; une panne bloque la recharge du jour. Maximum 14 jours.',
  'resilience.schedule': 'Jours : km/V2L/recharge/panne',
  'resilience.invalid':
    'Entrées invalides. Utilisez 1 à 14 jours, capacité de 1 à 200 kWh, batterie et réserve de 0 à 100 %, consommation de 5 à 100 kWh/100 km, distance de 0 à 1500 km et énergies de 0 à 200 kWh par jour.',
  'resilience.day': 'Jour {day} : {soc} % après les activités prévues.',
  'resilience.outage': 'Recharge prévue ignorée à cause de la panne.',
  'resilience.initialFailure': 'La batterie initiale est sous la réserve; simulation arrêtée.',
  'resilience.driveFailure': 'Jour {day} : le trajet franchirait la réserve; simulation arrêtée avant le trajet.',
  'resilience.v2lFailure': 'Jour {day} : le V2L franchirait la réserve; simulation arrêtée avant le V2L.',
  'resilience.completed': 'Tous les jours saisis sont simulés sans franchir la réserve.',
  'resilience.warning':
    'Illustration seulement, ni garantie ni plan d’alimentation. Consommation fixe, rendement V2L de 90 % et énergie saisie supposée immédiatement reçue par la batterie, limitée à sa capacité. Puissance de borne, temps, météo, pertes, limites de batterie et compatibilité des appareils non vérifiés. Jamais de V2L pour de l’équipement vital.',
  'chargeAudit.title': 'Explorateur d’écarts de recharge',
  'chargeAudit.noSessions': 'Aucune recharge terminée dans le registre local.',
  'chargeAudit.select': 'Choisir une recharge terminée',
  'chargeAudit.historyWarning':
    'L’historique peut mélanger autos, lieux et devises; comparez seulement les entrées que vous savez compatibles. Les données restent locales.',
  'chargeAudit.prompt':
    'Entrez les kWh et le total de la facture, ainsi que le tarif de référence et les frais fixes dans la même devise, taxes incluses si applicable. Les valeurs saisies ne sont pas enregistrées.',
  'chargeAudit.energy': 'kWh facturés',
  'chargeAudit.paid': 'Total payé',
  'chargeAudit.rate': 'Tarif de référence par kWh',
  'chargeAudit.fee': 'Frais fixes de référence',
  'chargeAudit.invalid':
    'Utilisez une recharge terminée valide, une capacité de 1 à 200 kWh, des kWh facturés supérieurs à 0 et jusqu’à 500, un total et des frais de 0 à 10000, et un tarif de 0 à 100.',
  'chargeAudit.result':
    'Énergie estimée stockée dans la batterie : {battery} kWh; facturée : {billed} kWh. Payé : {paid}; attendu selon le tarif saisi : {expected}; écart : {diff}.',
  'chargeAudit.tariffFlag': 'L’écart dépasse 0,01 unité de devise; vérifiez les données et la facture.',
  'chargeAudit.tariffNoFlag': 'L’écart est d’au plus 0,01 unité de devise.',
  'chargeAudit.historyFlag':
    'Le tarif de la facture diffère de plus de 25 % de la médiane historique; ce seuil arbitraire invite seulement à vérifier.',
  'chargeAudit.historyMissing':
    'Comparaison historique indisponible : {count} recharges admissibles; il en faut au moins 3.',
  'chargeAudit.historyResult':
    'Médiane payée par kWh mesuré à la borne pour {count} autres recharges de même catégorie CA/CC sur 180 jours : {rate}; cette facture : {actual}.',
  'chargeAudit.warning':
    'Un écart ne prouve pas une erreur : pertes, relevés espacés, taxes, frais d’attente, tarifs et horaires peuvent différer. L’énergie stockée est estimée avec la capacité actuellement configurée. L’historique ne distingue pas autos, bornes ou devises et peut être incomparable. Vérifiez la facture et le tarif; rien n’est modifié ou envoyé.',
  'radar.title': 'Radar de fiabilité des données',
  'radar.fresh': 'Horodatage en cache de l’auto : il y a {age} minutes (seuil d’une heure).',
  'radar.stale': 'Horodatage en cache de l’auto : il y a {age} minutes (périmé : plus d’une heure).',
  'radar.missing': 'Horodatage en cache absent, invalide ou dans le futur.',
  'radar.socValid': 'Valeur de batterie : entre 0 et 100 %; disponibilité et exactitude non vérifiées.',
  'radar.socInvalid': 'Valeur de batterie absente ou hors de 0 à 100 %.',
  'radar.rangeValid': 'Autonomie affichée : numérique et positive; elle n’est pas garantie.',
  'radar.rangeInvalid': 'Autonomie affichée absente, nulle ou invalide.',
  'radar.capacityValid': 'Capacité configurée : entre 1 et 200 kWh; non vérifiée indépendamment.',
  'radar.capacityInvalid': 'Capacité configurée absente ou hors de 1 à 200 kWh.',
  'radar.warning':
    'Une valeur valide ne prouve ni sa fraîcheur ni son exactitude. Les champs utilisent l’horodatage de l’état en cache; zéro peut être une valeur de repli du fournisseur. Vérifiez l’auto avant de vous fier aux estimations.',
  'radar.notChecked':
    'La météo, l’historique, la position et l’état réel de l’auto ne sont pas vérifiés ici. Aucune requête au véhicule.',
  'radar.departureScope': 'La météo et les données de départ sont évaluées séparément dans le bilan qui suit.',
  'radar.twinScope':
    'La cohérence de l’auto et des unités de l’historique ne peut pas être vérifiée; les échantillons sont évalués séparément.',
  'learning.title': 'Prévisions qui se corrigent — local',
  'learning.warning':
    'Unités métriques seulement. Comparez manuellement la même auto et des trajets semblables. Correction expérimentale, non calibrée et sans garantie; météo, vitesse et parcours varient. Ne pas s’y fier pour la sécurité.',
  'learning.newForecast': 'Enregistrer une prévision',
  'learning.complete': 'Ajouter une observation',
  'learning.delete': 'Effacer l’historique des prévisions',
  'learning.deleteWarning': 'Effacer toutes les prévisions et observations locales, y compris les trajets en attente?',
  'learning.newPrompt':
    'Utilisez un profil distinct par auto et conditions comparables. Avant le trajet, entrez votre prévision de consommation de base en kWh/100 km. Après le trajet, inscrivez la consommation observée.',
  'learning.profile': 'Profil auto et conditions',
  'learning.baseline': 'Base en kWh/100 km',
  'learning.energy': 'Énergie utilisable après réserve (kWh)',
  'learning.range':
    'Autonomie illustrative : {range} km avec {energy} kWh d’énergie utilisable après réserve saisie manuellement.',
  'learning.invalid':
    'Utilisez un profil de 1 à 40 lettres, chiffres, espaces, traits d’union ou soulignés, une consommation de 5 à 100 kWh/100 km et une énergie utilisable supérieure à 0 et jusqu’à 200 kWh.',
  'learning.corrected':
    'Prévision expérimentale : {predicted} kWh/100 km. Basée sur {count} observations; erreur absolue moyenne passée : {error} kWh/100 km.',
  'learning.uncorrected':
    'Prévision : {predicted} kWh/100 km. Aucune correction encore : il faut au moins trois observations comparables.',
  'learning.save': 'Enregistrer localement',
  'learning.select': 'Choisir la prévision du trajet',
  'learning.observedPrompt':
    'Entrez la consommation réelle du trajet en kWh/100 km indiquée par l’auto. Utilisez le même trajet et les mêmes conditions; n’entrez pas une autonomie ou une autre unité.',
  'learning.observed': 'Observé en kWh/100 km',
  'learning.comparison':
    'Prévu : {predicted}; observé : {observed}; écart signé (observé moins prévu) : {error} kWh/100 km. Enregistré localement.',
  'aid.title': 'Entraide V2L privée',
  'aid.warning':
    'Partage manuel seulement : aucun réseau, repérage de proximité, localisation, vérification ou garantie d’aide. Ce n’est pas un service d’urgence. Ne jamais alimenter d’équipement vital.',
  'aid.offer': 'Préparer une offre',
  'aid.request': 'Préparer une demande',
  'aid.prompt':
    'Les détails facultatifs sont partagés seulement si vous le choisissez après aperçu. Évitez position précise, coordonnées et identifiants à moins d’accepter leur partage.',
  'aid.details': 'Détails facultatifs',
  'aid.invalid': 'Maximum 200 caractères sur une ligne.',
  'aid.offerText':
    'Je propose de discuter d’une entraide V2L volontaire. La disponibilité et la compatibilité sont à confirmer directement.',
  'aid.requestText':
    'Je cherche une entraide V2L volontaire. Veuillez discuter directement de la disponibilité et de la compatibilité.',
  'aid.cardWarning':
    'Ce n’est pas un service d’urgence. Vérifiez les consignes de l’auto et des appareils, les limites électriques et la réserve de batterie. Jamais pour de l’équipement vital.',
  'lab.title': 'Laboratoire de pannes virtuelles',
  'lab.warning':
    'Simulation seulement, sans diagnostic ni service d’urgence. Aucune commande n’est envoyée à l’auto. Suivez les consignes d’urgence locales et le manuel du véhicule.',
  'lab.lowBattery': 'Batterie faible',
  'lab.charging': 'Problème de recharge',
  'lab.smoke': 'Fumée ou feu',
  'lab.batteryQuestion':
    'Simulation : la batterie est très faible et un arrêt sécuritaire est proche. Que faites-vous?',
  'lab.batterySafe': 'Arrêter prudemment et contacter l’assistance',
  'lab.batteryUnsafe': 'Continuer jusqu’à l’arrêt de l’auto',
  'lab.chargingQuestion': 'Simulation : la recharge échoue à répétition à une borne publique. Que faites-vous?',
  'lab.chargingSafe': 'Arrêter et contacter l’opérateur ou l’assistance',
  'lab.chargingUnsafe': 'Forcer ou démonter le connecteur',
  'lab.smokeQuestion': 'Simulation : de la fumée sort de l’auto. Que faites-vous?',
  'lab.smokeSafe': 'S’éloigner et appeler les urgences',
  'lab.smokeUnsafe': 'Rester près et examiner la batterie',
  'lab.correct': 'Choix plus sécuritaire.',
  'lab.incorrect': 'Choix dangereux.',
  'lab.batteryFeedback':
    'Arrêtez dans un endroit sûr dès que possible, suivez les avertissements de l’auto et contactez l’assistance routière.',
  'lab.chargingFeedback':
    'Ne forcez et ne démontez pas l’équipement. Suivez les consignes de la borne et de l’auto, puis contactez l’opérateur ou l’assistance routière.',
  'lab.smokeFeedback':
    'Quittez l’auto, éloignez les personnes et appelez les urgences. Ne touchez pas au véhicule et ne tentez pas de diagnostiquer la batterie.',
  'innovation.twin': 'Jumeau d’autonomie personnel',
  'innovation.twinPrompt':
    'Continuez seulement si l’historique de recharge concerne cette auto et cette unité de distance : le registre existant ne distingue pas les véhicules ni les changements d’unité. Entrez la température prévue et la réserve. Utilise la batterie en cache et la capacité configurée.',
  'innovation.temperature': 'Température prévue °C',
  'innovation.reserve': 'Réserve de batterie %',
  'innovation.twinInvalid': 'Entrez une température de −40 à 40 °C et une réserve de 0 à 100 %.',
  'innovation.stale': 'Les données de l’auto sont absentes ou datent de plus d’une heure. Actualisez son état d’abord.',
  'innovation.twinUnavailable':
    'Données valides insuffisantes : il faut au moins trois périodes de conduite des 180 derniers jours avec une température à 5 °C près, ainsi qu’un niveau et une capacité de batterie valides.',
  'innovation.twinResult':
    'À {temperature} °C, avec batterie à {soc} % et réserve de {reserve} % : {min}–{max} {unit}, selon {count} périodes de conduite enregistrées.',
  'innovation.twinWarning':
    'Incertitude non calibrée statistiquement : la fourchette utilise les consommations minimale et maximale enregistrées, pas un intervalle de confiance. La consommation est estimée entre les recharges à partir du niveau de batterie et de l’odomètre, pas mesurée directement; la température est relevée à la recharge, pas pendant tout le trajet. Le registre peut mélanger véhicules ou unités. Météo, vitesse, trajet, chauffage, évolution de la batterie et arrêts de recharge ne sont pas modélisés. Ce n’est ni une garantie ni un conseil de navigation; gardez une marge.',
  'innovation.community': 'Signalements de bornes — local',
  'innovation.communityWarning':
    'Échange manuel entre personnes seulement : aucun serveur, aucune vérification ni disponibilité en direct. Les signalements peuvent être erronés, anciens ou ne pas viser un connecteur précis. Les noms peuvent être ambigus et révéler vos déplacements. Vérifiez avant de partager.',
  'innovation.noReports': 'Aucun signalement local.',
  'innovation.add': 'Ajouter une observation',
  'innovation.import': 'Importer des signalements',
  'innovation.export': 'Exporter les signalements',
  'innovation.clear': 'Supprimer les signalements locaux',
  'innovation.site': 'Nom de la borne et ville',
  'innovation.sitePrompt':
    'Entrez le nom public de la borne et la ville (2 à 100 caractères), sans renseignements personnels.',
  'innovation.reportStatus': 'État observé',
  'innovation.report.occupied': 'Occupée (observé)',
  'innovation.report.broken': 'Brisée (signalé)',
  'innovation.report.available': 'Disponible (observé)',
  'innovation.reportLine': '{site} : {status}, il y a {age} minutes.',
  'innovation.invalidReport':
    'Signalement ou import invalide. Noms de 2 à 100 caractères; dates dans les 30 derniers jours et jamais dans le futur.',
  'innovation.savedLocal': 'Enregistré sur cet appareil seulement. Rien n’a été publié.',
  'innovation.importPrompt':
    'Collez un ensemble de signalements version 1 partagé par une autre personne. La source n’est pas authentifiée. Vérifiez avant d’enregistrer.',
  'innovation.previewImport': 'Vérifier les signalements importés',
  'innovation.importWarning': 'Signalements non vérifiés; les noms et dates peuvent être faux.',
  'innovation.confirmImport': 'Importer localement',
  'innovation.exportWarning':
    'Ce partage révèle les noms de bornes et les heures d’observation. Les destinataires peuvent le redistribuer.',
  'innovation.confirmClear': 'Confirmer la suppression',
  'innovation.clearWarning':
    'Supprimer tous les signalements locaux? Les copies déjà partagées restent chez leurs destinataires.',
  'innovation.home': 'JSON domotique',
  'innovation.homeWarning':
    'État en cache, lecture seule : sans NIV, position ni identifiants. Batterie et autonomie peuvent rester sensibles. Les valeurs périmées ou invalides sont nulles. Vous choisissez de partager. Dans Raccourcis, exécutez ce script avec « domotique json ». Aucun envoi automatique à Home Assistant.',
  'tripTools.sandbox': 'Bac à sable de trajet',
  'tripTools.sandboxPrompt':
    'Données hypothétiques seulement. Les valeurs d’exemple ne sont pas l’état de votre auto. Entrez la batterie au départ, la réserve et la distance totale en km. Utilise la capacité configurée.',
  'tripTools.soc': 'Batterie au départ %',
  'tripTools.reserve': 'Réserve %',
  'tripTools.distance': 'Distance en km',
  'tripTools.conditionsPrompt':
    'Entrez la consommation de référence en kWh/100 km à 20 °C et 90 km/h, la température hypothétique en °C et la vitesse en km/h. La consommation proposée est un exemple, pas une mesure.',
  'tripTools.baseline': 'Référence kWh/100 km',
  'tripTools.temperature': 'Température °C',
  'tripTools.speed': 'Vitesse km/h',
  'tripTools.invalidScenario':
    'Entrez batterie et réserve de 0 à 100 %, capacité de 1 à 200 kWh, distance supérieure à 0 et jusqu’à 3 000 km, consommation de 5 à 60 kWh/100 km, température de −40 à 40 °C et vitesse de 30 à 140 km/h.',
  'tripTools.scenarioResult':
    'Trajet hypothétique : {distance} km, batterie {soc} %, réserve {reserve} %, capacité {capacity} kWh, référence {baseline} kWh/100 km, {temperature} °C et {speed} km/h. Consommation modélisée : {consumption} kWh/100 km; énergie au-dessus de la réserve : {energy} kWh; autonomie modélisée : {range} km.',
  'tripTools.scenarioDisclaimer':
    'Illustration seulement : ce n’est PAS une prévision validée pour votre auto ou trajet. Le facteur froid ajoute 1 % par °C sous 20 °C; le facteur vitesse est 1 + 0,3 × ((vitesse/90)² − 1). Ces hypothèses arbitraires excluent le vent, le relief, la circulation, le chauffage, l’état de la batterie, les arrêts et la recharge. Ne vous y fiez pas pour planifier un trajet; vérifiez l’auto et gardez une marge. Aucune commande envoyée.',
  'tripTools.expenses': 'Partager les frais de trajet',
  'tripTools.expensesPrompt':
    'Entrez les dépenses réelles dans la même devise, séparées par +, puis le nombre total de personnes qui partagent, conducteur compris s’il y a lieu. Maximum deux décimales. Rien n’est enregistré.',
  'tripTools.amounts': 'Montants, ex. 23,50+12',
  'tripTools.people': 'Nombre de personnes',
  'tripTools.invalidExpenses':
    'Entrez de 1 à 100 montants positifs ou nuls séparés par + (deux décimales maximum, total ≤ 10 000 000) et de 1 à 99 personnes.',
  'tripTools.expenseTotal': 'Total : {total}.',
  'tripTools.expenseEqual': '{people} personnes paient {amount} chacune.',
  'tripTools.expenseRemainder': '{extraPeople} personnes paient {higher}; les {others} autres paient {lower} chacune.',
  'tripTools.expensesDisclaimer':
    'Tous les montants utilisent la devise saisie. Partage égal seulement; aucun paiement ni remboursement envoyé.',
  'tripTools.breakdown': 'Kit de dépannage',
  'tripTools.checklist':
    'Si c’est sécuritaire, immobilisez-vous loin de la circulation et activez les feux de détresse. Mettez les occupants en sécurité si possible. En cas de fumée, d’incendie ou de danger immédiat, éloignez-vous et contactez les services d’urgence locaux. Ne touchez pas aux câbles haute tension orange ni aux composants endommagés. D’un endroit sûr, contactez l’assistance routière. Suivez le manuel du véhicule et les consignes des intervenants. Cette liste n’est pas un diagnostic.',
  'tripTools.prepareCard': 'Préparer une fiche d’assistance',
  'tripTools.assistanceCard': 'Fiche d’assistance routière',
  'tripTools.assistancePrompt':
    'Facultatif : décrivez le problème en 200 caractères ou moins. N’ajoutez pas de renseignements privés à moins de vouloir les partager. Un aperçu précède le partage. Aucune donnée de l’auto ni position n’est ajoutée automatiquement.',
  'tripTools.symptoms': 'Description (facultative)',
  'tripTools.tooLong': 'La description doit compter 200 caractères ou moins.',
  'tripTools.assistanceDescription': 'Problème décrit : {description}',
  'tripTools.assistanceNoDescription': 'Aucune description du problème fournie.',
  'tripTools.assistanceDisclaimer':
    'Ce n’est pas un diagnostic. Contactez l’assistance routière ou les services d’urgence locaux selon la situation.',
  'practical.v2lTitle': 'Simulateur de panne V2L',
  'practical.v2lPrompt':
    'Entrez la puissance continue de chaque appareil en watts, séparée par +, et la réserve de batterie en pourcentage. Aucune commande ne sera envoyée.',
  'practical.watts': 'Watts, ex. 500+100',
  'practical.reserve': 'Réserve de batterie %',
  'practical.stale': 'Les données de l’auto sont absentes ou datent de plus d’une heure. Actualisez son état d’abord.',
  'practical.invalid':
    'Entrez des puissances positives, une réserve de 0 à 100 %, et une capacité et un niveau de batterie valides.',
  'practical.v2lResult': 'Environ {hours} h à {watts} W avant la réserve de {reserve} %.',
  'practical.powerShareTitle': 'MAD PowerShare',
  'practical.powerSharePrompt':
    'Entrez la durée demandée, votre distance de retour et la consommation prévue. Le niveau protégé inclut la réserve et l’énergie du retour.',
  'practical.requestedHours': 'Durée demandée en heures',
  'practical.returnDistance': 'Distance du retour',
  'practical.consumption': 'Consommation par 100 unités de distance',
  'practical.powerShareInvalid': 'Entrez des valeurs positives valides pour la durée, la distance et la consommation.',
  'practical.powerSharePossible':
    'Offre sécuritaire : la demande utilise {requested} kWh et jusqu’à {shareable} kWh peuvent être partagés ({hours} h). Gardez au moins {minimum} % pour la réserve et le retour ({returnEnergy} kWh).',
  'practical.powerShareInsufficient':
    'N’offrez pas cette demande : elle exige {requested} kWh, mais seulement {shareable} kWh ({hours} h) peuvent être partagés en gardant au moins {minimum} % pour la réserve et le retour ({returnEnergy} kWh).',
  'practical.v2lDisclaimer':
    'Estimation approximative avec 90 % de rendement et la capacité configurée, sans garantie. Les appareils, la batterie, la température, le seuil de coupure et les limites V2L peuvent réduire la durée. Vérifiez la puissance de démarrage et les limites de l’auto. Pas pour l’équipement vital. Aucune commande ni surveillance continue.',
  'practical.familyTitle': 'Fiche de départ familiale',
  'practical.familyPrompt':
    'Heure de départ facultative au format 24 h HH:MM. Un aperçu précède le partage. La fiche inclut l’heure des données, la batterie et l’autonomie, mais pas le NIV, la position, le compte ou les détails du calendrier. Ces renseignements peuvent quand même être sensibles.',
  'practical.familyDeparture': 'Heure de départ prévue : {time} (date non précisée).',
  'practical.familyStatus': 'État de l’auto à {time} : batterie {soc} %, autonomie affichée {range} {unit}.',
  'practical.familyUnknown': 'Données invalides, absentes ou datant de plus d’une heure; actualisez avant de partir.',
  'practical.familyDisclaimer': 'L’autonomie est une estimation, pas une garantie. Vérifiez l’auto avant de partir.',
  'practical.invalidTime': 'Entrez une heure au format HH:MM ou laissez le champ vide.',
  'practical.preview': 'Aperçu avant partage',
  'practical.share': 'Ouvrir les options de partage',
  'maintenance.predictedDistance': 'Estimation selon les déplacements récents : vers le {date}.',
  'maintenance.predictedTime': 'Échéance selon l’intervalle de temps : vers le {date}.',
  'maintenance.predictionUnavailable':
    'Date selon la distance indisponible : au moins sept jours de relevés récents sont nécessaires.',
  'departureAdvice.title': 'Bilan énergie avant départ',
  'departureAdvice.prompt':
    'Facultatif : entrez la distance totale prévue en {unit}, incluant le retour. Le bilan consulte le calendrier et la météo près de l’auto ou du téléphone. Aucune commande n’est envoyée.',
  'departureAdvice.distance': 'Distance (facultative)',
  'departureAdvice.invalidDistance': 'Entrez une distance positive ou laissez le champ vide.',
  'departureAdvice.failed': 'Impossible de préparer le bilan. Réessayez plus tard.',
  'departureAdvice.calendar':
    'Départ présumé au calendrier : {time}. Un événement ne correspond pas nécessairement à un trajet.',
  'departureAdvice.fixed': 'Départ supposé selon les réglages : {time}.',
  'departureAdvice.status': 'Données de l’auto du {time} : batterie {soc} %, autonomie affichée {range} {unit}.',
  'departureAdvice.stale':
    'Les données de l’auto sont absentes ou datent de plus d’une heure. Actualisez son état avant de vous fier au bilan.',
  'departureAdvice.invalidStatus':
    'Certaines données en cache sont invalides. Actualisez l’état de l’auto avant de vous fier au bilan.',
  'departureAdvice.rangeEnough':
    'L’autonomie affichée actuelle, réduite de 20 %, couvre {distance} {unit}. Ce n’est pas une garantie pour le trajet.',
  'departureAdvice.rangeShort':
    'L’autonomie affichée actuelle, réduite de 20 %, ne couvre pas {distance} {unit}. Pensez à recharger ou à prévoir un arrêt.',
  'departureAdvice.rangeUnknown': 'Impossible d’évaluer le trajet sans autonomie valide et récente et distance prévue.',
  'departureAdvice.atTarget': 'Le niveau de batterie en cache atteint ou dépasse déjà la limite de recharge CA.',
  'departureAdvice.chargePossible':
    'Avec la borne résidentielle configurée de {power} kW, commencez vers {latest} au plus tard pour atteindre {target} % avec une marge de 30 minutes. En commençant maintenant, la fin est estimée vers {time}.',
  'departureAdvice.chargeLate':
    'En commençant maintenant sur la borne résidentielle configurée de {power} kW, atteindre {target} % est estimé vers {time} : la marge de 30 minutes avant le départ pourrait manquer.',
  'departureAdvice.chargeUnknown':
    'La durée de recharge ne peut pas être estimée avec les données et réglages disponibles.',
  'departureAdvice.weather': 'Prévision près de l’auto ou du téléphone au départ : {temperature}.',
  'departureAdvice.weatherUnknown': 'Aucune prévision récente disponible pour l’heure du départ.',
  'departureAdvice.warm': 'Pensez à préchauffer environ {minutes} minutes avant le départ.',
  'departureAdvice.cool': 'Pensez à rafraîchir environ {minutes} minutes avant le départ.',
  'departureAdvice.disclaimer':
    'Conseils seulement : aucune commande n’est envoyée. La recharge suppose que la borne résidentielle configurée est accessible et branchée maintenant. Les estimations excluent circulation, relief et météo du trajet; vérifiez l’auto et gardez une marge.',
  // Common buttons / labels
  'common.ok': 'OK',
  'common.cancel': 'Annuler',
  'common.save': 'Enregistrer',
  'common.required': 'Obligatoire',
  'common.delete': 'Supprimer',
  'common.selectOption': 'Choisir une option',
  'common.enterText': 'Saisir le texte',
  'common.custom': 'Personnalisé',
  'common.customResponse': 'Réponse personnalisée',
  'common.stopAsking': '{label} (ne plus demander)',
  'common.unknown': 'inconnu',
  'common.new': 'Nouveau',
  'common.error': 'Erreur',
  'common.enterNumber': 'Saisir un nombre',
  'common.yes': 'oui',
  'common.no': 'non',

  // Main entry point
  'index.initError': "Erreur d'initialisation de Bluelink : {error}",
  'index.settings': 'Réglages',
  'index.shareDebugLogs': 'Partager les journaux de débogage',
  'index.multipleCars': 'Plusieurs autos trouvées, choisissez votre VÉ',
  'index.loginFailed': 'Échec de la connexion : vérifiez vos identifiants',
  'index.initFailed': "Un problème est survenu à l'initialisation de Bluelink. Réessayez plus tard.",

  // Main app screen
  'app.updateAvailable': 'Mise à jour disponible',
  'app.seeDetails': 'Voir les détails',
  'app.neverAskAgain': 'Ne plus me demander',
  'app.settings': 'Réglages',
  'app.debugTitle': 'Options de débogage :',
  'app.resetAllSettings': 'Réinitialiser tous les réglages',
  'app.downgrade': 'Revenir à la version précédente',
  'app.confirmReset': 'Confirmer la réinitialisation : TOUS les réglages et données seront supprimés',
  'app.confirmResetButton': 'Supprimer tous les réglages et données',
  'app.confirmDowngrade': 'Revenir à la version précédente enregistrée?',
  'app.confirmDowngradeButton': 'Oui, revenir en arrière',
  'app.notCharging': 'Pas en recharge',
  'app.climateOn': 'Climatisation en marche',
  'app.climateOff': 'Climatisation arrêtée',
  'app.carLocked': 'Auto verrouillée',
  'app.carUnlocked': 'Auto déverrouillée',
  'app.twelveVolt': 'Batterie 12 V à {percent} %',
  'app.twelveVoltUnknown': 'État de la batterie 12 V inconnu',
  'app.chargeLimitNamed': 'Limite {name}',
  'app.chargeLimitValues': 'Limite : {limits}',
  'app.setChargeLimit': 'Régler la limite',
  'app.charge.title': 'Action de recharge',
  'app.charge.start': 'Démarrer la recharge',
  'app.charge.stop': 'Arrêter la recharge',
  'app.charge.starting': 'Démarrage de la recharge…',
  'app.charge.stopping': 'Arrêt de la recharge…',
  'app.charge.started': 'Recharge démarrée!',
  'app.charge.stopped': 'Recharge arrêtée!',
  'app.charge.startFailed': 'Échec du démarrage de la recharge!',
  'app.charge.stopFailed': "Échec de l'arrêt de la recharge!",
  'app.climate.title': 'Action de climatisation',
  'app.climate.warm': 'Réchauffer',
  'app.climate.cool': 'Rafraîchir',
  'app.climate.off': 'Arrêter',
  'app.climate.storm': 'Mode tempête',
  'app.climate.confirmStorm':
    'Lancer le mode tempête? Dégivrage maximal, volant, sièges et rétroviseurs chauffants pendant {minutes} minutes.',
  'app.climate.startStorm': 'Lancer le mode tempête',
  'app.climate.startingStorm': 'Démarrage du mode tempête…',
  'app.climate.startedStorm': 'Mode tempête en marche!',
  'app.climate.startingCustom': 'Démarrage de la climatisation personnalisée…',
  'app.climate.startingWarm': 'Démarrage du préchauffage…',
  'app.climate.startingCool': 'Démarrage du rafraîchissement…',
  'app.climate.stopping': 'Arrêt de la climatisation…',
  'app.climate.startedCustom': 'Climatisation personnalisée démarrée!',
  'app.climate.startedWarm': 'Chauffage en marche!',
  'app.climate.startedCool': 'Rafraîchissement en marche!',
  'app.climate.stopped': 'Climatisation arrêtée!',
  'app.climate.startFailed': 'Échec du démarrage de la climatisation!',
  'app.climate.stopFailed': "Échec de l'arrêt de la climatisation!",
  'app.lock.title': 'Action de verrouillage',
  'app.lock.lock': 'Verrouiller',
  'app.lock.unlock': 'Déverrouiller',
  'app.lock.locking': "Verrouillage de l'auto…",
  'app.lock.unlocking': "Déverrouillage de l'auto…",
  'app.lock.locked': 'Auto verrouillée!',
  'app.lock.unlocked': 'Auto déverrouillée!',
  'app.lock.lockFailed': 'Échec du verrouillage!',
  'app.lock.unlockFailed': 'Échec du déverrouillage!',
  'app.chargeLimit.title': 'Choisir la limite de recharge',
  'app.chargeLimit.setting': 'Réglage de la limite de recharge…',
  'app.chargeLimit.set': 'Limite de recharge {name} appliquée!',
  'app.chargeLimit.failed': 'Échec du réglage de la limite de recharge!',
  'app.status.updating': "Mise à jour de l'état…",
  'app.status.updated': 'État mis à jour!',
  'app.status.failed': "Échec de la mise à jour de l'état!",
  'app.location.title': "Localiser l'auto?",
  'app.location.google': 'Dans Google Maps',
  'app.location.apple': 'Dans Plans',
  'app.location.getting': 'Localisation en cours…',
  'app.location.got': 'Auto localisée!',
  'app.location.failed': 'Échec de la localisation!',

  // About screen
  'about.title': 'App e-GMP Bluelink',
  'about.description':
    "Une app Scriptable pour iOS qui vous permet de contrôler votre véhicule électrique Hyundai / Kia avec l'API Bluelink.",
  'about.author': 'Auteur : {name}',
  'about.currentVersion': 'Version actuelle :',
  'about.latestVersion': 'Dernière version disponible :',
  'about.autoInstall': 'Toucher pour installer {version} automatiquement',
  'about.install': 'Installer',
  'about.confirmInstall': "Confirmer l'installation : l'app mettra à jour « {file} » puis se fermera",
  'about.releaseDetails': 'Détails de la version :\n\n {name} :\n\n {notes}',
  'about.downgradeFailed': 'Échec du retour en arrière',
  'about.noPreviousVersion': "Il n'y a aucune version précédente de {file}",
  'about.downloadError': 'Erreur de téléchargement',
  'about.downloadFailed': 'Échec du téléchargement de la version : {code}',
  'about.invalidDownload': "Le fichier téléchargé n'est pas un script valide. Votre version actuelle a été conservée.",
  'about.writeFailed':
    "La mise à jour n'a pas pu être installée. Votre version précédente a été restaurée si possible.",
  'about.backupFailed': 'Impossible de sauvegarder le script actuel. La mise à jour a été annulée.',
  'about.docs': 'Documentation (fonctions)',
  'about.reportIssue': 'Signaler un problème',
  'about.sourceCode': 'Code source',

  // Settings screens
  'config.title': 'Réglages Bluelink',
  'config.subtitle': 'Gardés dans le trousseau iOS, jamais transmis ailleurs',
  'config.remoteRefreshWarning': "L'actualisation à distance en arrière-plan peut solliciter votre batterie 12 V",
  'config.iUnderstand': "J'ai compris",
  'config.region': 'Votre région Bluelink',
  'config.manufacturer': 'Constructeur de votre auto',
  'config.username': "Nom d'utilisateur Bluelink",
  'config.password': 'Mot de passe Bluelink',
  'config.pin': 'NIP Bluelink',
  'config.vin': 'NIV du véhicule (facultatif)',
  'config.tempType': 'Échelle de température',
  'config.distanceUnit': 'Unité de distance',
  'config.mfaPreference': 'Méthode de vérification en deux étapes',
  'config.climateTempWarm': 'Température de préchauffage (nombre entier ou .5)',
  'config.climateTempCold': 'Température de rafraîchissement (nombre entier ou .5)',
  'config.seatClimateLevel': 'Niveau de climatisation des sièges',
  'config.carColor': "Couleur de l'auto (blanc par défaut si non disponible)",
  'config.widgetRemoteRefresh': 'Actualisation à distance (widget)',
  'config.debugLogging': 'Activer le journal de débogage',
  'config.promptForUpdate': "Proposer les mises à jour de l'app",
  'config.widgetSettings': 'Réglages avancés du widget (facultatif)',
  'config.chargeLimitProfiles': 'Profils de limite de recharge',
  'config.createOrEdit': 'Créer un nouveau profil ou modifier un profil existant',
  'config.customClimates': 'Climatisations personnalisées',
  'config.hideDefaultClimates': 'Masquer les climatisations de base',
  'config.multiCar': 'Gérer plusieurs autos',
  'config.siriConfirmUnlock': 'Confirmer le déverrouillage Siri',
  'config.winterSettings': "Réglages d'hiver",
  'config.winter.title': "Réglages d'hiver",
  'config.winter.subtitle': "Widget d'hiver : ajoutez un widget Scriptable avec le paramètre « hiver »",
  'config.winter.coldThreshold': 'Avertissement de froid à partir de',
  'config.winter.plugReminder': "Rappel en soirée si l'auto n'est pas branchée",
  'config.winter.plugReminderHour': 'Heure du rappel',
  'config.winter.plugReminderThreshold': 'Rappeler si la nuit descend à',
  'config.winter.stormDuration': 'Durée du mode tempête',
  'config.winter.snowAlert': 'Alerte en soirée si de la neige est prévue la nuit',
  'config.winter.snowAlertHour': "Heure de l'alerte de neige",
  'config.winter.snowAlertThreshold': 'Alerter à partir de',
  'config.minutes': '{minutes} min',
  'config.chargeAlertSettings': 'Notifications de recharge',
  'config.chargeAlert.title': 'Notifications de recharge',
  'config.chargeAlert.subtitle': "Programmées d'après l'heure de fin estimée du dernier état de l'auto",
  'config.chargeAlert.doneEnabled': 'Avertir quand la recharge est presque terminée et terminée',
  'config.chargeAlert.scope': 'Pour quelles recharges',
  'config.chargeAlert.scope.dc': 'Bornes rapides (CC) seulement',
  'config.chargeAlert.scope.all': 'Toutes les recharges',
  'config.chargeAlert.idleReminder': 'Rappel avant la fin',
  'config.chargeAlert.minutesBefore': '{minutes} min avant la fin',
  'config.chargeAlert.progressEnabled': 'Avertir aux paliers de recharge (estimation)',
  'config.chargeAlert.progressThresholds': 'Paliers',
  'config.log.title': 'Réglages du journal de recharge',
  'config.log.subtitle': "L'énergie est estimée d'après le pourcentage gagné, le coût d'après vos tarifs",
  'config.log.enabled': 'Enregistrer les sessions de recharge',
  'config.log.capacity': 'Capacité utile de la batterie',
  'config.log.homeRate': 'Tarif de la recharge à domicile / CA (par kWh)',
  'config.log.publicDcRate': 'Tarif des bornes rapides publiques (par kWh)',
  'config.log.currency': 'Devise',
  'config.log.gasPriceLitre': "Prix de l'essence pour la comparaison (par litre)",
  'config.log.gasPriceGallon': "Prix de l'essence pour la comparaison (par gallon)",
  'config.log.gasConsumptionL100': "Consommation de l'auto à essence de comparaison (L/100 km)",
  'config.log.gasConsumptionMpg': "Consommation de l'auto à essence de comparaison (mpg)",
  'config.log.monthlyNotification': 'Envoyer le bilan du mois précédent au début de chaque mois',
  'config.smartSettings': 'Recharge au meilleur moment',
  'config.smart.title': 'Recharge au meilleur moment',
  'config.smart.subtitle':
    "Terminer la recharge à domicile juste avant le départ, la nuit et hors des pointes. La recharge programmée de l'auto reste l'option la plus fiable.",
  'config.smart.autoDelay': 'Reporter automatiquement la recharge à domicile au meilleur moment',
  'config.smart.departureHour': "Heure de départ habituelle (si le calendrier n'en indique pas)",
  'config.smart.homeChargerKw': 'Puissance de la borne à domicile',
  'config.smart.setHome': "Utiliser la position de l'iPhone comme domicile",
  'config.smart.homeSet': 'Position du domicile enregistrée.',
  'config.smart.homeNotSet': "Aucune position de domicile : le report automatique ne s'applique qu'à domicile.",
  'config.smart.delayWarning':
    "La recharge reportée reprend lors d'un rafraîchissement du widget, d'une vérification Raccourcis (« meilleur moment ») ou à l'ouverture de l'app. Une notification de rappel arrive 10 minutes après l'heure prévue au cas où rien ne l'aurait relancée.",
  'config.hqPeakSettings': 'Pointes Hydro-Québec',
  'config.hqPeak.title': 'Pointes Hydro-Québec',
  'config.hqPeak.subtitle':
    "Événements de pointe hivernaux des données ouvertes d'Hydro-Québec (offres résidentielles)",
  'config.hqPeak.enabled': 'Suivre les pointes Hydro-Québec',
  'config.hqPeak.offer': 'Votre offre',
  'config.hqPeak.offer.CPC-D': 'Option de crédit hivernal (CPC-D)',
  'config.hqPeak.offer.TPC-DPC': 'Tarif Flex D (TPC-DPC)',
  'config.hqPeak.pauseCharging': 'Suspendre la recharge à domicile pendant les pointes (relancée après)',
  'config.hqPeak.announce': 'Avertir quand une pointe est annoncée',
  'config.geofenceSettings': 'Stationnement et éloignement',
  'config.geofence.title': "Stationnement et vérification en s'éloignant",
  'config.geofence.meterReminder': 'Rappel du parcomètre',
  'config.geofence.sentinel':
    "Sentinelle : alerter si l'auto roule ou est déverrouillée pendant que l'iPhone est loin (même distance)",
  'config.geofence.subtitle':
    "Utilisée par les commandes Raccourcis « stationné » et « éloigné » : l'auto n'est jamais déverrouillée",
  'config.geofence.action': "Si vous vous éloignez d'une auto non verrouillée",
  'config.geofence.action.alert': 'Envoyer une alerte',
  'config.geofence.action.lock': "Verrouiller l'auto",
  'config.geofence.distance': "Distance de l'auto",
  'config.geofence.lockWarning':
    "Bluelink verrouille l'auto même si une clé est à l'intérieur : ne vous éloignez jamais sans une clé ou cet iPhone, sinon vous pourriez rester enfermé dehors.",
  'config.copilotSettings': 'Copilote IA',
  'config.copilot.subtitle':
    'Questions répondues par le fournisseur choisi (Claude, OpenAI, Gemini, Meta Muse ou personnalisé) avec les données requises de l’auto. Les clés restent dans le trousseau; aucun repli sans votre choix.',
  'config.copilot.enabled': 'Envoyer au copilote les questions Siri qui ne correspondent à aucune commande',
  'config.copilot.apiKey': 'Clé API du fournisseur choisi (trousseau de l’iPhone seulement)',
  'config.copilot.provider': 'Fournisseur IA',
  'config.copilot.provider.claude': 'Claude (Anthropic)',
  'config.copilot.provider.openai': 'ChatGPT / API OpenAI',
  'config.copilot.provider.gemini': 'Gemini (Google)',
  'config.copilot.provider.muse': 'Muse (Meta Model API)',
  'config.copilot.provider.custom': 'Endpoint personnalisé compatible OpenAI',
  'config.copilot.model': 'Identifiant du modèle',
  'config.copilot.endpoint': 'Endpoint HTTPS Responses personnalisé (fournisseur personnalisé seulement)',
  'config.guardSettings': 'V2L et camping',
  'config.guard.subtitle': 'Surveillance de la batterie : alertes avant que la batterie soit trop basse pour repartir',
  'config.guard.v2lAutoDetect':
    'Lancer la surveillance V2L automatiquement quand une décharge de la batterie est détectée',
  'config.guard.v2lMinSoc': 'V2L : garder au moins',
  'config.guard.campingMinSoc': 'Camping : garder au moins',
  'config.anomalySettings': "Détecteur d'anomalies",
  'config.anomaly.title': "Détecteur d'anomalies",
  'config.anomaly.subtitle': "Alertes quand un état de l'auto sort de l'ordinaire : une notification par événement",
  'config.anomaly.enabled': 'Détecter les anomalies',
  'config.anomaly.drainAlert': "Baisse de batterie à l'arrêt",
  'config.anomaly.drainThreshold': "Alerter à partir d'une baisse de",
  'config.anomaly.openAlert': 'Portière / fenêtre ouverte pendant les heures calmes (sauf habitude)',
  'config.anomaly.quietStart': 'Début des heures calmes',
  'config.anomaly.quietEnd': 'Fin des heures calmes',
  'config.anomaly.chargeStopAlert': 'Recharge interrompue trop tôt',
  'config.healthSettings': 'Santé du véhicule',
  'config.health.title': 'Santé du véhicule',
  'config.health.subtitle':
    'Avertissements transmis par Bluelink (voyant de pression des pneus, liquides, batterie 12 V…)',
  'config.health.alertsEnabled': 'Avertir des nouveaux avertissements du véhicule',
  'config.health.twelveVoltThreshold': 'Avertir si la batterie 12 V descend sous',
  'config.preconditionSettings': 'Préconditionnement des départs',
  'config.precondition.title': 'Préconditionnement des départs',
  'config.precondition.subtitle':
    'Lance la climatisation avant vos événements du calendrier, selon la météo prévue au départ',
  'config.precondition.enabled': 'Préconditionner avant les départs du calendrier',
  'config.precondition.calendars': 'Calendriers (aucun choisi = tous)',
  'config.precondition.onlyWithLocation': 'Seulement les événements avec un lieu',
  'config.precondition.onlyWhenPlugged': "Seulement si l'auto est branchée",
  'config.language': 'Langue',
  'config.theme': 'Thème des widgets (clair / sombre)',
  'config.option.auto': 'Automatique (système)',
  'config.option.light': 'Clair',
  'config.option.dark': 'Sombre',
  'config.option.sms': 'Texto (SMS)',
  'config.option.email': 'Courriel',
  'config.seat.Off': 'Arrêt',
  'config.seat.Low': 'Faible',
  'config.seat.Medium': 'Moyen',
  'config.seat.High': 'Élevé',
  'config.seat.Cool - Low': 'Ventilation – faible',
  'config.seat.Cool - Medium': 'Ventilation – moyenne',
  'config.seat.Cool - High': 'Ventilation – élevée',
  'config.seat.Heat - Low': 'Chauffage – faible',
  'config.seat.Heat - Medium': 'Chauffage – moyen',
  'config.seat.Heat - High': 'Chauffage – élevé',
  'config.seats.DRIVER': 'Conducteur',
  'config.seats.FRONT': 'Avant',
  'config.seats.ALL': 'Tous',
  'config.color.White': 'Blanc',
  'config.color.Black': 'Noir',
  'config.color.Grey': 'Gris',
  'config.color.Matte-Grey': 'Gris mat',
  'config.color.Metallic-Grey': 'Gris métallisé',
  'config.color.Silver': 'Argent',
  'config.color.Red': 'Rouge',
  'config.color.Orange': 'Orange',
  'config.color.Blue': 'Bleu',
  'config.color.Green': 'Vert',
  'config.widget.title': "Fréquence d'actualisation du widget",
  'config.widget.subtitle': 'Toutes les durées sont en heures',
  'config.widget.standardPollPeriod': "Intervalle d'actualisation (API)",
  'config.widget.remotePollPeriod': "Intervalle d'actualisation à distance",
  'config.widget.chargingRemotePollPeriod': "Intervalle d'actualisation à distance pendant la recharge",
  'config.widget.nightStandardPollPeriod': "Intervalle d'actualisation de nuit (API)",
  'config.widget.nightRemotePollPeriod': "Intervalle d'actualisation à distance de nuit",
  'config.widget.nightChargingRemotePollPeriod': "Intervalle d'actualisation à distance de nuit pendant la recharge",
  'config.editing': 'Modification du profil : {name}',
  'config.createNew': 'Nouveau profil',
  'config.name': 'Nom',
  'config.climate.title': 'Climatisation personnalisée',
  'config.climate.temp': 'Température souhaitée (nombre entier ou .5)',
  'config.climate.frontDefrost': 'Activer le dégivrage avant?',
  'config.climate.rearDefrost': 'Activer le dégivrage arrière et latéral?',
  'config.climate.steering': 'Activer le volant chauffant?',
  'config.climate.duration': 'Durée de la climatisation (minutes)',
  'config.climate.seatSelection': 'Sièges visés',
  'config.climate.delete': 'Supprimer cette climatisation',
  'config.climate.confirmDelete': 'Supprimer la climatisation {name}?',
  'config.chargeLimit.title': 'Limite de recharge',
  'config.chargeLimit.ac': 'Limite de recharge CA (lente) souhaitée (0 à 100, par tranches de 10 %)',
  'config.chargeLimit.dc': 'Limite de recharge CC (rapide) souhaitée (0 à 100, par tranches de 10 %)',
  'config.chargeLimit.delete': 'Supprimer cette limite de recharge',
  'config.chargeLimit.confirmDelete': 'Supprimer la limite de recharge {name}?',

  // Winter widget
  'winter.charging': 'En recharge {power} · fin {time}',
  'winter.pluggedIn': 'Branchée',
  'winter.notPluggedIn': 'Non branchée',
  'winter.coldRange': 'Froid : autonomie réduite',
  'winter.coldPlugIn': "Froid : branchez l'auto",
  'winter.updated': 'Mis à jour {date}',

  // Plug in reminder
  'plugReminder.title': "Branchez l'auto",
  'plugReminder.body':
    "L'auto n'est pas branchée et il fera jusqu'à {temp} cette nuit. Branchez-la pour garder la batterie au chaud et prête à partir.",
  'plugReminder.plugged': "L'auto est branchée, aucun rappel nécessaire.",
  'plugReminder.warm':
    'La minimale prévue cette nuit est de {temp}, au-dessus de votre seuil de {threshold} : aucun rappel nécessaire.',
  'plugReminder.noForecast': "Je n'ai pas pu obtenir la prévision de cette nuit, la vérification est impossible.",

  // Departure preconditioning
  'precondition.startedTitle': 'Préconditionnement lancé',
  'precondition.started': '« {event} » à {time} : {temp} prévus. Climatisation lancée pour {minutes} minutes.',
  'precondition.notYet':
    'Prochain départ : « {event} » à {time} ({temp} prévus). Le préconditionnement démarrera vers {start}.',
  'precondition.noEvent': 'Aucun départ dans votre calendrier au cours des 2 prochaines heures.',
  'precondition.noNeed': '« {event} » à {time} : {temp} prévus, aucun préconditionnement nécessaire.',
  'precondition.alreadyDone': 'Le préconditionnement a déjà été lancé pour « {event} ».',
  'precondition.notPlugged': "L'auto n'est pas branchée : préconditionnement ignoré (voir les réglages).",
  'precondition.noForecast': "Je n'ai pas pu obtenir la météo prévue pour votre départ.",
  'precondition.failed': "Je n'ai pas pu envoyer la commande de climatisation. Veuillez réessayer.",

  // « Je pars dans 10 minutes »
  'ready.started':
    "Climatisation lancée pour {minutes} minutes : l'auto sera prête pour votre départ de {time} ({temp}).",
  'ready.notYet':
    "Départ noté pour {time} ({temp} prévus). La climatisation démarrera vers {start}, lors d'un rafraîchissement du widget ou d'une vérification Raccourcis.",
  'ready.noNeed': "{temp} prévus à {time} : pas besoin de chauffer ni de rafraîchir l'auto.",
  'ready.alreadyDone': 'La climatisation a déjà été lancée pour votre départ de {time}.',
  'ready.noDelay': 'Dites-moi quand vous partez, par exemple « je pars dans 10 minutes ».',
  'ready.tooFar': "Je peux planifier un départ jusqu'à 12 heures à l'avance.",

  // Snow alert
  'snow.title': 'Neige prévue cette nuit',
  'snow.body':
    "{snow} de neige prévus d'ici demain matin. Prévoyez du temps pour déneiger : avancez un peu votre réveil.",
  'snow.bodyPrecondition': 'Le préconditionnement des départs démarrera 10 minutes plus tôt.',
  'snow.none': 'Pas de neige importante prévue cette nuit ({snow}).',

  // Charging notifications
  'chargeAlert.doneTitle': 'Recharge terminée',
  'chargeAlert.done': "L'auto devrait avoir atteint {percent} %. Déplacez-la pour éviter les frais d'attente.",
  'chargeAlert.doneNoTarget': "La recharge devrait être terminée. Déplacez l'auto pour éviter les frais d'attente.",
  'chargeAlert.soonTitle': 'Recharge presque terminée',
  'chargeAlert.progressTitle': 'Recharge : {percent} %',
  'chargeAlert.progress':
    'La batterie devrait être à environ {percent} % (estimation), fin de la recharge vers {time}.',
  'chargeAlert.soon':
    "Il reste environ {minutes} minutes (estimation). Retournez à l'auto pour éviter les frais d'attente.",

  // Vehicle health
  'health.title': 'Santé du véhicule',
  'health.notificationTitle': 'Avertissement du véhicule',
  'health.issue.twelveVolt': 'Batterie 12 V faible ({percent} %)',
  'health.issue.tirePressure': 'Avertissement de pression des pneus',
  'health.issue.washerFluid': 'Liquide lave-glace bas',
  'health.issue.brakeFluid': 'Avertissement du liquide de frein',
  'health.issue.smartKeyBattery': 'Pile de la clé intelligente faible',
  'health.issue.lampFailure': "Défaillance d'un feu extérieur",
  'health.issue.doorOpen': 'Une portière est ouverte',
  'health.issue.trunkOpen': 'Coffre ouvert',
  'health.issue.hoodOpen': 'Capot ouvert',
  'health.issue.windowOpen': 'Une fenêtre est ouverte',
  'health.noIssue': 'Aucun avertissement',
  'health.oneIssue': '1 avertissement',
  'health.issues': '{count} avertissements',
  'health.tiresOk': 'Pneus : aucun avertissement de pression',
  'health.tiresNote': 'Bluelink indique seulement le voyant de pression des pneus, pas la pression de chaque pneu.',
  'health.notAvailable': 'Les avertissements du véhicule ne sont pas encore offerts pour votre région.',
  'health.reading': 'Lecture du {date} ({age})',
  'health.age.minutes': 'il y a {n} min',
  'health.age.hours': 'il y a {n} h',
  'health.age.days': 'il y a {n} jours',
  'zeroStrand.level.normal': 'Risque Zero-Strand : normal ({score}/100, {count} lecture(s)).',
  'zeroStrand.level.watch': 'Risque Zero-Strand : surveillance ({score}/100, {count} lecture(s)).',
  'zeroStrand.level.intervene':
    'Risque Zero-Strand : intervention bientôt ({score}/100, {count} lecture(s)). Vérifiez la batterie 12 V.',
  'zeroStrand.level.critical':
    'Risque Zero-Strand : critique ({score}/100, {count} lecture(s)). Évitez de dépendre de l’auto et faites vérifier le système 12 V.',
  'zeroStrand.export': 'Exporter le diagnostic Zero-Strand anonyme',
  'zeroStrand.fileName': 'diagnostic-mad-zero-strand.json',

  // Walk away check
  'geofence.parkedSaved': 'Position de stationnement enregistrée.',
  'geofence.noPhoneLocation': "Je n'ai pas pu obtenir la position de l'iPhone.",
  'geofence.noCarLocation':
    "Je ne sais pas où est l'auto : enregistrez d'abord la position de stationnement (commande « stationné »).",
  'geofence.near': "Vous êtes encore près de l'auto ({distance}).",
  'geofence.locked': "Vous êtes à {distance} de l'auto et elle est verrouillée.",
  'geofence.alertTitle': 'Auto non verrouillée',
  'geofence.alert': "Vous êtes à {distance} de l'auto et elle n'est pas verrouillée.",
  'geofence.lockedNow':
    "Vous étiez à {distance} de l'auto et elle n'était pas verrouillée : j'ai envoyé une demande de verrouillage.",
  'geofence.lockFailed': "Je n'ai pas pu envoyer la commande de verrouillage. Veuillez réessayer.",

  // Charging log
  'app.chargingLog': 'Journal de recharge',
  'log.title': 'Journal de recharge',
  'log.disabledHint':
    "Le journal est désactivé. Activez-le dans les réglages du journal ci-dessous : les sessions seront alors enregistrées d'après les états de l'auto lus par l'app.",
  'log.empty': 'Aucune session de recharge enregistrée pour le moment.',
  'log.summary': '{count} recharges · {kwh} kWh · {cost} (estimations)',
  'log.byTemperature': 'Selon la température extérieure',
  'log.bucketBelow': 'Sous {max} °{unit}',
  'log.bucketAbove': '{min} °{unit} et plus',
  'log.bucketBetween': 'De {min} à {max} °{unit}',
  'log.rangeAtFull': '{range} {unit} à 100 %',
  'log.recent': 'Recharges récentes (touchez pour saisir le montant payé)',
  'log.chargers': 'Bornes publiques (touchez pour renommer)',
  'log.chargerSessions': '{count} recharges',
  'log.ratePaid': '{rate}/kWh payé',
  'log.rateEstimated': '{rate}/kWh estimé',
  'log.averagePower': 'moy. {power} kW',
  'log.maxPower': 'max {power} kW',
  'log.renameCharger': 'Nom de la borne',
  'log.enterPaid': 'Saisir le montant payé',
  'log.removePaid': 'Utiliser le coût estimé',
  'log.paidMark': 'payé',
  'log.inProgress': 'en cours',
  'log.ac': 'CA',
  'log.dc': 'CC',
  'log.export': 'Exporter en CSV',
  'log.settings': 'Réglages du journal',
  'log.clear': 'Effacer le journal',
  'log.confirmClear': 'Effacer toutes les sessions de recharge enregistrées?',
  'log.csvFileName': 'journal-recharge.csv',
  'report.title': 'Bilans mensuels',
  'report.notificationTitle': 'Votre bilan de {month}',
  'report.energy': '{kwh} kWh rechargés ({sessions} recharges)',
  'report.energyOne': '{kwh} kWh rechargés (1 recharge)',
  'report.cost': '{cost}',
  'report.savings': "{savings} d'économie par rapport à l'essence",
  'report.credits': '{credits} de crédits carbone (estimation)',
  'report.none':
    'Aucune donnée pour ce mois pour le moment. Activez le journal de recharge pour obtenir les bilans mensuels.',
  'report.siri': "Ce mois-ci jusqu'à maintenant : {report}.",
  'report.siriPrevious': 'Le mois dernier, {month} : {report}.',
  'log.csv.start': 'Début',
  'log.csv.end': 'Fin',
  'log.csv.minutes': 'Durée (min)',
  'log.csv.type': 'Type',
  'log.csv.socStart': '% début',
  'log.csv.socEnd': '% fin',
  'log.csv.kwh': 'kWh ajoutés (estimation)',
  'log.csv.cost': 'Coût (estimation)',
  'log.csv.temperature': 'Température extérieure (°C)',
  'log.csv.maxPower': 'Puissance max (kW)',
  'log.csv.odometer': 'Odomètre',
  'log.csv.latitude': 'Latitude',
  'log.csv.longitude': 'Longitude',

  // Hydro-Québec peak events
  'peak.period': '{day}, de {start} à {end}',
  'peak.announceTitle': 'Pointe Hydro-Québec annoncée',
  'peak.pausedTitle': 'Recharge suspendue (pointe)',
  'peak.paused': 'Pointe Hydro-Québec {period} : recharge à domicile suspendue, elle reprendra après la pointe.',
  'peak.resumedTitle': 'Recharge relancée',
  'peak.resumed': 'La pointe Hydro-Québec est terminée : recharge relancée.',
  'peak.active': 'Pointe Hydro-Québec en cours : {period}.',
  'peak.next': 'Prochaine pointe Hydro-Québec : {period}.',
  'peak.none': 'Aucune pointe Hydro-Québec annoncée.',
  'peak.overridden': 'Pointe {period} : recharge forcée, elle ne sera pas suspendue.',
  'peak.forced': 'Recharge lancée, la pointe en cours est ignorée.',
  'peak.resumeFailedTitle': 'Recharge non relancée',
  'peak.resumeFailed':
    "La pointe Hydro-Québec est terminée, mais la recharge n'a pas pu être relancée. Je réessaierai; vous pouvez aussi la démarrer depuis l'app.",
  'peak.failed': "Je n'ai pas pu envoyer la commande de recharge. Veuillez réessayer.",

  // Best time to charge
  'smart.noNeed': 'La batterie est déjà à sa limite de recharge.',
  'smart.advice':
    'Meilleur moment pour recharger : commencez vers {start}, fin vers {finish} à {target} %, avant votre départ de {departure}.',
  'smart.startNow':
    "Rechargez maintenant : il faut jusqu'à {finish} environ pour atteindre {target} % avant votre départ de {departure}.",
  'smart.delayedTitle': 'Recharge reportée',
  'smart.delayed': 'La recharge à domicile reprendra vers {start} pour atteindre {target} % vers {finish}.',
  'smart.failsafeTitle': 'Vérifiez que la recharge a démarré',
  'smart.failsafe':
    "La recharge reportée aurait dû démarrer. Touchez pour ouvrir l'app, elle relance la recharge au besoin.",

  // Trip planner
  'app.tripPlanner': 'Planifier un trajet',
  'menu.trips': 'Trajets',
  'menu.charging': 'Recharge et coûts',
  'menu.health': 'Santé et entretien',
  'menu.labs': 'Laboratoires',
  'menu.tools': 'Outils',
  'menu.groupTitle': '{title} ({count})',
  // libellés courts des lignes du menu de l'écran principal (les écrans gardent leur titre complet)
  'menu.item.rangeTwin': 'Jumeau d’autonomie',
  'mad.title': 'Laboratoire d’innovation MAD',
  'mad.readOnly':
    'Quatre moteurs décisionnels locaux en lecture seule. Rien n’est réservé, contrôlé ou téléversé automatiquement.',
  'mad.chargeShield': 'ChargeShield',
  'mad.gridFlex': 'GridFlex',
  'mad.mobility': 'Continuité de mobilité',
  'mad.fleetMind': 'FleetMind',
  'mad.target': 'Cible de charge %',
  'mad.departureHours': 'Heures avant le départ',
  'mad.tripDistance': 'Distance totale du trajet',
  'mad.chargeShield.good': 'Qualité {score}/100 selon {count} session(s). Aucun signal important. Détails : {reasons}.',
  'mad.chargeShield.watch':
    'Qualité {score}/100 selon {count} session(s). Surveillez la prochaine recharge. Détails : {reasons}.',
  'mad.chargeShield.poor':
    'Qualité {score}/100 selon {count} session(s). Essayez un autre connecteur et gardez le diagnostic. Détails : {reasons}.',
  'mad.gridFlex.result':
    '{energy} kWh peuvent être déplacés dans une marge de {slack} h; la recharge demande environ {charge} h avant le départ.',
  'mad.gridFlex.impossible':
    'La cible demande {energy} kWh et environ {charge} h; la fenêtre disponible est trop courte.',
  'mad.mobility.ready': 'Mobilité prête. Aucun signal exigeant un plan B. Détails : {reasons}.',
  'mad.mobility.watch': 'Mobilité à surveiller : actualisez ou vérifiez avant de partir. Détails : {reasons}.',
  'mad.mobility.planB': 'Préparez un plan B de mobilité maintenant. Détails : {reasons}.',
  'mad.fleetPrivacy':
    'Aperçu seulement. Tranches statistiques grossières, mois et année-modèle facultative; aucun historique brut ni identité du véhicule.',
  'mad.reason.lowPower': 'puissance observée faible',
  'mad.reason.earlyStop': 'arrêt prématuré',
  'mad.reason.smallGain': 'faible gain de batterie',
  'mad.reason.range': 'marge d’autonomie insuffisante',
  'mad.reason.vehicleRisk': 'risque 12 V élevé',
  'mad.reason.staleData': 'données du véhicule périmées',
  'mad.winterSafe': 'Corridor WinterSafe',
  'mad.batteryFuture': 'Jumeau du futur de la batterie',
  'mad.homeBridge': 'Pont énergétique résidentiel',
  'mad.recallGuard': 'RecallGuard',
  'mad.coldLoss': 'Perte d’autonomie prévue au froid %',
  'mad.longestSegment': 'Plus long segment sans recharge',
  'mad.backupChargers': 'Bornes de secours sur le corridor',
  'mad.winterSafe.safe':
    'Score du corridor : {score}/100. Autonomie sécuritaire modélisée : {range}. Détails : {reasons}.',
  'mad.winterSafe.unsafe':
    'Score du corridor : {score}/100. Ne vous fiez pas encore à ce plan. Autonomie sécuritaire modélisée : {range}. Détails : {reasons}.',
  'mad.reason.totalRange': 'trajet supérieur à l’autonomie sécuritaire',
  'mad.reason.segmentRange': 'un segment dépasse l’autonomie sécuritaire',
  'mad.reason.noBackup': 'aucune borne de secours',
  'mad.batteryFuture.summary': '{count} session(s) : {dc} % en recharge rapide CC, {hot} % commencées à 30 °C ou plus.',
  'mad.batteryFuture.line': 'Limite de charge {limit} % : indice de stress relatif {stress}.',
  'mad.batteryFuture.warning':
    'Comparaison relative expérimentale, pas une prévision de dégradation ni une mesure de garantie. L’indice ne représente ni des années, ni un pourcentage de santé, ni de l’argent.',
  'mad.solar': 'Production solaire kW',
  'mad.homeLoad': 'Charge de la maison kW',
  'mad.panelLimit': 'Limite du panneau kW',
  'mad.chargerLimit': 'Limite de la borne kW',
  'mad.energyNeeded': 'Énergie requise kWh',
  'mad.availableHours': 'Heures disponibles',
  'mad.homeBridge.result': 'Faisable à {power} kW : {solar} kW du surplus solaire actuel et {grid} kW du réseau.',
  'mad.homeBridge.insufficient':
    'Les limites actuelles ne livrent pas l’énergie demandée à temps. Puissance sécuritaire proposée : {power} kW; solaire {solar} kW; réseau {grid} kW.',
  'mad.recallPrompt':
    'Collez un ensemble JSON mad-recall-guard-v1 provenant d’une source fiable. Aucun NIV n’est utilisé ou envoyé.',
  'mad.recallInvalid': 'Ensemble RecallGuard invalide ou non pris en charge.',
  'mad.recallNone': 'Aucun avis correspondant dans cet ensemble importé. Ça ne prouve pas qu’aucun rappel existe.',
  'mad.recallMatch': '{kind} · {official}\n{title}\nSource : {source}',
  'mad.recallKind.recall': 'Rappel',
  'mad.recallKind.serviceBulletin': 'Bulletin technique',
  'mad.recallKind.communitySignal': 'Corrélation communautaire',
  'mad.official': 'déclaré officiel par l’ensemble',
  'mad.unofficial': 'non officiel',
  'mad.shadowDrive': 'ShadowDrive',
  'mad.privacyFirewall': 'Pare-feu de confidentialité',
  'mad.wakeBudget': 'WakeBudget',
  'mad.routeDna': 'RouteDNA',
  'mad.shadowPrompt':
    'Collez un tableau JSON de décisions simulées : time, action et source. Actions acceptées : startCharge, stopCharge, climateOn, climateOff, setChargeTarget.',
  'mad.shadowSafe': '{count} décision(s) simulée(s), aucune commande opposée en cinq minutes. Rien n’a été envoyé.',
  'mad.shadowConflict':
    '{count} décision(s) simulée(s), {conflicts} conflit(s) trouvé(s) en cinq minutes. Rien n’a été envoyé.',
  'mad.privacyPreview':
    'Aperçu avec la politique locale par défaut : position arrondie à environ 0,1°, batterie incluse, calendrier bloqué.',
  'mad.refreshesToday': 'Actualisations distantes utilisées aujourd’hui',
  'mad.dailyBudget': 'Budget quotidien d’actualisations distantes',
  'mad.wake.cache': 'Utilisez les données en cache. Âge : {age} min. Raison : {reason}.',
  'mad.wake.refresh':
    'Une actualisation distante serait justifiée. Âge : {age} min. Raison : {reason}. Aucune demande envoyée.',
  'mad.wake.wait': 'Attendez avant d’actualiser. Âge : {age} min. Raison : {reason}.',
  'mad.wakeReason.fresh': 'cache récent',
  'mad.wakeReason.budget': 'budget quotidien atteint',
  'mad.wakeReason.critical': 'risque 12 V critique',
  'mad.wakeReason.needed': 'besoin opérationnel',
  'mad.wakeReason.notUrgent': 'aucune urgence',
  'mad.routeDnaPrompt':
    'Collez un JSON avec profile, temperature et samples. Chaque échantillon exige profile, time, distance, consumption et temperature.',
  'mad.routeDnaResult':
    '{count} trajets comparables : {min} à {max} kWh/100, moyenne {mean}; dérive récente {drift} %. Estimation personnelle, sans garantie.',
  'mad.routeDnaUnavailable': 'Au moins trois trajets comparables valides des 180 derniers jours sont requis.',
  'help.madInnovations':
    'Regroupe quatre outils expérimentaux locaux : qualité de recharge, flexibilité énergétique, plan B de mobilité et signal FleetMind agrégé anonyme. Estimations seulement.',
  'menu.item.chargeAudit': 'Écarts de recharge',
  'menu.item.communityReports': 'Signalements de bornes',
  'menu.item.forecastLearning': 'Prévisions qui se corrigent',
  'menu.item.breakdownLab': 'Pannes virtuelles',
  'menu.item.resilience': 'Résilience multijour',
  'menu.item.decisionTraces': 'Boîte noire des décisions',
  'help.tripPlanner':
    'Planifie un trajet de la position de l’auto vers une ville ou une adresse. Si l’autonomie ne suffit pas, propose des bornes rapides sur le parcours et garde une réserve. C’est une estimation : la navigation de l’auto reste la référence.',
  'help.parking':
    'Enregistre où vous avez stationné, ouvre l’itinéraire à pied vers l’auto et lance un minuteur de parcomètre avec un rappel avant l’expiration.',
  'help.departureAdvice':
    'Vérifie si l’autonomie suffit pour votre prochain départ, selon votre calendrier ou l’heure habituelle, la météo et la batterie actuelle. Entrez la distance totale, retour compris, si vous la connaissez.',
  'help.tripSandbox':
    'Essayez des trajets « et si » avec des valeurs inventées : batterie, réserve, distance, température et vitesse. Rien n’est lu dans l’auto ni envoyé.',
  'help.expenses':
    'Répartit également les frais d’un voyage entre les personnes, jusqu’au dernier cent. Rien n’est enregistré et aucun paiement n’est envoyé.',
  'help.breakdownKit':
    'Une liste de sécurité en cas de panne, avec une note facultative à prévisualiser avant de la partager. Aucune donnée de l’auto ni position n’est ajoutée.',
  'help.familyCard':
    'Prépare une fiche de départ avec l’heure, la batterie et l’autonomie, en aperçu avant le partage. NIV, compte et position sont exclus.',
  'help.rangeTwin':
    'Estime votre autonomie d’après votre conduite passée à température semblable. Il faut au moins trois périodes dans le journal de recharge et des données récentes. Pas une garantie.',
  'help.chargingLog':
    'Enregistre chaque recharge : énergie, coût, puissance, température et lieu. Affiche les totaux, les bilans mensuels et l’effet de l’hiver, et s’exporte en CSV.',
  'help.profit':
    'Estime ce que rapporte et coûte la recharge à domicile (crédits carbone) et compare avec la recharge publique. L’app ne réclame jamais les crédits.',
  'help.sharedCharger':
    'Planifie qui recharge en premier quand une à cinq autos partagent une borne, le départ le plus proche d’abord. Rien n’est enregistré, réservé ni commandé.',
  'help.chargeAudit':
    'Compare une recharge avec les kWh et le montant de votre reçu pour repérer les écarts. Un signalement invite à vérifier, il ne prouve pas une erreur de facturation.',
  'help.communityReports':
    'Notes sur l’état des bornes gardées sur cet appareil, que vous pouvez exporter ou importer à la main. Non vérifiées, elles expirent après 30 jours.',
  'help.maintenance':
    'Suit la permutation des pneus, le filtre d’habitacle et l’inspection des freins d’après l’odomètre réel, avec un rappel à l’échéance. Touchez un entretien une fois fait.',
  'help.batteryHealth':
    'Estime la santé de la batterie d’après les recharges à domicile qui ajoutent au moins 20 % avec les kWh mesurés par la borne. Seule la tendance sur plusieurs recharges compte.',
  'help.forecastLearning':
    'Note la consommation prévue avant un trajet, puis celle réellement observée. Après trois trajets, elle corrige la prochaine prévision. Expérimental.',
  'help.winterLab':
    'Compare deux durées de préchauffage de l’habitacle sur le même parcours, avec vos propres relevés. Il faut au moins trois paires pour un signal, sans preuve à elle seule.',
  'help.mutualAid':
    'Prépare une offre ou une demande d’aide V2L, en aperçu avant le partage. Aucun serveur ni recherche à proximité. Jamais de V2L pour de l’équipement vital.',
  'help.breakdownLab':
    'Trois scénarios de sécurité (batterie faible, problème de recharge, fumée) avec une rétroaction sur chaque choix. Une simulation : aucun diagnostic ni commande envoyée à l’auto.',
  'help.resilience':
    'Simule de un à quatorze jours de conduite, de V2L, de recharge et de pannes pour voir si la batterie reste au-dessus de votre réserve. Une illustration, pas un plan d’urgence.',
  'help.dataRadar':
    'Vérifie que les données de l’auto sont utilisables : âge du dernier relevé, valeurs de batterie et d’autonomie, capacité configurée. Aucune requête envoyée à l’auto.',
  'help.decisionTraces':
    'Traces enregistrées des bilans de départ passés. Chacune montre ses entrées et son résultat, et rejoue le calcul actuel pour signaler les différences. 20 au maximum.',
  'help.v2lSimulation':
    'Estime combien de temps la batterie peut alimenter vos appareils (V2L) avant d’atteindre votre réserve. Entrez les watts séparés par +. Pas pour de l’équipement vital.',
  'help.homeSnapshot':
    'Un JSON en lecture seule de la batterie, de l’autonomie et de la recharge, pour Raccourcis ou Home Assistant. NIV, identifiants et position sont exclus. Lancez le script avec le paramètre « domotique json ».',
  'help.copilot':
    'Posez des questions sur votre auto avec Claude, OpenAI, Gemini, Meta Muse ou un endpoint Responses personnalisé. Utilise votre clé et n’envoie jamais les identifiants Bluelink, le NIV ou la position GPS.',
  'help.simplifiedMode':
    'De gros boutons pour les actions principales (état, verrouillage, climatisation, recharge), chaque résultat annoncé à voix haute. S’active et se désactive dans les Réglages.',
  'help.mileage':
    'Consigne les trajets d’affaires et personnels d’après l’odomètre, et exporte les trajets d’affaires en CSV pour les impôts. Début et fin de trajet ici ou avec Siri.',
  'madCharge.origin': 'Point de départ',
  'madCharge.phoneOrigin': 'Position de mon iPhone (GPS)',
  'madCharge.vehicleOrigin': 'Dernière position connue de mon véhicule',
  'madCharge.cityOrigin': 'Chercher par ville, adresse ou réseau',
  'madCharge.phonePosition': 'Distance depuis la position approximative du téléphone.',
  'madCharge.cityPrompt': 'Ville, adresse ou réseau au Québec',
  'madCharge.cityPlaceholder': 'Ex. Repentigny',
  'madCharge.textWarning': 'Recherche textuelle locale, sans distance calculée.',
  'madCharge.textResult': '{name} · {network} · {city} · {power} kW (publiés)',
  'madCharge.title': 'MADCharge — Bornes rapides',
  'help.madCharge':
    'Trouve les bornes DC du Québec de plusieurs réseaux. La position reste sur le téléphone pour le tri; vérifiez connecteur, disponibilité et accès auprès du réseau.',
  'madCharge.nacs': 'NACS (avec adaptateur DC compatible)',
  'madCharge.connectorWarning':
    'NACS exige un adaptateur DC compatible et un site admissible; vérifiez auprès de Tesla ou du réseau. La planification automatique utilise CCS.',
  'madCharge.anyPower': 'Toutes les puissances',
  'madCharge.power': 'Puissance minimale (publiée)',
  'madCharge.noCarPosition':
    'Le statut récent ou la dernière position connue de l’auto est indisponible. Actualisez dans l’application.',
  'madCharge.carPosition': 'Près de la dernière position connue de l’auto (ancienneté non confirmée)',
  'madCharge.noPosition':
    'Position du téléphone indisponible. Vérifiez les permissions de Scriptable ou choisissez une autre méthode.',
  'madCharge.noResults': 'Aucune borne trouvée dans le catalogue du Québec avec ces filtres.',
  'madCharge.unknown': 'inconnue',
  'madCharge.result': '{name} · {network} · {distance} km à vol d’oiseau · {power} kW (publiés)',
  'madCharge.price': 'Tarif publié : {price}',
  'madCharge.warning':
    'Disponibilité en direct inconnue. Vérifiez accès, connecteur, tarif et puissance utilisable auprès du réseau avant de partir.',
  'madCharge.fallback':
    'Secours : Circuit électrique seulement. Le connecteur n’est pas confirmé; vérifiez sa compatibilité.',
  'madCharge.stale': 'Le dernier catalogue enregistré peut être périmé.',
  'trip.title': 'Plan du trajet',
  'trip.compareTitle': 'Comparer les trajets',
  'trip.compareOption': 'Choisir le trajet {number}',
  'trip.compareSummary':
    'Trajet {number} : {distance}, total {duration} avec recharge estimée, {stops} arrêts — {status}.',
  'trip.compareIncomplete': 'incomplet',
  'trip.compareEstimated': 'estimé',
  'trip.priceUnknown': 'tarif indisponible',
  'trip.compareDisclaimer':
    'Les tarifs publiés aux arrêts sont affichés tels quels; le coût total, les péages, les détours vers les bornes, leur disponibilité et la circulation en direct ne sont pas calculés. La météo de la zone de départ est utilisée pour tous les trajets. Ces estimations ne sont pas garanties.',
  'trip.mapsRouteDisclaimer':
    'Plans d’Apple peut choisir un autre trajet; vérifiez le trajet et les arrêts avant de partir.',
  'trip.askDestination': 'Destination (ville ou adresse)',
  'trip.destinationExample': 'Québec',
  'trip.summary': '{destination} : {distance}, environ {duration} de route.',
  'trip.noStop': 'Pas besoin de recharger : arrivée avec environ {soc} %.',
  'trip.oneStop': '1 arrêt de recharge rapide :',
  'trip.stops': '{count} arrêts de recharge rapide :',
  'trip.stop':
    "• {name}, {city}, après {distance} : {power} kW, arrivée à environ {soc} %, recharge jusqu'à {target} %",
  'trip.arrival': 'Arrivée à destination avec environ {soc} %.',
  'trip.incomplete': 'Attention : pas assez de bornes rapides du Québec connues sur ce trajet pour un plan complet.',
  'trip.cold': "Réserve d'autonomie portée à 25 % à cause du froid.",
  'trip.weatherUnknown':
    'La météo récente près du départ est indisponible; la marge pour le froid n’a pas pu être évaluée.',
  'trip.statusStale':
    'Les données de l’auto sont absentes ou datent de plus d’une heure; actualisez-les avant de vous fier à ce trajet.',
  'trip.timeUnknown': 'durée inconnue',
  'trip.timeUnknownNotice':
    'Les données des bornes ne permettent pas d’estimer la durée de recharge ni l’heure d’arrivée.',
  'trip.estimate': "Estimation seulement : la navigation de l'auto reste la référence.",
  'trip.noDestination': "Je n'ai pas trouvé la destination « {query} ».",
  'trip.noRoute': "Je n'ai pas pu calculer l'itinéraire (position de l'auto ou réseau indisponible).",
  'trip.openMaps': 'Ouvrir dans Plans',
  'trip.leaveNow': 'Partir maintenant (rappels de préconditionnement)',
  'trip.remindersScheduled':
    "{count} rappel(s) programmé(s) avant les arrêts de recharge. Lancez aussi l'itinéraire vers la borne dans la navigation de l'auto : elle préconditionne la batterie elle-même.",
  'trip.preconditionTip':
    "Conseil : préconditionnez la batterie avant chaque borne rapide (menu VÉ de l'auto, ou navigation de l'auto vers la borne) pour une recharge plus rapide, surtout par temps froid.",
  'trip.preconditionTitle': 'Préconditionnez la batterie',
  'trip.preconditionBody':
    "Environ {minutes} min avant la borne rapide {name}, {city} : activez le préconditionnement de la batterie (menu VÉ) ou lancez la navigation de l'auto vers la borne.",
  'eta.share': "Partager l'heure d'arrivée",
  'eta.message': 'Je pars vers {destination}, arrivée prévue vers {time}.',
  'eta.messageOneStop': 'Je pars vers {destination}, arrivée prévue vers {time} (un arrêt de recharge compris).',
  'eta.messageStops': 'Je pars vers {destination}, arrivée prévue vers {time} ({stops} arrêts de recharge compris).',
  'config.simplifiedMode': "Ouvrir l'app en mode simplifié",
  'config.etaContact': "Contact pour l'heure d'arrivée (téléphone ou courriel)",
  'trip.siriNoDestination': 'Dites par exemple « trajet vers Québec ».',

  // Maintenance
  'maintenance.title': 'Entretien',
  'maintenance.item.tireRotation': 'Permutation des pneus',
  'maintenance.item.cabinFilter': "Filtre à air de l'habitacle",
  'maintenance.item.brakeInspection': 'Inspection des freins',
  'maintenance.odometer': 'Odomètre : {odometer}. Touchez un entretien une fois fait.',
  'maintenance.disabledHint':
    "Les rappels sont désactivés : activez-les dans les réglages d'entretien ci-dessous. Touchez un entretien une fois fait.",
  'maintenance.neverDone': '{item} : touchez pour noter le dernier entretien',
  'maintenance.dueIn': '{item} : dans {distance}',
  'maintenance.overdueDistance': '{item} : à faire, en retard de {distance}',
  'maintenance.overdueTime': '{item} : à faire (délai atteint)',
  'maintenance.confirmDone': "{item} fait aujourd'hui, à l'odomètre actuel?",
  'maintenance.markDone': 'Marquer comme fait',
  'maintenance.dueTitle': 'Entretien à faire',
  'maintenance.winterTiresTitle': "Pneus d'hiver",
  'maintenance.winterTires.install':
    "Les pneus d'hiver sont obligatoires au Québec dès le 1er décembre : prenez rendez-vous pour la pose.",
  'maintenance.winterTires.installSoon': "Les pneus d'hiver doivent être posés avant le 1er décembre (Québec).",
  'maintenance.winterTires.remove':
    "La période obligatoire des pneus d'hiver s'est terminée le 15 mars : vous pouvez remettre les pneus d'été une fois le risque de neige passé.",
  'maintenance.winterTiresMandatory': "Les pneus d'hiver sont obligatoires au Québec jusqu'au 15 mars.",
  'maintenance.winterTiresRule':
    "Québec : pneus d'hiver obligatoires du 1er décembre au 15 mars. Rappels en novembre et à la mi-avril.",
  'maintenance.settings': "Réglages d'entretien",
  'maintenance.settingsSubtitle': "Intervalles de votre calendrier d'entretien (voir le manuel du propriétaire)",
  'maintenance.enabled': "Rappels d'entretien",
  'maintenance.winterTiresEnabled': "Rappels des pneus d'hiver (Québec)",
  'maintenance.months': 'tous les {months} mois',
  'maintenance.orEvery': 'ou',

  // Parking
  'app.parking': 'Stationnement',
  'parking.title': 'Stationnement',
  'parking.unknown':
    "Je ne sais pas où l'auto est stationnée : enregistrez la position avec « stationné » ou depuis le menu Stationnement.",
  'parking.wherePhone': "L'auto est stationnée près de {address} (position enregistrée {time}).",
  'parking.whereCar': "L'auto est près de {address} (dernière position Bluelink, {time}).",
  'parking.meterUntil': "Parcomètre jusqu'à {time}.",
  'parking.saveHere': 'Enregistrer la position de stationnement ici',
  'parking.goThere': "Retourner à l'auto à pied (Plans)",
  'parking.startMeter': 'Lancer un minuteur de parcomètre',
  'parking.cancelMeter': 'Annuler le minuteur de parcomètre',
  'parking.meterMinutes': 'Temps de stationnement payé (minutes)',
  'parking.meterStarted': "Minuteur de parcomètre jusqu'à {time} : rappel {minutes} min avant.",
  'parking.meterCancelled': 'Minuteur de parcomètre annulé.',
  'parking.meterSoonTitle': 'Parcomètre',
  'parking.meterSoon': 'Le parcomètre expire dans {minutes} min ({time}).',
  'parking.meterEndTitle': 'Parcomètre expiré',
  'parking.meterEnd': 'Votre temps de stationnement payé est terminé.',
  'parking.meterNoDelay': 'Dites-moi combien de temps, par exemple « parcomètre 2 heures ».',

  // Home charger profitability
  'profit.title': 'Rentabilité de la borne',
  'profit.disabledHint':
    'Les crédits carbone sont désactivés. Activez-les dans les réglages ci-dessous avec votre programme et votre taux (recharge à domicile sur une borne connectée admissible, Québec). Le journal de recharge doit être activé.',
  'profit.program': 'Programme : {program} · {rate} (estimation)',
  'profit.creditsThisYear': 'Crédits depuis le 1er janvier : {credits}',
  'profit.creditsForecast': "Crédits prévus pour l'année : {credits}",
  'profit.homeKwh': '12 derniers mois : {kwh} à domicile (borne) · {publicKwh} en public',
  'profit.recommendation': 'Où et quand recharger',
  'profit.advice': 'À domicile : {home} net (électricité moins crédit), bornes publiques : {public} en moyenne.',
  'profit.adviceWhen': 'Idéal : à domicile la nuit, hors des pointes Hydro-Québec (voir « meilleur moment »).',
  'profit.cheapestPublic': 'Bornes publiques les moins chères utilisées : {chargers}',
  'profit.note':
    "Estimations : les crédits sont versés par le programme (une fois par année pour Roulez Électrique, sans garantie) d'après les kWh mesurés par la borne. L'app ne réclame jamais les crédits.",
  'profit.settings': 'Réglages des crédits carbone',
  'profit.settingsSubtitle':
    'Programmes de la liste du gouvernement du Québec : Roulez Électrique, TechnoVÉ, Grizzl-E, SWTCH, ChargeLab, Pion Power. Vérifiez le taux de votre programme et de votre borne.',
  'profit.enabled': 'Estimer les crédits carbone de la recharge à domicile',
  'profit.programLabel': 'Programme de crédits',
  'profit.otherProgram': 'Autre programme',
  'profit.rateLabel': 'Crédit par kWh ($, ex. : 0,13 = 13 points)',
  'profit.chargerBrand': 'Marque / modèle de la borne à domicile',
  'roi.title': 'Rentabilité de la borne',
  'roi.setup':
    "Saisissez dans les réglages ci-dessous le prix d'achat et le coût d'installation de la borne, la subvention et la date d'installation.",
  'roi.cost': 'Coût net {net} (achat {purchase} + installation {install} - subvention {subsidy}).',
  'roi.gains':
    "Gains à ce jour : {total} ({credits} de crédits + {savings} d'économies par rapport aux bornes publiques).",
  'roi.payback': 'Remboursement estimé : {date}.',
  'roi.paidBack': 'La borne est remboursée!',
  'roi.noGainYet': "Aucune recharge à domicile enregistrée depuis l'installation pour le moment.",
  'roi.purchaseCost': "Prix d'achat de la borne ($)",
  'roi.installCost': "Coût d'installation ($)",
  'roi.subsidy': 'Subvention reçue ($, Écorecharge : 600)',
  'roi.installDate': "Date d'installation",
  'claims.title': 'Crédits {program}',
  'claims.before':
    "La réclamation / conversion des crédits a lieu le {date} (dans {days} jours) : vérifiez vos sessions (vérification croisée) et exportez l'historique au besoin.",
  'claims.day': 'Jour de réclamation / conversion des crédits {program} : consultez votre compte du programme.',
  'claims.sectionTitle': 'Calendrier des réclamations et preuves',
  'claims.next': 'Prochaine réclamation / conversion : {date} (rappel {days} jours avant).',
  'claims.off': 'Les rappels de réclamation sont désactivés (réglages des crédits).',
  'claims.exportCsv': "Exporter l'historique {year} de la recharge à domicile (CSV)",
  'claims.exportReport': 'Exporter le rapport imprimable {year} (HTML, impression en PDF)',
  'claims.fileName': 'recharge-domicile-{year}',
  'claims.csv.chargerKwh': 'kWh de la borne',
  'claims.csv.measured': 'Mesuré par la borne',
  'claims.csv.batteryKwh': 'kWh batterie (estimation)',
  'claims.csv.credit': 'Crédit (estimation)',
  'claims.reportTitle': 'Recharge à domicile {year}',
  'claims.reportSummary':
    'Programme : {program} · Borne : {charger} · {sessions} recharges · {kwh} kWh · crédits {credit} (estimation)',
  'claims.reportMeasured':
    "{measured} recharges sur {total} mesurées par la borne; * = estimé d'après l'énergie de la batterie.",
  'claims.reportNote':
    "Rapport produit par l'app e-GMP Bluelink d'après les états de l'auto lus. Le programme fait le calcul officiel d'après les données de la borne.",
  'claims.remindersEnabled': 'Rappels de réclamation / conversion',
  'claims.month': 'Mois de réclamation / conversion',
  'claims.day.label': 'Jour de réclamation / conversion',
  'claims.reminderDays': 'Rappel',
  'claims.daysBefore': '{days} jours avant',
  'forecast.title': 'Prévision annuelle',
  'forecast.yearly':
    "Au rythme actuel : {credits} de crédits par année ({kwh} à domicile, d'après {days} jours d'historique).",
  'forecast.shift':
    "En faisant {share} % des recharges publiques à domicile : +{total} par année ({credits} de crédits + {savings} d'électricité moins chère).",
  'audit.title': 'Vérification des sessions (cette année)',
  'audit.summary':
    '{total} recharges à domicile : {missing} sans kWh de la borne, {inconsistent} incohérentes avec le pourcentage gagné.',
  'audit.inconsistentSession': '{date} : borne {charger}, rapport borne / batterie {ratio} (attendu de 0,95 à 1,35)',
  'audit.import': "Importer l'export CSV de la borne",
  'audit.importNothing': 'Aucune colonne de date et de kWh trouvée dans ce fichier.',
  'audit.importResult':
    '{rows} lignes de la borne : {matched} associées à une recharge, {unmatched} sans recharge correspondante.',
  'audit.enterChargerKwh': 'Saisir les kWh mesurés par la borne',
  'credits.compareTitle': 'Comparer les programmes de crédits (touchez pour modifier)',
  'credits.unknownRate': 'taux inconnu',
  'credits.current': 'actuel',
  'credits.compatible': 'compatible',
  'credits.fromSource': 'selon la source de taux',
  'credits.enterRate': 'Taux par kWh ($)',
  'credits.enterPromo': 'Promotion en cours',
  'credits.markCompatible': 'Compatible avec ma borne',
  'credits.markIncompatible': 'Non compatible avec ma borne',
  'credits.ratesUrl': 'Source de taux facultative (URL JSON)',
  'credits.betterTitle': 'Programme de crédits carbone',
  'credits.better': '{program} verse {rate} $/kWh, plus que votre programme actuel ({current} $/kWh).',
  'credits.promo': '{program} : {promo}',

  // Battery health
  'soh.title': 'Santé de la batterie',
  'soh.noData':
    "Pas encore assez de données : l'estimation demande des recharges à domicile ajoutant au moins 20 % avec les kWh mesurés par la borne (à saisir ou importer dans le journal / l'écran de rentabilité).",
  'soh.current': "État de santé estimé : {soh} ({capacity} sur {nominal} kWh), ±{spread}, d'après {count} recharges.",
  'soh.trend': 'Tendance : {trend} par année.',
  'soh.month': '{month} : {soh} ({samples} recharges)',
  'soh.note':
    "ESTIMATION, pas une mesure : le pourcentage de l'auto, le compteur de la borne et les pertes de recharge ajoutent chacun quelques % d'erreur. Seule la tendance sur de nombreuses recharges a du sens. Le test de batterie du concessionnaire fait foi pour une réclamation de garantie.",
  'soh.export': 'Exporter les estimations (CSV)',
  'soh.fileName': 'sante-batterie.csv',
  'soh.csv.capacity': 'Capacité estimée (kWh)',
  'soh.csv.soh': 'État de santé estimé (%)',
  'resale.export': 'Exporter le dossier de revente (HTML, impression en PDF)',
  'resale.withoutVin': 'Exporter sans NIV',
  'resale.withVin': 'Exporter avec NIV',
  'resale.vinOmitted': 'omis',
  'resale.privacyNote':
    'Même sans NIV, le dossier contient des renseignements sur l’auto, le kilométrage et l’entretien. Vérifiez-le avant de le partager.',
  'resale.fileName': 'dossier-revente.html',
  'resale.title': 'Dossier du véhicule - revente',
  'resale.car': '{car} · NIV {vin} · Odomètre {odometer} · Batterie nominale {capacity} kWh · Rapport du {date}',
  'resale.healthTitle': 'Santé de la batterie (estimation)',
  'resale.health': "État de santé estimé : {soh}, d'après {count} recharges. Tendance : {trend} par année.",
  'resale.noHealth':
    'Aucune estimation de la santé de la batterie disponible (pas assez de recharges mesurées par la borne).',
  'resale.month': 'Mois',
  'resale.soh': 'État de santé (estimation)',
  'resale.maintenanceTitle': 'Entretien (dernier entretien noté)',
  'resale.chargingTitle': 'Historique de recharge',
  'resale.charging':
    'Depuis le {since} : {sessions} recharges, {kwh} kWh, {fast} sur bornes rapides, niveau moyen en fin de recharge {avgEnd} %.',
  'resale.noCharging': 'Aucune recharge enregistrée.',
  'resale.note':
    "Rapport produit par l'app e-GMP Bluelink d'après les états de l'auto lus et les données saisies par le propriétaire. La santé de la batterie est une ESTIMATION (pourcentage de l'auto, compteur de la borne et pertes de recharge) : le test de batterie du concessionnaire fait foi. Les quantités d'énergie sont estimées d'après le pourcentage de la batterie.",
  'passport.title': 'Passeport de batterie MAD',
  'passport.summary': '{count} observation(s) chaînée(s). Aucun NIV, position, compte ou détail de trajet enregistré.',
  'passport.record': 'Enregistrer l’observation actuelle',
  'passport.verify': 'Vérifier l’intégrité',
  'passport.export': 'Exporter la preuve JSON anonyme',
  'passport.recorded': 'Observation ajoutée à la chaîne SHA-256 locale.',
  'passport.recordFailed':
    'Observation non ajoutée. Actualisez l’auto; l’heure et l’odomètre doivent suivre la dernière entrée.',
  'passport.valid': 'Intégrité valide : {count} observation(s). Tête : {hash}…',
  'passport.invalid': 'Intégrité brisée à l’observation {entry}. N’utilisez pas ce passeport comme preuve.',
  'passport.fileName': 'passeport-batterie-mad.json',

  // Anomaly detector
  'anomaly.title': "État inhabituel de l'auto",
  'anomaly.drain': "La batterie a perdu {drop} % en environ {hours} h à l'arrêt.",
  'anomaly.open': 'Une portière, le coffre, le capot ou une fenêtre est ouvert à {time}, une heure inhabituelle.',
  'anomaly.chargeStopped': "La recharge s'est arrêtée à {soc} % (cible {target} %) avant l'heure prévue.",

  // Sentinel
  'sentinel.title': 'Sentinelle',
  'sentinel.moved': "L'auto a roulé {km} alors que cet iPhone est resté près de sa position de stationnement.",
  'sentinel.unlocked': "L'auto est déverrouillée et cet iPhone est à {distance}.",
  'sentinel.doorOpen':
    'Le dernier état récent signale une porte ouverte alors que cet iPhone est éloigné. Vérifiez l’auto; la surveillance n’est pas continue.',

  // Eco-driving coach
  'eco.title': "Coach d'écoconduite",
  'eco.noData':
    "Pas encore assez de données : le coach a besoin du journal de recharge avec l'odomètre d'au moins deux recharges.",
  'eco.latest': 'Dernier trajet : {consumption} sur {distance} km.',
  'eco.compare': 'Dernier trajet : {consumption}, votre moyenne à température semblable : {usual} ({diff} %).',
  'eco.tip.preconditionPlugged':
    "Froid : préconditionnez l'auto pendant qu'elle est branchée, la chaleur vient alors du réseau et non de la batterie.",
  'eco.tip.seatHeating':
    "Utilisez le siège et le volant chauffants avec une température d'habitacle plus basse : ils consomment beaucoup moins que chauffer l'air.",
  'eco.tip.speed':
    "Consommation élevée : sur l'autoroute, rouler à 100 km/h plutôt qu'à 115 km/h économise environ 15 % d'énergie.",
  'eco.tip.smooth':
    "Accélérez en douceur et anticipez les arrêts pour récupérer plus d'énergie au freinage régénératif (i-PEDAL ou niveau 3).",
  'eco.tip.tires':
    'Un avertissement de pression des pneus est allumé : des pneus sous-gonflés augmentent la consommation, vérifiez la pression.',
  'eco.tip.regen':
    'Bonne consommation! Continuez à anticiper les arrêts pour profiter au maximum du freinage régénératif.',

  // V2L / camping battery guard
  'guard.title': 'Surveillance de la batterie',
  'guard.v2lStarted':
    "Surveillance V2L activée : batterie à {soc} %, alerte à {min} % (environ {range} d'autonomie pour repartir).",
  'guard.campingStarted':
    "Surveillance camping activée : batterie à {soc} %, alerte à {min} % (environ {range} d'autonomie pour repartir).",
  'guard.campingStatus': 'Camping : batterie à {soc} % ({used} % utilisés depuis le début).',
  'guard.campingMinimum':
    "Batterie à {soc} % : arrêtez maintenant la climatisation / le mode utilitaire pour garder environ {range} d'autonomie pour repartir.",
  'guard.stopped': 'Surveillance de la batterie arrêtée.',
  'guard.campingSafety':
    "Activez le mode utilitaire de l'auto pour garder la climatisation toute la nuit (une commande de climatisation à distance ne dure que 30 minutes). Vérifiez la prévision de la nuit, gardez une fenêtre légèrement ouverte pour l'air frais, et ne laissez jamais un enfant ou un animal seul dans l'auto.",
  'guard.none':
    'Aucune surveillance de la batterie en cours. Dites « mode V2L » ou « mode camping » pour en lancer une.',
  'guard.v2lStatus': 'V2L : batterie à {soc} % ({used} % utilisés depuis le début).',
  'guard.power': 'Puissance de décharge : {power} kW.',
  'guard.timeLeft': "À ce rythme, environ {hours} h avant d'atteindre {min} %.",
  'guard.noPaceYet': 'Pas encore assez de temps pour estimer le rythme.',
  'guard.warning': "Batterie à {soc} %, proche du minimum de {min} % (environ {range} d'autonomie).",
  'guard.v2lMinimum':
    "Batterie à {soc} % : arrêtez le V2L maintenant pour garder environ {range} d'autonomie pour repartir.",

  // AI copilot
  'copilot.title': 'Copilote IA',
  'copilot.ask': 'Votre question',
  'copilot.example': 'Est-ce que je peux aller à Québec demain avec -20 °C?',
  'copilot.noKey': 'Le copilote a besoin d’une clé API pour {provider} : ajoutez-la dans Réglages > Copilote IA.',
  'copilot.invalidKey': 'Le fournisseur choisi a refusé la clé API : vérifiez-la dans Réglages > Copilote IA.',
  'copilot.providerInvalid': 'Le fournisseur, le modèle ou l’endpoint HTTPS personnalisé est invalide.',
  'copilot.rateLimited': 'Le copilote est occupé, réessayez dans un instant.',
  'copilot.error': "Le copilote n'a pas pu répondre (erreur {code}).",
  'copilot.refused': 'Le copilote ne peut pas répondre à cette question.',
  'copilot.empty': "Le copilote n'a donné aucune réponse, essayez de reformuler.",
  'copilot.network': "Je n'ai pas pu joindre le copilote (réseau).",

  // Business mileage
  'mileage.title': "Kilométrage d'affaires",
  'mileage.business': 'affaires',
  'mileage.personal': 'personnel',
  'mileage.noPurpose': 'motif à préciser',
  'mileage.started': 'Trajet commencé ({category}) à {odometer} : {purpose}.',
  'mileage.ended': 'Trajet terminé : {distance} ({category}).',
  'mileage.noOpenTrip': "Aucun trajet en cours. Dites d'abord « début de trajet d'affaires ».",
  'mileage.totals': '{year} : {business} en affaires, {personal} en personnel ({share} % affaires).',
  'mileage.inProgress': 'en cours',
  'mileage.editTitle': 'Trajet',
  'mileage.markBusiness': "Trajet d'affaires",
  'mileage.markPersonal': 'Trajet personnel',
  'mileage.editPurpose': 'Motif',
  'mileage.editDestination': 'Destination',
  'mileage.exportBusiness': "Exporter les trajets d'affaires {year} (CSV)",
  'mileage.exportAll': 'Exporter tous les trajets {year} (CSV)',
  'mileage.fileName': 'kilometrage-{year}',
  'mileage.settings': 'Réglages du kilométrage',
  'mileage.settingsSubtitle':
    "Les trajets commencés pendant un événement de ces calendriers (ou dans les 2 heures avant) sont des trajets d'affaires, avec son titre et son lieu",
  'mileage.businessCalendars': "Calendriers d'affaires",
  'mileage.csv.date': 'Date',
  'mileage.csv.destination': 'Destination',
  'mileage.csv.purpose': 'Motif',
  'mileage.csv.distance': 'Distance ({unit})',
  'mileage.csv.odometerStart': 'Odomètre début',
  'mileage.csv.odometerEnd': 'Odomètre fin',
  'mileage.csv.category': 'Catégorie',

  // Simplified mode / spoken status
  'a11y.title': 'Mode simplifié',
  'a11y.status': "Annoncer l'état de l'auto",
  'a11y.lock': 'Verrouiller',
  'a11y.unlock': 'Déverrouiller',
  'a11y.warm': "Réchauffer l'auto",
  'a11y.cool': "Rafraîchir l'auto",
  'a11y.climateStop': 'Arrêter la climatisation',
  'a11y.chargeStart': 'Démarrer la recharge',
  'a11y.chargeStop': 'Arrêter la recharge',
  'a11y.confirmUnlock': "Déverrouiller l'auto?",
  'a11y.cancelled': 'Annulé.',
  'a11y.failed': "L'auto n'a pas confirmé la commande. Vérifiez son état avant de réessayer.",
  'a11y.busy': 'Un instant, une commande est en cours.',
  'a11y.sending': "Envoi en cours. L'auto peut prendre une minute à répondre.",
  'a11y.statusFailed': "L'état de l'auto n'a pas pu être obtenu. Veuillez réessayer.",
  'a11y.fullApp': "Ouvrir l'app complète",
  'a11y.settings': 'Réglages',
  'a11y.lockDone': "L'auto est verrouillée.",
  'a11y.unlockDone': "L'auto est déverrouillée.",
  'a11y.warmDone': "L'auto se réchauffe.",
  'a11y.coolDone': "L'auto se rafraîchit.",
  'a11y.climateStopDone': 'La climatisation est arrêtée.',
  'a11y.chargeStartDone': 'La recharge a démarré.',
  'a11y.chargeStopDone': 'La recharge est arrêtée.',
  'a11y.battery': "Batterie à {soc} pour cent, {range} {unit} d'autonomie.",
  'a11y.charging': "L'auto est en recharge.",
  'a11y.plugged': "L'auto est branchée.",
  'a11y.notPlugged': "L'auto n'est pas branchée.",
  'a11y.locked': 'Elle est verrouillée.',
  'a11y.unlocked': 'Elle est déverrouillée.',
  'a11y.climateOn': 'La climatisation est en marche.',
  'a11y.climateOff': 'La climatisation est arrêtée.',

  // Login / MFA
  'login.successTitle': 'Connexion réussie',
  'login.successMessage': 'Cet écran devrait se fermer tout seul. Sinon, fermez la fenêtre.',
  'login.incomplete': 'Impossible de terminer la connexion. Veuillez réessayer.',
  'mfa.codeSent': 'Code de vérification envoyé par {method}.',
  'mfa.enterCode': 'Valider le code',
  'mfa.sms': 'texto',
  'mfa.email': 'courriel',

  // Reset script
  'reset.prompt': 'Toucher ici pour réinitialiser tous les réglages?',
  'reset.confirmScriptName': 'Confirmez le nom du script à réinitialiser',
  'reset.reset': 'Réinitialiser',

  // Siri / Shortcuts responses - written to be spoken aloud
  'siri.unsupported': "Vous m'avez demandé « {request} », mais je ne prends pas en charge cette commande.",
  'siri.yourCar': 'votre {model}',
  'siri.status.battery': "La batterie de {car} est à {soc} % et l'auto est {lockState}",
  'siri.status.locked': 'verrouillée',
  'siri.status.unlocked': 'déverrouillée',
  'siri.status.climateOn': ', et la climatisation est en marche',
  'siri.status.charging': ". De plus, l'auto se recharge à {power} kW et la recharge sera terminée vers {time}",
  'siri.status.pluggedIn': ". De plus, l'auto est branchée à une borne.",
  'siri.status.lastSeen': '. Ces données ont été reçues de {car} le {date}.',
  'siri.remote.notSent':
    "J'ai envoyé une demande d'état à distance, mais la commande ne semble pas être partie. Veuillez réessayer.",
  'siri.remote.sent':
    "J'ai envoyé une demande d'état à distance. Redemandez-moi l'état dans 30 secondes et j'aurai votre réponse.",
  'siri.warm': "J'ai envoyé une demande de préchauffage pour {car}.",
  'siri.cool': "J'ai envoyé une demande de rafraîchissement pour {car}.",
  'siri.climateOff': "J'ai envoyé une demande d'arrêt de la climatisation pour {car}.",
  'siri.customClimate': "J'ai envoyé une demande pour activer la climatisation {name} sur {car}.",
  'siri.lock': "J'ai envoyé une demande de verrouillage pour {car}.",
  'siri.unlock': "J'ai envoyé une demande de déverrouillage pour {car}.",
  'siri.startCharge': "J'ai envoyé une demande pour démarrer la recharge de {car}.",
  'siri.stopCharge': "J'ai envoyé une demande pour arrêter la recharge de {car}.",
  'siri.chargeLimit': "J'ai envoyé une demande pour appliquer la limite de recharge {name} à {car}.",
  'siri.storm': "J'ai envoyé une demande pour lancer le mode tempête sur {car} pendant {minutes} minutes.",
  'siri.unlock.confirmPrompt':
    'Pour confirmer le déverrouillage de {car}, dites « confirme » dans la prochaine minute.',
  'siri.confirm.nothingPending': "Il n'y a rien à confirmer. Demandez-moi d'abord de déverrouiller l'auto.",
  'siri.confirm.cancelled': "D'accord, j'ai annulé la demande de déverrouillage.",
  // Noms des langues : affichés dans le menu, toujours dans la langue propre de chacune (comme en anglais)
  'language.en': 'English',
  'language.fr': 'Français',
}

export default fr
