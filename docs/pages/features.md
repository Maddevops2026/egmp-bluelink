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

La ligne « Stationnement » de l'app enregistre la position de stationnement (position de l'iPhone ; la commande Raccourcis « stationné » fait de même, voir l'automatisation de vérification en s'éloignant), ouvre l'itinéraire à pied dans Plans pour retourner à l'auto et lance un minuteur de parcomètre : une notification arrive quelques minutes avant l'expiration (10 par défaut, Réglages > Stationnement et vérification en s'éloignant) puis à l'expiration. Sans position enregistrée, la dernière position Bluelink est utilisée. Siri : « où est l'auto? », « parcomètre 2 heures ».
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

From the battery health screen, "Export the resale file" creates a printable HTML report (open it, then share > print > save as PDF): car, VIN and odometer, estimated battery health with its monthly history, last recorded maintenance, and a charging history summary (sessions, kWh, share of DC fast charging, average end-of-charge level). Estimated data are clearly labelled.
{: .fs-5 .fw-300 }

Depuis l'écran de santé de la batterie, « Exporter le dossier de revente » crée un rapport HTML imprimable (ouvrez-le, puis Partager > Imprimer > Enregistrer en PDF) : auto, NIV et odomètre, santé estimée de la batterie avec son historique mensuel, derniers entretiens notés, et résumé de l'historique de recharge (recharges, kWh, part de recharge rapide, niveau moyen en fin de recharge). Les données estimées sont clairement indiquées.
{: .fs-5 .fw-300 }

## Anomaly Detector / Détecteur d'anomalies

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

While powering external devices (V2L), the app watches the battery on each status read and alerts 5 % above, then at, a minimum level kept to drive away (30 % by default, Settings > V2L and Camping), with the remaining range. The guard starts automatically when Bluelink reports a battery discharge (Canada status), or with Siri "V2L mode", which also gives its status (level, discharge power, time left at the current pace). The widget asks iOS to refresh every 15 minutes while it runs; plugging the car back in stops it. No remote status request is sent, so the data freshness depends on what the car reports during V2L.
{: .fs-5 .fw-300 }

Pendant l'alimentation d'appareils externes (V2L), l'app surveille la batterie à chaque état lu et avertit 5 % au-dessus, puis au niveau minimum gardé pour repartir (30 % par défaut, Réglages > V2L et camping), avec l'autonomie restante. La surveillance démarre automatiquement quand Bluelink indique une décharge de la batterie (état Canada), ou avec Siri « mode V2L », qui donne aussi son état (niveau, puissance de décharge, temps restant au rythme actuel). Le widget demande à iOS de se rafraîchir toutes les 15 minutes pendant la surveillance ; rebrancher l'auto l'arrête. Aucune demande d'état à distance n'est envoyée : la fraîcheur des données dépend de ce que l'auto transmet pendant le V2L.
{: .fs-5 .fw-300 }

### Camping mode / Mode camping

Bluelink can only run the climate 30 minutes per remote command (and each command wakes the car), so keeping a stable temperature all night relies on the car's own utility mode. Siri "camping mode" starts the battery guard with the camping minimum (25 % by default): an alert asks you to turn off the climate / utility mode when it is reached, keeping range to drive away, and the response reminds the safety rules.
{: .fs-5 .fw-300 }

Bluelink ne peut faire fonctionner la climatisation que 30 minutes par commande à distance (et chaque commande réveille l'auto) : garder une température stable toute la nuit passe donc par le mode utilitaire de l'auto. Siri « mode camping » lance la surveillance de la batterie avec le minimum du camping (25 % par défaut) : une alerte vous demande d'arrêter la climatisation / le mode utilitaire quand il est atteint, pour garder de l'autonomie pour repartir, et la réponse rappelle les consignes de sécurité.
{: .fs-5 .fw-300 }

## AI Copilot / Copilote IA

Optional (Settings > AI Copilot, with your own Claude API key, paid per use and stored only in the iPhone Keychain): ask questions in natural language from the "AI Copilot" row of the app, or by Siri - any question that matches no command goes to the copilot ("Can I drive to Québec City tomorrow at -20 °C?"). The app calls the Claude API (Anthropic, model Claude Opus 5.5) with the car data needed to answer: model, battery, range, charging state, outdoor temperature and overnight forecast, and your consumption history by temperature. It never sends your Bluelink credentials, PIN, VIN or GPS position. Answers are short, in the iPhone language, and estimates are said as such.
{: .fs-5 .fw-300 }

En option (Réglages > Copilote IA, avec votre propre clé d'API Claude, payée à l'usage et gardée seulement dans le trousseau de l'iPhone) : posez des questions en langage naturel depuis la ligne « Copilote IA » de l'app, ou par Siri - toute question qui ne correspond à aucune commande va au copilote (« Est-ce que je peux aller à Québec demain avec -20 °C? »). L'app appelle l'API Claude (Anthropic, modèle Claude Opus 5.5) avec les données de l'auto utiles à la réponse : modèle, batterie, autonomie, recharge, température extérieure et prévision de la nuit, et votre historique de consommation selon la température. Elle n'envoie jamais vos identifiants Bluelink, votre NIP, votre NIV ni votre position GPS. Les réponses sont courtes, dans la langue de l'iPhone, et les estimations sont présentées comme telles.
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

## Accessibility / Accessibilité

**Simplified mode.** The "Simplified Mode" row of the app (or Settings > open the app in the simplified mode) shows big buttons (large text and touch targets) for the main functions: announce the car status, lock, unlock (with a confirmation), warm, cool, stop the climate, start and stop charging. Each action is spoken aloud with the iPhone voice, in the iPhone language. A command waits for the car's answer (about a minute) and announces the result; other taps are refused meanwhile. When the app opens in this mode, the "Open the full app" and "Settings" buttons lead back to everything else (the mode is turned off in the settings).

**VoiceOver audit.** All app rows, menus, alerts and Siri answers are text, translated in the iPhone language, so VoiceOver reads them; every icon in the app is next to a text describing it. Known Scriptable limits: images cannot carry a VoiceOver label (they are decorative here), widget text uses fixed sizes (Dynamic Type is not applied to widgets so the layout keeps working - the simplified mode and the app follow the system text size where Scriptable allows it), and there is no haptic feedback API (spoken feedback is used instead). Status texts use darker colors on light backgrounds for contrast.
{: .fs-5 .fw-300 }

**Mode simplifié.** La ligne « Mode simplifié » de l'app (ou Réglages > ouvrir l'app en mode simplifié) affiche de gros boutons (grand texte et grandes zones à toucher) pour les fonctions principales : annoncer l'état de l'auto, verrouiller, déverrouiller (avec confirmation), réchauffer, rafraîchir, arrêter la climatisation, démarrer et arrêter la recharge. Chaque action est annoncée à voix haute avec la voix de l'iPhone, dans la langue de l'iPhone. Une commande attend la réponse de l'auto (environ une minute) et annonce le résultat; les autres appuis sont refusés pendant ce temps. Quand l'app s'ouvre dans ce mode, les boutons « Ouvrir l'app complète » et « Réglages » donnent accès au reste (le mode se désactive dans les réglages).

**Audit VoiceOver.** Toutes les lignes, menus, alertes et réponses Siri de l'app sont du texte, traduit dans la langue de l'iPhone : VoiceOver les lit, et chaque icône de l'app est accompagnée d'un texte qui la décrit. Limites connues de Scriptable : les images ne peuvent pas porter d'étiquette VoiceOver (elles sont décoratives ici), le texte des widgets a une taille fixe (la taille de texte dynamique n'est pas appliquée aux widgets pour que la mise en page tienne), et il n'existe aucune API de retour haptique (un retour vocal la remplace). Les textes d'état utilisent des couleurs plus foncées sur fond clair pour le contraste.
{: .fs-5 .fw-300 }
