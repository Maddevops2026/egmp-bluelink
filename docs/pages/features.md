---
title: App Features
layout: home
nav_order: 3
---

# Bluelink Scriptable feature set
{: .fs-9 }

The app is designed to perform a subset of the main Hyundai / Kia app, but the subset that makes up for 99% of your normal usage. 
{: .fs-6 .fw-300 }


The app is driven through the main widget, which can sit on either your lockscreen or homescreen - clicking on the widget opens the app automatically, swiping away closes it. The widget automatically updates the data displayed regularly, attempting to balance freshness of data while limiting the amount of remote connections to the car.
{: .fs-5 .fw-300 }

[Multiple widget sizes are available](./widgets.md), data displayed varies based on the size available, but common items include:
{: .fs-5 .fw-300 }

- Current battery state of charge
- Icons to indicate charging, or charger connected
- If charging, day/time charging will complete and the power level the car is charging at
- Last date/time the car was queried for its current state
{: .fs-4 .fw-300 }

Using the main app and through the [IOS Control Center](./control-center.md) you can:
{: .fs-5 .fw-300 }

- Lock and Unlock the car
- Pre warm/cool the car or use your own preset climate configurations
- Start and Stop charging of the car
- Change charge limits using your own pre-defined charge limit configurations
{: .fs-5 .fw-300 }

The app also supports the use of [Siri Shortcuts](./siri.md), allowing you to ask siri to ***"get the status of the car"***, or ***"start warming the car"***. See the Siri Shortcuts section for more info.
{: .fs-5 .fw-300 }

----

## Charging Log

The app can record each charging session from the car statuses it reads (widget refreshes, app, Siri): start and end, battery percentage, energy added, estimated cost, maximum power (AC / DC), outdoor temperature, odometer and location. Open it from the "Charging Log" row of the app. The log shows totals, the winter effect (consumption between charges in kWh/100 km and estimated range at 100 %, by outdoor temperature) and the recent sessions, and exports to CSV through the Files app.
{: .fs-5 .fw-300 }

Turn it on in the log settings, with your usable battery capacity and rates (home / AC and public fast charging, per kWh). Energy is estimated from the battery percentage gained, so it is the energy stored in the battery: what the charger delivered is a little higher (charging losses). Statuses are read every so often, so times are approximate.
{: .fs-5 .fw-300 }

### Journal de recharge

L'app peut enregistrer chaque session de recharge d'après les états de l'auto qu'elle lit (widget, app, Siri) : début et fin, pourcentage de batterie, énergie ajoutée, coût estimé, puissance maximale (CA / CC), température extérieure, odomètre et position. Ouvrez-le depuis la ligne « Journal de recharge » de l'app. Le journal affiche les totaux, l'effet de l'hiver (consommation entre deux recharges en kWh/100 km et autonomie estimée à 100 %, selon la température extérieure) et les recharges récentes, et s'exporte en CSV par l'app Fichiers.
{: .fs-5 .fw-300 }

Activez-le dans les réglages du journal, avec la capacité utile de votre batterie et vos tarifs (domicile / CA et bornes rapides publiques, par kWh). L'énergie est estimée d'après le pourcentage gagné : c'est l'énergie stockée dans la batterie, celle fournie par la borne est un peu plus élevée (pertes de recharge). Les états étant lus de temps en temps, les heures sont approximatives.
{: .fs-5 .fw-300 }

### Public charger comparison / Comparateur de bornes

The charging log groups public sessions (fast charging, or any session with an amount paid) per charger location, named with the iOS reverse geocoding (tap to rename). For each charger: number of sessions, cost per kWh (from the amounts you entered, otherwise estimated from your rate), average power (energy / duration, approximate) and maximum power, most used chargers first. Tap a session to enter the amount actually paid: it then replaces the estimate everywhere.
{: .fs-5 .fw-300 }

Le journal regroupe les recharges publiques (bornes rapides, ou toute recharge avec un montant payé) par emplacement de borne, nommée par le géocodage inverse d'iOS (touchez pour renommer). Pour chaque borne : nombre de recharges, coût au kWh (d'après les montants saisis, sinon estimé selon votre tarif), puissance moyenne (énergie / durée, approximative) et puissance maximale, les bornes les plus utilisées en premier. Touchez une recharge pour saisir le montant réellement payé : il remplace alors l'estimation partout.
{: .fs-5 .fw-300 }

### Monthly report / Bilan mensuel

With the charging log on, the log screen shows a report for each month: distance driven (from the odometer, read on every status), energy charged, charging cost and savings compared with a gasoline car (price and consumption in the log settings: L/100 km and price per litre, or mpg and price per gallon). Siri: "monthly report". Optionally, a notification sends last month's report at the start of each month.
{: .fs-5 .fw-300 }

Avec le journal de recharge activé, l'écran du journal affiche un bilan pour chaque mois : distance parcourue (d'après l'odomètre, lu à chaque état), énergie rechargée, coût des recharges et économie par rapport à une auto à essence (prix et consommation dans les réglages du journal). Siri : « bilan du mois ». En option, une notification envoie le bilan du mois précédent au début de chaque mois.
{: .fs-5 .fw-300 }

## Trip Planner (Québec)

The "Plan a Trip" row of the app (or Siri "trip to Québec") plans a trip from the car position to a city or address. The route comes from the public OSRM server (OpenStreetMap), the destination from the Open-Meteo geocoding (cities) or OpenStreetMap Nominatim (addresses). When the range is not enough, the app suggests Circuit électrique fast chargers (open data, refreshed weekly) within 5 km of the route, preferring the most powerful ones, and assumes a charge to 80 % at each stop. A 15 % range reserve is kept (25 % when it is cold). "Open in Maps" starts Apple Plans directions to the first stop (or the destination). FLO and other networks do not publish open data, so they are not included. This is an estimate: the car's own navigation (which also preconditions the battery on the way to a charger) remains the reference.
{: .fs-5 .fw-300 }

### Planificateur de trajet (Québec)

La ligne « Planifier un trajet » de l'app (ou Siri « trajet vers Québec ») planifie un trajet de la position de l'auto vers une ville ou une adresse. L'itinéraire vient du serveur public OSRM (OpenStreetMap), la destination du géocodage d'Open-Meteo (villes) ou de Nominatim d'OpenStreetMap (adresses). Si l'autonomie ne suffit pas, l'app propose des bornes rapides du Circuit électrique (données ouvertes, mises à jour chaque semaine) à moins de 5 km du trajet, en privilégiant les plus puissantes, et suppose une recharge jusqu'à 80 % à chaque arrêt. Une réserve d'autonomie de 15 % est gardée (25 % par temps froid). « Ouvrir dans Plans » lance l'itinéraire Plans vers le premier arrêt (ou la destination). FLO et les autres réseaux ne publient pas de données ouvertes : ils ne sont donc pas inclus. Il s'agit d'une estimation : la navigation de l'auto (qui préconditionne aussi la batterie en route vers une borne) reste la référence.
{: .fs-5 .fw-300 }

### Route comparison / Comparaison des trajets

The app compares up to three OSRM routes when alternatives are available, including estimated driving and charging time, stops and published stop pricing where available. It does not calculate a total cost, tolls or live traffic. The same departure-area weather is used for every route; stale vehicle data or unavailable weather is flagged. Apple Maps can choose a different route, so verify it before leaving. Arrival sharing requires a complete plan, recent vehicle status and sufficient charger data for a time estimate.

L’app compare jusqu’à trois trajets OSRM lorsque des variantes sont disponibles : durée estimée de conduite et de recharge, arrêts et tarifs publiés aux bornes lorsqu’ils sont disponibles. Elle ne calcule pas le coût total, les péages ni la circulation en direct. La même météo près du départ est utilisée pour tous les trajets; les données de l’auto périmées et la météo indisponible sont signalées. Plans d’Apple peut choisir un autre trajet : vérifiez-le avant de partir. Le partage d’une heure d’arrivée exige un plan complet, un état récent et suffisamment de données sur les bornes pour estimer la durée.
{: .fs-5 .fw-300 }

### Battery preconditioning before a fast charger / Préchauffage de la batterie avant une borne rapide

The Bluelink API reports whether the battery is preconditioning but has no remote command to start it. The car preconditions the battery itself when its own navigation goes to a fast charger, or from the EV menu. So when a trip plan has charging stops, "Leave now" schedules a reminder before each stop (30 minutes before when it is cold, 20 otherwise, including an estimate of the charging time at the previous stops) and opens the directions to the first stop.
{: .fs-5 .fw-300 }

L'API Bluelink indique si la batterie se préconditionne, mais n'offre aucune commande à distance pour le lancer. L'auto préconditionne la batterie elle-même quand sa navigation se dirige vers une borne rapide, ou depuis le menu VÉ. Quand un plan de trajet comporte des arrêts de recharge, « Partir maintenant » programme donc un rappel avant chaque arrêt (30 minutes avant par temps froid, 20 sinon, en tenant compte d'une estimation du temps de recharge aux arrêts précédents) et ouvre l'itinéraire vers le premier arrêt.
{: .fs-5 .fw-300 }

## Maintenance Reminders

The "Maintenance" row of the app tracks tire rotation (12,000 km by default), cabin air filter and brake inspection (24,000 km or 12 months) from the real odometer read by the app. Tap an item once it is done to record the odometer and date; a notification comes when it is due again. Set the intervals from your owner manual in the maintenance settings. Optional Québec winter tire reminders: winter tires are mandatory from December 1 to March 15 ([Québec.ca](https://www.quebec.ca/transports/conduire-en-hiver/pneus-hiver)); reminders come in November (install) and mid-April (removal, a few weeks after March 15 as the government recommends). Siri: "maintenance".
{: .fs-5 .fw-300 }

### Rappels d'entretien

La ligne « Entretien » de l'app suit la permutation des pneus (12 000 km par défaut), le filtre à air de l'habitacle et l'inspection des freins (24 000 km ou 12 mois) d'après le vrai kilométrage lu par l'app. Touchez un entretien une fois fait pour noter l'odomètre et la date : une notification arrive quand il est de nouveau dû. Réglez les intervalles selon votre manuel du propriétaire dans les réglages d'entretien. En option, rappels des pneus d'hiver au Québec : ils sont obligatoires du 1er décembre au 15 mars ([Québec.ca](https://www.quebec.ca/transports/conduire-en-hiver/pneus-hiver)) ; les rappels arrivent en novembre (pose) et à la mi-avril (retrait, quelques semaines après le 15 mars comme le recommande le gouvernement). Siri : « entretien ».
{: .fs-5 .fw-300 }

## Parking Reminder

The "Parking" row of the app saves the parking position (iPhone position; the "parked" Shortcuts command does the same, see the walk away automation), opens Apple Plans walking directions back to the car, and starts a parking meter timer: a notification comes a few minutes before it expires (10 by default, Settings > Parking and Walk Away Check) and when it expires. Without a saved position, the last Bluelink location is used. Siri: "where is my car", "parking meter 2 hours".
{: .fs-5 .fw-300 }

### Rappel de stationnement

La ligne « Stationnement » de l'app enregistre la position de stationnement (position de l'iPhone ; la commande Raccourcis « stationné » fait de même, voir l'automatisation de vérification en s'éloignant), ouvre l'itinéraire à pied dans Plans pour retourner à l'auto et lance un minuteur de parcomètre : une notification arrive quelques minutes avant l'expiration (10 par défaut, Réglages > Stationnement et éloignement) puis à l'expiration. Sans position enregistrée, la dernière position Bluelink est utilisée. Siri : « où est l'auto? », « parcomètre 2 heures ».
{: .fs-5 .fw-300 }

## Home Charger Profitability and Carbon Credits (Québec)

In Québec, home charging on an eligible connected charger generates carbon credits under the federal Clean Fuel Regulations, paid back to owners by programs on the [Québec government list](https://cdn-contenu.quebec.ca/cdn-contenu/environnement/vehicules-electriques/recharge/liste-entreprises-incitatifs-reglement-combustibles-propre-en.pdf) (Roulez Électrique, TechnoVÉ, Grizzl-E, SWTCH, ChargeLab, Pion Power). As of October 2026, [Roulez Électrique](https://roulezelectrique.club/) pays 13 to 18 points per kWh depending on the charger (1 point = 1 ¢), converted once a year and not guaranteed; the other programs do not publish their rates. The "Charger Profitability" row of the app (with the charging log on) estimates the credits from the kWh measured by the charger (or the battery energy plus charging losses when unknown), the net cost per charge (electricity minus credit), the yearly credits, and compares home and public charging. The app never claims credits: it estimates, compares and advises. The home charger purchase subsidy is separate: Écorecharge, $600 for an eligible connected level 2 charger ([Québec.ca](https://www.quebec.ca/transports/transport-electrique/aide-financiere-ecorecharge/a-propos-programme-ecorecharge)).
{: .fs-5 .fw-300 }

### Rentabilité de la borne et crédits carbone (Québec)

Au Québec, la recharge à domicile sur une borne connectée admissible génère des crédits carbone (Règlement fédéral sur les combustibles propres), reversés aux propriétaires par les programmes de la [liste du gouvernement du Québec](https://cdn-contenu.quebec.ca/cdn-contenu/environnement/vehicules-electriques/recharge/liste-entreprises-incitatifs-reglement-combustibles-propre-en.pdf) (Roulez Électrique, TechnoVÉ, Grizzl-E, SWTCH, ChargeLab, Pion Power). En octobre 2026, [Roulez Électrique](https://roulezelectrique.club/) verse de 13 à 18 points par kWh selon la borne (1 point = 1 ¢), convertis une fois par année et sans garantie ; les autres programmes ne publient pas leurs taux. La ligne « Rentabilité de la borne » de l'app (avec le journal de recharge activé) estime les crédits d'après les kWh mesurés par la borne (ou l'énergie de la batterie plus les pertes de recharge si on ne les connaît pas), le coût net de chaque recharge (électricité moins crédit), les crédits de l'année, et compare la recharge à domicile et en public. L'app ne réclame jamais les crédits : elle estime, compare et conseille. La subvention à l'achat de la borne est distincte : Écorecharge, 600 $ pour une borne connectée de niveau 2 admissible ([Québec.ca](https://www.quebec.ca/transports/transport-electrique/aide-financiere-ecorecharge/a-propos-programme-ecorecharge)).
{: .fs-5 .fw-300 }

### Credit program comparison / Comparateur de programmes de crédits

The profitability screen lists the credit programs with their rates: the published preset (Roulez Électrique), an optional rates source (JSON list at a URL you set, refreshed weekly) and what you enter (tap a program: rate, current promotion, works with my charger). A notification tells you once when a program compatible with your charger pays more than yours, or announces a promotion.
{: .fs-5 .fw-300 }

L'écran de rentabilité liste les programmes de crédits avec leurs taux : le taux publié (Roulez Électrique), une source de taux facultative (liste JSON à l'URL de votre choix, mise à jour chaque semaine) et ce que vous saisissez (touchez un programme : taux, promotion en cours, compatible avec ma borne). Une notification vous avertit une fois quand un programme compatible avec votre borne paie plus que le vôtre, ou annonce une promotion.
{: .fs-5 .fw-300 }

### Gain forecast / Prévision des gains

The profitability screen projects your yearly credits from your charging habits (home charging per day over the history, at least 30 days), and simulates the extra yearly gain if 25 %, 50 % or 100 % of your public charging moved home: extra credits plus the cheaper home electricity (charging losses included).
{: .fs-5 .fw-300 }

L'écran de rentabilité projette vos crédits annuels d'après vos habitudes (recharge à domicile par jour sur l'historique, au moins 30 jours), et simule le gain annuel supplémentaire si 25 %, 50 % ou 100 % de vos recharges publiques se faisaient à domicile : crédits en plus et électricité à domicile moins chère (pertes de recharge comprises).
{: .fs-5 .fw-300 }

### Session cross-check / Vérification croisée des sessions

Credits are paid from the kWh measured by the charger. Enter them per home session (tap a session in the charging log) or import the CSV export of your charger app (date and kWh columns are detected, comma or semicolon separated, each row matched with the Bluelink session that started within 3 hours). Before a claim, the profitability screen flags the home sessions without charger kWh, the ones whose charger / battery energy ratio is outside 0.95 to 1.35 (a charger normally delivers about 10 % more than the battery stores), and the charger rows without a matching session.
{: .fs-5 .fw-300 }

Les crédits sont versés d'après les kWh mesurés par la borne. Saisissez-les pour chaque recharge à domicile (touchez une recharge dans le journal) ou importez l'export CSV de l'app de votre borne (colonnes de date et de kWh détectées, séparateur virgule ou point-virgule, chaque ligne associée à la recharge Bluelink commencée à 3 heures près). Avant une réclamation, l'écran de rentabilité signale les recharges à domicile sans kWh de la borne, celles dont le rapport borne / batterie sort de 0,95 à 1,35 (une borne fournit normalement environ 10 % de plus que ce que la batterie stocke) et les lignes de la borne sans recharge correspondante.
{: .fs-5 .fw-300 }

### Charger return on investment / Rentabilité de la borne

Enter the charger purchase and installation costs, the subsidy received (Écorecharge: $600) and the installation date in the carbon credit settings. The profitability screen then shows the net cost, what the charger has brought since its installation (carbon credits plus the savings vs public charging: public cost of the same energy minus the home electricity) and the estimated payback date at the current pace.
{: .fs-5 .fw-300 }

Saisissez dans les réglages des crédits carbone le prix d'achat et le coût d'installation de la borne, la subvention reçue (Écorecharge : 600 $) et la date d'installation. L'écran de rentabilité affiche alors le coût net, ce que la borne a rapporté depuis son installation (crédits carbone et économies par rapport aux bornes publiques : coût public de la même énergie moins l'électricité à domicile) et la date de remboursement estimée au rythme actuel.
{: .fs-5 .fw-300 }

### Claim calendar / Calendrier des réclamations

Set the claim / conversion date of your program in the carbon credit settings (Roulez Électrique converts points once a year, around September: September 1 by default). Reminders are scheduled some days before (14 by default) and on the day, suggesting to run the session cross-check first. The profitability screen exports the home charging history of the current or previous year as CSV, or as a printable HTML report: open it, then share > print > save as PDF (Scriptable cannot create PDF files itself).
{: .fs-5 .fw-300 }

Réglez la date de réclamation / conversion de votre programme dans les réglages des crédits carbone (Roulez Électrique convertit les points une fois par année, vers septembre : 1er septembre par défaut). Des rappels sont programmés quelques jours avant (14 par défaut) et le jour même, en suggérant de faire d'abord la vérification croisée des sessions. L'écran de rentabilité exporte l'historique de la recharge à domicile de l'année en cours ou de l'année précédente en CSV, ou en rapport HTML imprimable : ouvrez-le, puis Partager > Imprimer > Enregistrer en PDF (Scriptable ne peut pas créer de PDF lui-même).
{: .fs-5 .fw-300 }

## Battery Health (estimate) / Santé de la batterie (estimation)

The "Battery Health" row estimates the usable capacity from home sessions adding at least 20 % whose kWh were measured by the charger: charger kWh × 0.9 (charging losses) / percent gained. It shows the estimated state of health with its spread, the yearly trend, a monthly chart and a CSV export for a warranty file. It is an estimate, not a measurement: only the trend over many sessions is meaningful, and the dealer battery test remains the reference.
{: .fs-5 .fw-300 }

La ligne « Santé de la batterie » estime la capacité utile d'après les recharges à domicile ajoutant au moins 20 % dont les kWh ont été mesurés par la borne : kWh de la borne × 0,9 (pertes de recharge) / pourcentage gagné. Elle affiche l'état de santé estimé avec sa marge, la tendance annuelle, un graphique mensuel et un export CSV pour un dossier de garantie. C'est une estimation, pas une mesure : seule la tendance sur de nombreuses recharges a du sens, et le test de batterie du concessionnaire fait foi.
{: .fs-5 .fw-300 }

### Resale file / Dossier de revente

Choose an export with or without the VIN. Omitting it does not anonymize the remaining vehicle, mileage and maintenance information; review the file before sharing it.

Choisissez un export avec ou sans NIV. L’omission du NIV n’anonymise pas les renseignements restants sur l’auto, le kilométrage et l’entretien; vérifiez le dossier avant de le partager.
{: .fs-5 .fw-300 }

From the battery health screen, "Export the resale file" creates a printable HTML report (open it, then share > print > save as PDF): car, VIN and odometer, estimated battery health with its monthly history, last recorded maintenance, and a charging history summary (sessions, kWh, share of DC fast charging, average end-of-charge level). Estimated data are clearly labelled.
{: .fs-5 .fw-300 }

Depuis l'écran de santé de la batterie, « Exporter le dossier de revente » crée un rapport HTML imprimable (ouvrez-le, puis Partager > Imprimer > Enregistrer en PDF) : auto, NIV et odomètre, santé estimée de la batterie avec son historique mensuel, derniers entretiens notés, et résumé de l'historique de recharge (recharges, kWh, part de recharge rapide, niveau moyen en fin de recharge). Les données estimées sont clairement indiquées.

### MAD Battery Passport / Passeport de batterie MAD

From the battery health screen, MAD Battery Passport records an anonymous observation containing only time, odometer, battery percentage, displayed range and the optional estimated state of health. Each entry includes the SHA-256 hash of its fixed content and the hash of the previous entry. Editing, reordering or removing an entry inside the chain breaks verification. The anonymous JSON export excludes VIN, position, account and trip details. Keep a previous exported head hash if you need to detect removal from the end. This proves only that the exported chain has not changed since it was built; it does not prove who created it, that the original Bluelink readings were accurate, or replace a dealer battery test.

Depuis l’écran de santé de la batterie, le Passeport de batterie MAD enregistre une observation anonyme contenant seulement l’heure, l’odomètre, le pourcentage de batterie, l’autonomie affichée et l’état de santé estimé facultatif. Chaque entrée contient l’empreinte SHA-256 de son contenu fixe et celle de l’entrée précédente. Modifier, réordonner ou retirer une entrée à l’intérieur de la chaîne brise la vérification. L’export JSON anonyme exclut le NIV, la position, le compte et les détails de trajets. Conservez l’empreinte de tête d’un export précédent pour détecter un retrait à la fin. Cette chaîne prouve seulement que l’export n’a pas changé depuis sa création; elle ne prouve pas l’identité de son auteur, l’exactitude des données Bluelink et ne remplace pas le test de batterie d’un concessionnaire.
{: .fs-5 .fw-300 }

## Anomaly Detector / Détecteur d'anomalies

**Sentinel / Sentinelle.** When enabled in the walk-away settings, Sentinel also alerts once per open-close cycle if a recent vehicle status reports an open door while the phone is away. It does not request an extra vehicle update; supported warning data, a known distance, iOS execution and fresh Bluelink status are required. Monitoring is not continuous.

Lorsque la sentinelle est activée dans les réglages d’éloignement, elle avertit aussi une fois par cycle d’ouverture-fermeture si un état récent signale une porte ouverte alors que le téléphone est éloigné. Elle ne demande pas d’actualisation supplémentaire : les avertissements doivent être pris en charge, la distance connue, iOS doit exécuter l’app et l’état Bluelink doit être récent. La surveillance n’est pas continue.
{: .fs-5 .fw-300 }

Optional (Settings > Anomaly Detector): each new car status is compared with the previous one and with your habits. You get one notification per event when the battery drops by at least 3 % (adjustable) while parked (odometer unchanged, not charging, over at least 6 hours), when a door, the trunk, the hood or a window is open during quiet hours (22 h to 6 h by default) unless that hour is usual for you, or when charging stops more than 10 % below its target and before the expected end without a stop requested by the app or Siri. Each kind of alert can be turned off.
{: .fs-5 .fw-300 }

En option (Réglages > Détecteur d'anomalies) : chaque nouvel état de l'auto est comparé au précédent et à vos habitudes. Vous recevez une notification par événement quand la batterie perd au moins 3 % (réglable) à l'arrêt (odomètre inchangé, pas de recharge, sur au moins 6 heures), quand une portière, le coffre, le capot ou une fenêtre est ouvert pendant les heures calmes (22 h à 6 h par défaut) sauf si c'est une habitude à cette heure, ou quand la recharge s'arrête plus de 10 % sous sa cible et avant l'heure prévue sans arrêt demandé par l'app ou Siri. Chaque type d'alerte peut être désactivé.
{: .fs-5 .fw-300 }

## Eco-Driving Coach / Coach d'écoconduite

The Bluelink trip history is not mapped in this app, so the coach (charging log screen, Siri "driving tips") uses your own data: the consumption between two charges, compared with your usual consumption at a similar outdoor temperature, then concrete tips for the conditions (preconditioning while plugged in and heated seats in the cold, highway speed and smooth driving when consumption is high, tire pressure warning).
{: .fs-5 .fw-300 }

L'historique des trajets de Bluelink n'est pas lu par l'app : le coach (écran du journal de recharge, Siri « conseils de conduite ») utilise donc vos propres données. Il compare la consommation entre deux recharges à votre consommation habituelle à température semblable, puis donne des conseils concrets selon les conditions (préconditionner branché et sièges chauffants par temps froid, vitesse sur l'autoroute et conduite en douceur si la consommation est élevée, avertissement de pression des pneus).
{: .fs-5 .fw-300 }

## V2L Battery Guard / Surveillance V2L

The full app also offers a V2L outage simulator: enter continuous appliance watts separated by `+` and a battery reserve. It estimates runtime using the configured battery capacity and 90% efficiency, only with vehicle data at most one hour old. It does not check appliance startup demand, vehicle power or cutoff limits, battery degradation or temperature, and is not suitable for life-critical equipment. No command or continuous monitoring is performed.

MAD PowerShare extends that simulation for voluntary mutual aid: enter the requested duration, return distance and expected consumption. It subtracts both the chosen reserve and estimated return energy before showing the maximum shareable kWh and hours, and clearly rejects a request above that budget. The result stays local, read-only and is not proof that the vehicle, adapter or appliances are compatible.

L’app complète propose aussi un simulateur de panne V2L : entrez les watts continus des appareils séparés par `+` et une réserve. La durée utilise la capacité configurée et un rendement de 90 %, seulement avec des données d’auto datant d’au plus une heure. Le simulateur ne vérifie pas la puissance de démarrage, les limites ou le seuil de coupure du véhicule, la dégradation ni la température; ne l’utilisez pas pour de l’équipement vital. Aucune commande ni surveillance continue.

MAD PowerShare prolonge cette simulation pour l’entraide volontaire : entrez la durée demandée, la distance de retour et la consommation prévue. Il soustrait la réserve choisie et l’énergie estimée du retour avant d’afficher le maximum partageable en kWh et en heures, puis refuse clairement une demande qui dépasse ce budget. Le résultat reste local, en lecture seule, et ne prouve pas la compatibilité de l’auto, de l’adaptateur ou des appareils.

While powering external devices (V2L), the app watches the battery on each status read and alerts 5 % above, then at, a minimum level kept to drive away (30 % by default, Settings > V2L and Camping), with the remaining range. The guard starts automatically when Bluelink reports a battery discharge (Canada status), or with Siri "V2L mode", which also gives its status (level, discharge power, time left at the current pace). The widget asks iOS to refresh every 15 minutes while it runs; plugging the car back in stops it. No remote status request is sent, so the data freshness depends on what the car reports during V2L.
{: .fs-5 .fw-300 }

Pendant l'alimentation d'appareils externes (V2L), l'app surveille la batterie à chaque état lu et avertit 5 % au-dessus, puis au niveau minimum gardé pour repartir (30 % par défaut, Réglages > V2L et camping), avec l'autonomie restante. La surveillance démarre automatiquement quand Bluelink indique une décharge de la batterie (état Canada), ou avec Siri « mode V2L », qui donne aussi son état (niveau, puissance de décharge, temps restant au rythme actuel). Le widget demande à iOS de se rafraîchir toutes les 15 minutes pendant la surveillance ; rebrancher l'auto l'arrête. Aucune demande d'état à distance n'est envoyée : la fraîcheur des données dépend de ce que l'auto transmet pendant le V2L.
{: .fs-5 .fw-300 }

### Camping mode / Mode camping

Bluelink can only run the climate 30 minutes per remote command (and each command wakes the car), so keeping a stable temperature all night relies on the car's own utility mode. Siri "camping mode" starts the battery guard with the camping minimum (25 % by default): an alert asks you to turn off the climate / utility mode when it is reached, keeping range to drive away, and the response reminds the safety rules.
{: .fs-5 .fw-300 }

Bluelink ne peut faire fonctionner la climatisation que 30 minutes par commande à distance (et chaque commande réveille l'auto) : garder une température stable toute la nuit passe donc par le mode utilitaire de l'auto. Siri « mode camping » lance la surveillance de la batterie avec le minimum du camping (25 % par défaut) : une alerte vous demande d'arrêter la climatisation / le mode utilitaire quand il est atteint, pour garder de l'autonomie pour repartir, et la réponse rappelle les consignes de sécurité.
{: .fs-5 .fw-300 }

## Decision replay, charger backup and shared schedule / Rejeu, borne de rechange et horaire partagé

The departure-energy result offers an optional locally stored decision trace. After a second confirmation it saves, in the iPhone Keychain, only the range/charging calculation inputs and original output: timestamps, distance unit and distance, battery, range, charge target, capacity and charger power. It excludes VIN, account, location, calendar title and weather; remaining values may still be sensitive. The black box displays those inputs, model assumptions and recorded result, then reruns the current calculation on the saved inputs and flags differences. It does not replay weather, calendar selection or other recommendations. At most 20 records are retained, with oldest removed on the next save; delete locally or preview JSON before voluntarily sharing it. Shared copies cannot be recalled. Corrupt records are not overwritten and may be explicitly deleted.

From a planned trip with charging stops, select “Simulate unavailable charger” and pick a site to exclude from a fresh alternative-route calculation. The comparison includes the original and the alternatives and indicates incomplete plans. The new calculation starts from the cached vehicle position or the phone, **not from the failed charger**. It may contact the routing, weather and public charger services and share location with those services as in the existing planner. Exclusion is by exact site coordinates. Charger availability, compatibility and actual road detours to each charger are not verified; route distances are not the complete detour distance. Nothing is reserved, navigated to or commanded automatically; the existing planner’s assumptions still apply.

The shared-charger schedule accepts one to five manually entered vehicles as `name/capacity-kWh/current-%/target-%/car-limit-kW/departure-hours`, separated by semicolons, and a shared charger power. All vehicles are assumed present now; the schedule uses earliest departure first, charging one at a time with the lesser of charger and vehicle power and a fixed 90% efficiency. A vehicle already at target needs no slot. Starting and finishing times are offsets from now; late targets are flagged. This is not an optimality guarantee or a check that a different schedule could not work. Actual charging taper, other household loads, connection changes, battery limits and interruptions are not modeled. It stores nothing and does not control or reserve the charger.

Le bilan énergie permet d’enregistrer volontairement une trace locale après une deuxième confirmation. Dans le trousseau de l’iPhone, elle conserve seulement les entrées et le résultat original du calcul d’autonomie et de recharge : heures, unité et distance, batterie, autonomie, cible de recharge, capacité et puissance de borne. Elle exclut NIV, compte, position, titre de calendrier et météo; les autres valeurs peuvent rester sensibles. La boîte noire affiche les entrées, hypothèses et résultat enregistré, rejoue le calcul actuel avec les données sauvegardées et signale les différences. Elle ne rejoue ni météo, ni choix de calendrier, ni autres conseils. Maximum 20 traces : la plus ancienne est retirée à l’enregistrement suivant. Effacement local ou partage JSON volontaire après aperçu; les copies partagées ne peuvent pas être rappelées. Les données corrompues ne sont pas écrasées et peuvent être effacées explicitement.

Dans un trajet comprenant des arrêts, choisissez « Simuler une borne indisponible », puis le site à exclure d’un nouveau calcul des trajets de rechange. La comparaison montre le plan original et les variantes, y compris les plans incomplets. Le nouveau calcul part de la position de l’auto en cache ou du téléphone, **pas de la borne en panne**. Comme le planificateur existant, il peut communiquer position et requêtes aux services de trajet, météo et bornes publiques. L’exclusion utilise les coordonnées exactes du site. La disponibilité, la compatibilité et les détours routiers réels vers les bornes ne sont pas vérifiés; la distance du parcours n’inclut pas le détour complet. Aucune réservation, navigation ni commande automatique; les hypothèses du planificateur existant demeurent.

L’horaire de borne partagée accepte de une à cinq autos saisies au format `nom/capacité-kWh/batterie-%/cible-%/limite-auto-kW/départ-heures`, séparées par des points-virgules, ainsi que la puissance de la borne. Toutes les autos sont supposées présentes maintenant; l’ordre privilégie le départ le plus proche, une auto à la fois, avec la plus petite puissance entre borne et auto et un rendement fixe de 90 %. Une auto déjà à la cible n’occupe aucun créneau. Les heures de début et fin sont calculées à partir de maintenant; les retards sont signalés. Rien ne garantit l’optimalité ni qu’un autre horaire ne pourrait pas fonctionner. Ralentissement de recharge, autres charges domestiques, branchements, limites et interruptions ne sont pas modélisés. Rien n’est sauvegardé, réservé ou commandé.

## Resilience, charging discrepancies and data radar / Résilience, écarts de recharge et radar des données

The multi-day resilience simulator accepts one to fourteen manually entered days in `km/V2L-output-kWh/battery-charge-kWh/outage` format, separated by semicolons. Each day applies driving at the chosen constant kWh/100 km, then V2L output at an assumed 90% efficiency, then the entered charge into the battery, capped at capacity. An outage value of `1` skips the day's charge. Simulation stops before a step that would cross the chosen reserve; later days are not calculated. There is no vehicle access or persistence. It is an illustration, not a safety or emergency plan: charging power and duration, weather, battery and vehicle limits, power losses and equipment compatibility are not modeled. Never use V2L for life-support equipment.

The charging discrepancy explorer selects a completed local charging-log session and compares estimated battery energy with manually entered billed kWh, and the paid total with billed kWh times a manually entered reference rate plus a fixed fee. An amount difference over 0.01 currency units is flagged. It also compares the receipt's total per billed kWh with the median paid per measured charger kWh for at least three other closed AC or DC sessions of the same category from the past 180 days; a difference over 25% is flagged as an arbitrary review prompt. The charging log does not separate vehicles, stations or currencies; historical entries may be incomparable. Taxes, idle fees, tariffs, losses, timing and sparse battery readings can explain differences: no flag proves a billing error. The current configured capacity is used for estimated battery energy. No inputs or results are saved or sent.

The reliability radar checks only the cached remote-status timestamp (one-hour freshness threshold), numeric battery and displayed range, and configured battery capacity. Valid numeric values are not proof of actual availability or accuracy; zero may be a provider fallback. The radar is available separately and appears at the start of departure-energy and personal-range results, including unavailable results. Departure weather and history suitability are evaluated separately by those tools; the standalone radar does not check weather, location, history or actual car condition. No vehicle request is made by the radar. Other recommendations do not automatically include this radar, and independently enabled background behavior remains unchanged.

Le simulateur de résilience accepte de un à quatorze jours saisis au format `km/kWh-V2L-fournis/kWh-ajoutés-à-la-batterie/panne`, séparés par des points-virgules. Chaque journée applique le trajet à la consommation fixe choisie, puis le V2L avec un rendement supposé de 90 %, puis la recharge saisie dans la batterie, limitée à sa capacité. Une panne à `1` annule la recharge du jour. La simulation s’arrête avant toute étape qui franchirait la réserve; les jours suivants ne sont pas calculés. Aucune lecture de l’auto ni sauvegarde. Ce n’est ni une garantie ni un plan de sécurité ou d’urgence : puissance et durée de recharge, météo, limites de l’auto et de la batterie, pertes et compatibilité ne sont pas modélisées. Jamais de V2L pour de l’équipement vital.

L’explorateur sélectionne une recharge terminée du registre local et compare l’énergie estimée stockée aux kWh facturés saisis, puis le total payé aux kWh facturés multipliés par le tarif de référence saisi, plus les frais fixes. Un écart supérieur à 0,01 unité de devise est signalé. Il compare aussi le total par kWh facturé à la médiane payée par kWh mesuré à la borne pour au moins trois autres recharges terminées de la même catégorie CA ou CC durant les 180 derniers jours; un écart de plus de 25 % est signalé comme seuil arbitraire de vérification. Le registre ne distingue ni autos, ni bornes, ni devises : les données peuvent être incomparables. Taxes, frais d’attente, tarifs, pertes, horaires et relevés espacés peuvent expliquer les écarts; aucun signalement ne prouve une erreur de facturation. L’estimation utilise la capacité actuellement configurée. Rien n’est enregistré ni envoyé.

Le radar vérifie seulement l’horodatage de l’état distant en cache (seuil d’une heure), les valeurs numériques de batterie et d’autonomie affichée, et la capacité configurée. Une valeur numérique valide ne prouve ni disponibilité réelle ni exactitude; zéro peut être une valeur de repli du fournisseur. Accessible séparément, le radar apparaît aussi au début du bilan énergie et du jumeau d’autonomie, y compris si le résultat est indisponible. La météo du départ et la pertinence de l’historique sont évaluées séparément par ces outils; le radar autonome ne vérifie ni météo, ni position, ni historique, ni état réel de l’auto. Le radar n’envoie aucune requête au véhicule. Les autres recommandations ne l’incluent pas automatiquement et les comportements d’arrière-plan configurés séparément restent inchangés.

## Learning forecasts, mutual aid and breakdown lab / Prévisions, entraide et pannes virtuelles

The local forecast log records a manually entered baseline in kWh/100 km before a trip, then the vehicle's observed consumption for that same trip. It also estimates range from manually entered usable energy after reserve; that energy is not stored. Profiles are manually named: use separate profiles for each vehicle and comparable conditions. With at least three completed observations within 180 days, the next forecast multiplies its baseline by the mean observed-to-baseline ratio (limited to 0.5–2), then limits the result to 5–100 kWh/100 km. It also shows the mean absolute error of the stored past forecasts, not an accuracy guarantee. Samples are capped at 100; deletion removes the local history. This experimental correction is not calibrated and cannot account for changes in weather, speed or route. It does not read the vehicle or share the history automatically.

The V2L mutual-aid card is a manual offer or request, previewed before the iOS share sheet. It has no server, nearby search, automatic location or availability verification. User-entered details and recipients may reveal personal information; shared copies cannot be recalled. It is not an emergency service and must not be used for life-support equipment. The breakdown lab offers three interactive safety scenarios with feedback; it is simulated, not a diagnosis, and sends no vehicle commands. Follow local emergency guidance and the vehicle manual. Opening the main app can still trigger independently configured background behavior.

Le registre local enregistre une prévision de base saisie en kWh/100 km avant un trajet, puis la consommation observée de ce même trajet. Il estime aussi l’autonomie selon l’énergie utilisable après réserve saisie manuellement; cette énergie n’est pas enregistrée. Nommez manuellement un profil distinct par auto et conditions comparables. Après au moins trois observations complétées durant les 180 derniers jours, la prochaine prévision multiplie sa base par la moyenne des rapports observé/base (limitée de 0,5 à 2), puis limite le résultat à 5–100 kWh/100 km. L’erreur absolue moyenne des prévisions passées est aussi affichée, sans garantie de précision. Le registre conserve au plus 100 entrées et peut être effacé localement. Cette correction expérimentale n’est pas calibrée et ne tient pas compte des changements de météo, de vitesse ou de parcours. Elle ne lit pas l’auto et ne partage pas l’historique automatiquement.

La fiche d’entraide V2L est une offre ou demande manuelle, montrée en aperçu avant le partage iOS. Aucun serveur, repérage de proximité, localisation automatique ni vérification de disponibilité. Les détails et destinataires peuvent révéler des renseignements personnels; les copies partagées ne peuvent pas être rappelées. Ce n’est pas un service d’urgence et il ne faut jamais alimenter d’équipement vital. Le laboratoire de pannes offre trois scénarios interactifs avec rétroaction; c’est une simulation, pas un diagnostic, et aucune commande n’est envoyée à l’auto. Suivez les consignes d’urgence locales et le manuel. L’ouverture de l’app peut déclencher d’autres comportements d’arrière-plan configurés séparément.

## Personal range, shared charger observations and home automation / Autonomie personnelle, observations de bornes et domotique

The personal range twin compares at least three charging-log driving periods from the last 180 days whose recorded charging temperature is within 5°C of a manually entered temperature. It uses cached battery level, a chosen reserve and configured capacity to display a range based on the lowest and highest consumption. **This is not a calibrated confidence interval or a trip guarantee.** The log does not separate vehicles or unit changes; only use it if the history belongs to the current vehicle and distance unit. It requires fresh vehicle data and sufficient history, and does not model speed, route, heating or charging stops.

Charger observations are a local manual peer-to-peer prototype, not a hosted community service: add a station name and city, choose the observed condition, then optionally export a JSON bundle or import someone else's after preview. Reports are unverified, can be ambiguous and expire locally after 30 days; timestamps and station names can reveal travel. The app does not fetch reports or identify a specific connector, and the listed condition is not live availability. Deleting local reports cannot delete previously shared copies.

The read-only home automation JSON contains only `schema`, `generatedAt`, `observedAt`, `stale`, `distanceUnit`, `batteryPercent`, `range`, `charging` and `pluggedIn`. Stale or invalid measurements are `null`; it excludes VIN, credentials and location, although battery and range may still be sensitive. To use it with iOS Shortcuts, run this script with the parameter `home assistant json` or `domotique json` and consume the returned JSON. A separately configured Shortcut may POST it to a Home Assistant webhook automation; the app neither configures Home Assistant nor sends the payload automatically. Protect the webhook URL as a secret, restrict the receiver to a trusted network or HTTPS and validate `schema` and `stale` before using the data. No vehicle-control commands are exposed by this snapshot. Other independently enabled app/Shortcut background behavior is unchanged.

Le jumeau d’autonomie compare au moins trois périodes de conduite du registre de recharge des 180 derniers jours dont la température enregistrée à la recharge est à 5 °C près de celle saisie. Il utilise la batterie en cache, la réserve choisie et la capacité configurée pour afficher une fourchette basée sur les consommations minimale et maximale. **Ce n’est ni un intervalle de confiance calibré ni une garantie de trajet.** Le registre ne distingue pas les véhicules ni les changements d’unité : utilisez-le seulement si l’historique correspond à l’auto et à l’unité actuelles. Il faut un état récent et un historique suffisant; vitesse, trajet, chauffage et arrêts de recharge ne sont pas modélisés.

Les observations de bornes forment un prototype local d’échange manuel entre personnes, pas un service communautaire hébergé : ajoutez le nom et la ville, choisissez l’état observé, puis exportez facultativement un ensemble JSON ou importez celui d’une autre personne après aperçu. Les signalements ne sont pas vérifiés, peuvent être ambigus et expirent localement après 30 jours; les noms et heures peuvent révéler des déplacements. L’app ne récupère pas automatiquement les signalements, ne précise pas le connecteur et n’indique pas une disponibilité en direct. Supprimer les observations locales ne supprime pas les copies déjà partagées.

Le JSON domotique en lecture seule contient seulement `schema`, `generatedAt`, `observedAt`, `stale`, `distanceUnit`, `batteryPercent`, `range`, `charging` et `pluggedIn`. Les mesures périmées ou invalides sont `null`; le NIV, les identifiants et la position sont exclus, mais la batterie et l’autonomie peuvent rester sensibles. Dans Raccourcis iOS, exécutez ce script avec le paramètre `domotique json` ou `home assistant json`, puis utilisez le JSON retourné. Un raccourci configuré séparément peut l’envoyer par POST à une automatisation webhook Home Assistant; l’app ne configure pas Home Assistant et n’envoie rien automatiquement. Gardez l’URL webhook secrète, limitez le récepteur à un réseau fiable ou utilisez HTTPS et vérifiez `schema` et `stale` avant d’utiliser les données. Cet instantané n’expose aucune commande de véhicule. Les autres comportements d’arrière-plan activés séparément demeurent inchangés.

## Trip sandbox, expense split and breakdown kit / Bac à sable, partage des frais et dépannage

The trip sandbox uses manually entered hypothetical battery level, reserve, distance, reference consumption at 20°C and 90 km/h, temperature and speed, plus configured capacity. Its illustrative, unvalidated cold factor adds 1% per °C below 20°C; the speed factor is `1 + 0.3 × ((speed/90)² − 1)`. It is not a trip prediction and excludes wind, terrain, traffic, heating, battery condition, stops and charging. It does not read or command the car. All units in the sandbox are metric.

The equal expense split accepts actual amounts in one currency and distributes remaining cents among participants; it stores nothing and sends no payment. The breakdown kit displays a safety checklist and optionally previews a manually described issue before opening the share sheet. No vehicle information or location is automatically added; user-entered text may contain sensitive information. The kit itself makes no network request; opening the main app can still trigger its separately configured background behavior. It is not a diagnosis or emergency service.

Le bac à sable utilise une batterie, une réserve, une distance, une consommation de référence à 20 °C et 90 km/h, une température et une vitesse hypothétiques saisies manuellement, ainsi que la capacité configurée. Son facteur froid illustratif et non validé ajoute 1 % par °C sous 20 °C; le facteur vitesse est `1 + 0,3 × ((vitesse/90)² − 1)`. Ce n’est pas une prévision de trajet : vent, relief, circulation, chauffage, état de la batterie, arrêts et recharge sont exclus. Il ne lit pas et ne commande pas l’auto. Les unités du bac à sable sont métriques.

Le partage égal des frais accepte des montants réels dans une seule devise et répartit les cents restants entre les personnes; il n’enregistre rien et n’envoie aucun paiement. Le kit de dépannage affiche une liste de sécurité et permet de prévisualiser une description saisie avant d’ouvrir les options de partage. Aucune donnée de l’auto ou position n’est ajoutée automatiquement; le texte saisi peut contenir des renseignements sensibles. Le kit ne fait aucune requête réseau; l’ouverture de l’app principale peut néanmoins déclencher ses comportements d’arrière-plan configurés séparément. Ce n’est ni un diagnostic ni un service d’urgence.

## Departure energy check / Bilan énergie avant départ

The family departure card previews an optional manually entered time, recent battery level, displayed range and reading time before opening the share sheet. It excludes VIN, account, location and calendar details, but the remaining information may still be sensitive. Invalid or stale readings are omitted. Nothing is sent automatically.

La fiche de départ familiale montre en aperçu une heure facultative saisie manuellement, la batterie récente, l’autonomie affichée et l’heure du relevé avant d’ouvrir les options de partage. Elle exclut le NIV, le compte, la position et les détails du calendrier, mais les autres renseignements peuvent demeurer sensibles. Les relevés invalides ou périmés sont omis. Rien n’est envoyé automatiquement.

When maintenance reminders are enabled, fresh odometer readings are kept locally for up to 90 days. After at least seven days of recent readings, a distance-based date can be projected from observed average driving; a time interval can be earlier. The date is an estimate, not the manufacturer’s service advice. No distance forecast is shown for old, inconsistent or insufficient history.

Quand les rappels d’entretien sont activés, les relevés récents de l’odomètre sont conservés localement jusqu’à 90 jours. Après au moins sept jours de relevés récents, une date selon la distance peut être projetée à partir de la moyenne observée; l’échéance selon le temps peut arriver avant. Cette date est une estimation, pas une recommandation du constructeur. Aucune prévision selon la distance n’est affichée si l’historique est trop ancien, incohérent ou insuffisant.

Open “Departure energy check” in the full app and optionally enter the total trip distance, including the return. The check uses the next matching calendar event within 18 hours, or the configured departure hour, cached vehicle status and a weather forecast near the car or phone. It compares the current displayed range with a 20% margin and estimates charging to the AC limit using the configured home charger. Stale or missing inputs are identified. The check itself sends no vehicle commands and makes no guaranteed prediction: weather on the route, terrain and traffic are not modeled. Existing separately enabled automations remain independent. Calendar access and weather/location access may be requested.

Dans l’app complète, ouvrez « Bilan énergie avant départ » et entrez au besoin la distance totale du trajet, retour compris. Le bilan utilise le prochain événement correspondant du calendrier dans les 18 heures, ou l’heure de départ configurée, l’état en cache et une prévision météo près de l’auto ou du téléphone. Il compare l’autonomie affichée actuelle avec une marge de 20 % et estime la recharge jusqu’à la limite CA selon la borne résidentielle configurée. Les données manquantes ou trop anciennes sont signalées. Le bilan lui-même n’envoie aucune commande et ne garantit pas l’autonomie : il ne modélise pas la météo du trajet, le relief ni la circulation. Les automatisations déjà activées séparément demeurent indépendantes. L’accès au calendrier et à la météo/localisation peut être demandé.
{: .fs-5 .fw-300 }

## Tomorrow plan / Plan du lendemain

The tomorrow plan reads the calendar of the next day with trips (timed events with a location, in the calendars chosen in the departure settings) and adds up the road distance from home to each event in turn and back home. With the forecast temperature at the first departure and the highest consumption measured at a similar temperature in your charging log (or, without enough history, the consumption implied by the car estimate with a cold factor), it recommends a charge target: what the day needs plus a safety reserve (15 % by default), rounded up to 5 %, at least 30 %. When the day needs more than a full charge, it says so and points to the trip planner (Siri: "trip to …").

- **Where:** "Tomorrow plan" in the full app (Trips group), Siri "tomorrow plan", or an evening notification (Settings > Tomorrow plan > Evening notification, from 21:00 by default, once a day).
- **Modes:** "Inform only" (default) or "Suggest the target": the app then offers to raise the AC charge limit to the target, after saving the usual limit, and a reminder asks you to put it back 30 minutes after the first departure. The car is never changed without your tap.
- **Energy Guardian:** turns the plan into one read-only next action: ready, plug in, charge, refresh stale data or add a fast-charging stop. It shows the energy and charging time needed plus a confidence level lowered when route or consumption data are estimated.
- **Trigger:** Scriptable cannot schedule itself. Add a Shortcuts automation in the evening (ex: 21:00, run the script with "tomorrow plan"), or let a widget refresh send the notification.
- **Privacy:** event locations are sent to Open-Meteo and OpenStreetMap (Nominatim) to find them, and positions to OSRM for the road distance, like the trip planner. Found places are cached on the iPhone for 90 days. Event titles and locations are never written to the logs.
- **Limits:** an estimate, not a guarantee. Locations that cannot be found are listed and not counted; without a road route a distance is estimated as the crow flies × 1.3 and flagged. Traffic, terrain and detours are not modeled.

Le plan du lendemain lit le calendrier de la prochaine journée avec déplacements (événements avec heure et lieu, dans les calendriers choisis dans les réglages de départ) et additionne la distance routière de la maison à chaque rendez-vous, dans l’ordre, puis le retour à la maison. Avec la température prévue au premier départ et la plus haute consommation mesurée à une température semblable dans votre journal de recharge (ou, sans historique suffisant, la consommation déduite de l’estimation de l’auto avec un facteur froid), il recommande une cible de charge : le besoin de la journée plus une réserve de sécurité (15 % par défaut), arrondie aux 5 % supérieurs, au moins 30 %. Si la journée demande plus d’une charge complète, il le dit et renvoie au planificateur de trajet (Siri : « trajet vers … »).

- **Où :** « Plan du lendemain » dans l’app complète (groupe Trajets), Siri « plan de demain », ou une notification du soir (Réglages > Plan du lendemain > Notification du soir, dès 21 h par défaut, une fois par jour).
- **Modes :** « Informer seulement » (par défaut) ou « Proposer la cible » : l’app propose alors de monter la limite de charge CA à la cible, après avoir enregistré la limite habituelle, et un rappel vous demande de la remettre 30 minutes après le premier départ. L’auto n’est jamais modifiée sans votre accord.
- **Gardien énergie :** transforme le plan en une prochaine action en lecture seule : prêt, brancher, recharger, actualiser des données périmées ou ajouter un arrêt à une borne rapide. Il affiche l’énergie et le temps de recharge requis ainsi qu’un niveau de confiance réduit quand la route ou la consommation sont estimées.
- **Déclenchement :** Scriptable ne peut pas se planifier seul. Ajoutez une automatisation Raccourcis le soir (ex. : 21 h, lancer le script avec « plan de demain »), ou laissez un rafraîchissement du widget envoyer la notification.
- **Confidentialité :** les lieux des événements sont envoyés à Open-Meteo et OpenStreetMap (Nominatim) pour les trouver, et les positions à OSRM pour la distance routière, comme le planificateur de trajet. Les lieux trouvés sont gardés sur l’iPhone pendant 90 jours. Les titres et lieux ne sont jamais écrits dans les journaux.
- **Limites :** une estimation, pas une garantie. Les lieux introuvables sont listés et non comptés ; sans route, une distance est estimée à vol d’oiseau × 1,3 et signalée. La circulation, le relief et les détours ne sont pas modélisés.

## MAD Innovation Lab / Laboratoire d’innovation MAD

The full app groups four experimental read-only engines. **ChargeShield** scores up to ten recent completed charging sessions from observed maximum power, battery gain and early stops; sparse Bluelink readings cannot prove that a charger is defective. **GridFlex** estimates the energy, charging duration and scheduling slack before a manually entered departure; it does not enroll in or claim a grid program. **Mobility Continuity** combines displayed range, a manually entered round-trip distance, status freshness and the local Zero-Strand score to recommend whether to prepare a plan B; it does not search or book transportation. **FleetMind** creates a previewable, manually shareable JSON signal containing only coarse statistical bands, month and optional model year, with a SHA-256 checksum; there is no server or automatic upload, and aggregation does not guarantee anonymity against every possible external dataset.

Dans l’app complète, quatre moteurs expérimentaux en lecture seule sont regroupés. **ChargeShield** évalue jusqu’à dix recharges récentes terminées selon la puissance maximale observée, le gain de batterie et les arrêts prématurés; les lectures Bluelink espacées ne prouvent pas qu’une borne est défectueuse. **GridFlex** estime l’énergie, la durée de recharge et la marge de planification avant un départ saisi manuellement; il n’inscrit l’utilisateur à aucun programme réseau et ne réclame rien. **Continuité de mobilité** combine l’autonomie affichée, une distance aller-retour saisie, la fraîcheur des données et le score Zero-Strand local pour recommander un plan B; aucun transport n’est recherché ou réservé. **FleetMind** crée un signal JSON prévisualisable et partageable manuellement, limité à des tranches statistiques grossières, au mois et à l’année-modèle facultative, avec somme SHA-256; aucun serveur ni téléversement automatique, et l’agrégation ne garantit pas l’anonymat face à toutes les données externes possibles.

Four additional engines are available. **WinterSafe Corridor** applies manual cold loss and reserve margins to displayed range, checks the longest no-charge segment and requires at least one backup charger; it does not fetch live charger availability or road closures. **Battery Future Twin** compares 80%, 90% and 100% charge-limit strategies using a transparent relative stress index based on observed DC and hot-session shares; the index is not a degradation percentage or lifespan prediction. **Home Energy Bridge** calculates a read-only charging power from manually entered solar, home load, panel and charger limits; it does not connect to or control electrical equipment. **RecallGuard** validates a manually pasted JSON bundle and matches region, model text and year without a VIN. “Official” is only a claim inside the imported bundle: verify every match at the linked authority or with the manufacturer.

Quatre moteurs supplémentaires sont offerts. **Corridor WinterSafe** applique des marges manuelles de froid et de réserve à l’autonomie affichée, vérifie le plus long segment sans recharge et exige au moins une borne de secours; il ne récupère ni disponibilité en direct ni fermeture de route. **Jumeau du futur de la batterie** compare les limites de 80 %, 90 % et 100 % avec un indice de stress relatif transparent basé sur la part de recharge CC et de sessions chaudes observées; l’indice n’est ni un pourcentage de dégradation ni une prévision de durée de vie. **Pont énergétique résidentiel** calcule une puissance de recharge en lecture seule selon le solaire, la charge de maison et les limites du panneau et de la borne saisis manuellement; aucun équipement électrique n’est connecté ou contrôlé. **RecallGuard** valide un ensemble JSON collé manuellement et associe région, texte du modèle et année sans NIV. La mention « officiel » demeure une déclaration de l’ensemble importé : vérifiez chaque résultat auprès de l’autorité liée ou du constructeur.

The third set remains experimental and local. **ShadowDrive** accepts a manually supplied decision timeline and flags opposite charging or climate actions within five minutes; it never executes them. **Privacy Firewall** previews a default disclosure policy with position rounded to roughly 0.1°, battery included and calendar blocked; this prototype does not yet intercept every existing network request. **WakeBudget** recommends cache, refresh or wait from data age, a manual daily count and operational urgency; it sends no refresh and does not yet enforce the budget globally. **RouteDNA** needs at least three manually supplied comparable trips within 180 days and ±7°C, then reports a personal consumption range, mean and recent drift; it is not calibrated for terrain, traffic or mechanical diagnosis.

Le troisième groupe demeure expérimental et local. **ShadowDrive** accepte une chronologie de décisions fournie manuellement et signale les actions opposées de recharge ou de climatisation dans un intervalle de cinq minutes; il ne les exécute jamais. **Pare-feu de confidentialité** montre un aperçu avec position arrondie à environ 0,1°, batterie incluse et calendrier bloqué; ce prototype n’intercepte pas encore toutes les requêtes réseau existantes. **WakeBudget** recommande cache, actualisation ou attente selon l’âge des données, un compteur quotidien manuel et l’urgence opérationnelle; il n’envoie aucune actualisation et n’impose pas encore le budget partout. **RouteDNA** exige au moins trois trajets comparables fournis manuellement dans les 180 derniers jours et à ±7 °C, puis affiche une fourchette personnelle de consommation, une moyenne et une dérive récente; il n’est pas calibré pour le relief, la circulation ou un diagnostic mécanique.

## AI Copilot / Copilote IA

Optional (Settings > AI Copilot): choose Claude, OpenAI, Google Gemini, Meta Muse, or a custom OpenAI-compatible Responses HTTPS endpoint. Each provider has its own Keychain API key, model ID and request adapter; the existing Claude key is preserved automatically. No provider fallback occurs without changing the setting. Questions include only the car context needed to answer: model, battery, range, charging state, weather and consumption history—never Bluelink credentials, PIN, VIN or GPS coordinates. Provider API billing is separate from consumer chat subscriptions.
{: .fs-5 .fw-300 }

En option (Réglages > Copilote IA) : choisissez Claude, OpenAI, Google Gemini, Meta Muse ou un point de terminaison HTTPS personnalisé compatible OpenAI Responses. Chaque fournisseur a sa propre clé d'API, gardée seulement dans le trousseau de l'iPhone, son identifiant de modèle et son adaptateur de requête ; il n'y a aucun repli automatique vers un autre fournisseur sans changer ce réglage. Votre clé d'API est payée à l'usage, séparément de tout abonnement de chat grand public. Posez des questions en langage naturel depuis la ligne « Copilote IA » de l'app, ou par Siri - toute question qui ne correspond à aucune commande va au copilote (« Est-ce que je peux aller à Québec demain avec -20 °C? »). L'app envoie au fournisseur choisi les données de l'auto utiles à la réponse : modèle, batterie, autonomie, recharge, température extérieure et prévision de la nuit, et votre historique de consommation selon la température. Elle n'envoie jamais vos identifiants Bluelink, votre NIP, votre NIV ni votre position GPS. Les réponses sont courtes, dans la langue de l'iPhone, et les estimations sont présentées comme telles.
{: .fs-5 .fw-300 }

## Business Mileage Log / Registre de kilométrage d'affaires

Mark trips with Siri ("start business trip, client meeting", then "end trip at Laval") or from the "Business Mileage" row: the odometer is read at each end. A trip is classified as business when an event of your chosen business calendars is ongoing or starts within 2 hours (its title and location become the purpose and destination), or when the sentence says so; tap a trip to change it. The screen shows the yearly business / personal totals and exports the business trips as CSV (date, destination, purpose, distance, odometer start / end) for taxes.
{: .fs-5 .fw-300 }

Marquez vos trajets avec Siri (« début de trajet d'affaires, réunion client », puis « fin de trajet à Laval ») ou depuis la ligne « Kilométrage d'affaires » : l'odomètre est lu au début et à la fin. Un trajet est classé « affaires » quand un événement de vos calendriers d'affaires est en cours ou commence dans les 2 heures (son titre et son lieu deviennent le motif et la destination), ou quand la phrase le dit ; touchez un trajet pour le modifier. L'écran affiche les totaux annuels affaires / personnel et exporte les trajets d'affaires en CSV (date, destination, motif, distance, odomètre de début et de fin) pour les impôts.
{: .fs-5 .fw-300 }

### Arrival time sharing / Partage de l'heure d'arrivée

From a trip plan, "Share my arrival time" opens Messages pre-filled with the contact set in the settings and a first-person message ("On my way to Québec City, arriving around 3:40 PM, one charging stop included"): the arrival time adds the estimated charging time at each stop. You send it yourself, for every trip. Siri "share my arrival to Québec" returns the same message, so a Shortcut can send it with the Messages action.
{: .fs-5 .fw-300 }

Depuis un plan de trajet, « Partager l'heure d'arrivée » ouvre Messages, pré-rempli avec le contact choisi dans les réglages et un message en première personne (« Je pars vers Québec, arrivée prévue vers 15 h 40, un arrêt de recharge compris ») : l'heure d'arrivée ajoute le temps de recharge estimé à chaque arrêt. C'est vous qui l'envoyez, à chaque trajet. Siri « partage mon arrivée vers Québec » renvoie le même message, qu'un raccourci peut envoyer avec l'action Messages.
{: .fs-5 .fw-300 }

## Personal winter lab / Laboratoire d’hiver personnel

The [personal winter lab](./winter-lab.md) compares two manually performed cabin-preheating durations on one vehicle and route. Record battery percentage, metric odometer and temperature before preheating, then final readings, driving time and departure comfort. Plugged trials require measured charger energy for the whole observation. The report pairs comparable A/B observations and requires at least three pairs for an exploratory signal, with an illustrative battery-reading allowance; results can be insufficient or inconclusive, never causal proof or guaranteed savings. Data stays in a script-specific Keychain entry, with history review and deletion. The lab sends no vehicle commands or data; other configured app automations remain independent.

Le [laboratoire d’hiver personnel](./winter-lab.md) compare deux durées de préchauffage de l’habitacle effectuées manuellement sur une auto et un parcours. Notez batterie, odomètre en km et température avant de préchauffer, puis relevés finaux, durée de conduite et confort au départ. Un essai branché exige l’énergie de la borne mesurée pendant toute l’observation. Le bilan apparie les essais comparables et exige trois paires pour un signal exploratoire, avec une marge illustrative des relevés de batterie; résultat possiblement insuffisant ou non concluant, sans preuve causale ni économie garantie. Historique dans le trousseau, consultable et supprimable. Le laboratoire n’envoie aucune commande ni donnée; les autres automatisations configurées demeurent indépendantes.

## Accessibility / Accessibilité

**Simplified mode.** The "Simplified Mode" row of the app (or Settings > open the app in the simplified mode) shows big buttons (large text and touch targets) for the main functions: announce the car status, lock, unlock (with a confirmation), warm, cool, stop the climate, start and stop charging. Each action is spoken aloud with the iPhone voice, in the iPhone language. A command waits for the car's answer (about a minute) and announces the result; other taps are refused meanwhile. When the app opens in this mode, the "Open the full app" and "Settings" buttons lead back to everything else (the mode is turned off in the settings).

**VoiceOver audit.** All app rows, menus, alerts and Siri answers are text, translated in the iPhone language, so VoiceOver reads them; every icon in the app is next to a text describing it. Known Scriptable limits: images cannot carry a VoiceOver label (they are decorative here), widget text uses fixed sizes (Dynamic Type is not applied to widgets so the layout keeps working - the simplified mode and the app follow the system text size where Scriptable allows it), and there is no haptic feedback API (spoken feedback is used instead). Status texts use darker colors on light backgrounds for contrast.
{: .fs-5 .fw-300 }

**Mode simplifié.** La ligne « Mode simplifié » de l'app (ou Réglages > ouvrir l'app en mode simplifié) affiche de gros boutons (grand texte et grandes zones à toucher) pour les fonctions principales : annoncer l'état de l'auto, verrouiller, déverrouiller (avec confirmation), réchauffer, rafraîchir, arrêter la climatisation, démarrer et arrêter la recharge. Chaque action est annoncée à voix haute avec la voix de l'iPhone, dans la langue de l'iPhone. Une commande attend la réponse de l'auto (environ une minute) et annonce le résultat; les autres appuis sont refusés pendant ce temps. Quand l'app s'ouvre dans ce mode, les boutons « Ouvrir l'app complète » et « Réglages » donnent accès au reste (le mode se désactive dans les réglages).

**Audit VoiceOver.** Toutes les lignes, menus, alertes et réponses Siri de l'app sont du texte, traduit dans la langue de l'iPhone : VoiceOver les lit, et chaque icône de l'app est accompagnée d'un texte qui la décrit. Limites connues de Scriptable : les images ne peuvent pas porter d'étiquette VoiceOver (elles sont décoratives ici), le texte des widgets a une taille fixe (la taille de texte dynamique n'est pas appliquée aux widgets pour que la mise en page tienne), et il n'existe aucune API de retour haptique (un retour vocal la remplace). Les textes d'état utilisent des couleurs plus foncées sur fond clair pour le contraste.
{: .fs-5 .fw-300 }
