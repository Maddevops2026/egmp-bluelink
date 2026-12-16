---
title: Automations
layout: home
nav_order: 6
---

# Automations
{: .fs-9 }

Using IOS Shortcuts it is possible to configure a number of automations. A automation is a combination of a defined shortcut and then an IOS automation that will trigger that shortcut [based on a IOS supported event](https://support.apple.com/en-ca/guide/shortcuts/apd932ff833f/ios). Both the shortcut itself and the automation are created within the Shortcuts app.
{: .fs-5 .fw-300 }

New to this? Follow the [step by step tutorials](./tutorials.md). / Nouveau? Suivez les [tutoriels pas à pas](./tutorials.md).
{: .fs-5 .fw-300 }

Any shortcut automation will need to invoke the app with a given command - as a text string. The list of commands are described on the [Siri](./siri.md) page.
{: .fs-5 .fw-300 }

## Example Automations

Below are a few example automations, and downloadable Shortcut scripts. The provided shortcuts are examples, and should be modified by you to be appropiate for what you want to achieve.
{: .fs-5 .fw-300 }

### Walk Away Lock

{: .warning-title }
> Warning: You can lock yourself out of your car with this feature
>
> Locking via bluelink always locks regardless of your keys location. Thus auto-locking via bluelink means if you turn off the car, leave your keys in the car and leave the car - with the doors closed - you can get locked out.
>
> If using this feature never leave the car without one of your keys or your phone with the app installed (so you can un-lock when needed)

This automation will send a lock command to the car, after a delay. The triggering event can either be disconnecting from CarPlay or disconnecting from the Car's Bluetooth.

[Install "Auto Lock Car" Shortcut](https://www.icloud.com/shortcuts/2b49acde29904725b31c64f8195074ce)
{: .fs-5 .fw-300 }

To setup the automation, perform the following:

- Click on the Automations tab
- Click on the plus
- Choose either "Bluetooth" or "Carplay"
- Select "Is Disconnected" as the trigger (not connected), select the device (i.e. the cars bluetooth or Carplay name). Finally select "Run Immediately"

### Smart Walk Away Check

A safer variant of the automation above: instead of always locking, the app checks whether you are actually away from the car and whether it is still unlocked, then alerts you (default) or locks it (Settings > Walk Away Check, distance 100 m by default). It never unlocks. The lock-out warning above applies when you choose "Lock the car".
{: .fs-5 .fw-300 }

Create a Shortcut, triggered by "Bluetooth" or "CarPlay" "Is Disconnected", with three actions: "Run Script" (this app) with the parameter **parked** (saves the iPhone position as the car position), "Wait" 120 seconds, then "Run Script" with the parameter **walk away**. Without a recent parked position, the last location known by Bluelink is used.
{: .fs-5 .fw-300 }

Variante plus sûre de l'automatisation ci-dessus : au lieu de toujours verrouiller, l'app vérifie que vous êtes bien loin de l'auto et qu'elle n'est pas verrouillée, puis vous alerte (par défaut) ou la verrouille (Réglages > Vérification en s'éloignant, 100 m par défaut). Elle ne déverrouille jamais. L'avertissement ci-dessus (risque de rester enfermé dehors) s'applique si vous choisissez « Verrouiller l'auto ». Raccourci : déclencheur « Bluetooth » ou « CarPlay » « Est déconnecté », puis « Exécuter le script » avec **stationné**, « Attendre » 120 secondes, et « Exécuter le script » avec **éloigné**.
{: .fs-5 .fw-300 }

### Work Day, Auto Warm the Car If its cold

This automation will send a warm command to the car, on a defined schedule (7am, on a weekday), if the outside temperature is below a given value. 

[Install "Auto Warm Car" Shortcut](https://www.icloud.com/shortcuts/804d551c2816436698ba97838ea66c26)
{: .fs-5 .fw-300 }

To setup the automation, perform the following:

- Click on the Automations tab
- Click on the plus
- Choose "Time of Day"
- Select the time you wish this automation to run, choose "Weekly" and select the days of the week you want it to run. Finally select "Run Immediately"

### Set Charge Limit to 100% once per month

Hyundai / Kia recommend charging to 100% once a month, this can be annoying to remember to do. This Automation can be used if you typically charge daily (or regularly) and you want to automate setting the charge limit to 100% once per month, and then back to your normal value afterwards 

This automation will send a charge limit command to the car, on a defined schedule. Duplicate this to set it back to normal the day after 

[Install "Auto Charge Limit" Shortcut](https://www.icloud.com/shortcuts/2c499728f55d43aa90ba9b68792fe9df)
{: .fs-5 .fw-300 }

Alter the script to set the charge setting of your choice, by default this is set to "RoadTrip", you're likely want to create your own charge limit setting in the configuration settings of the app first.

To setup the automation, perform the following:

- Click on the Automations tab
- Click on the plus
- Choose "Time of Day"
- Select the time you wish this automation to run, choose "Monthly" and select the day of the month you want it to run. Finally select "Run Immediately"

Duplicate the script and automation to set the charge limit back to its normal value.


## Plug In Reminder

On cold nights, the app can remind you in the evening when the car is not plugged in. Turn it on in Settings > Winter Settings, then choose the reminder time (9 PM by default) and the overnight temperature that triggers it (-15 °C by default). Tonight's low is the coldest forecast temperature until 9 AM the next morning, from the free [Open-Meteo](https://open-meteo.com) weather service.
{: .fs-5 .fw-300 }

The check runs on every widget refresh after the reminder time, and sends at most one notification per evening. iOS decides exactly when widgets refresh, so for an on-time reminder add a Shortcuts **personal automation**: "Time of Day" at the reminder time, "Run Immediately", with the action "Run Script" (Scriptable, this app) and the parameter **plug reminder** (or **rappel**). The reminder is based on the latest status known by the Bluelink servers.
{: .fs-5 .fw-300 }

### Rappel « oubli de brancher »

Par temps froid, l'app peut vous rappeler en soirée que l'auto n'est pas branchée. Activez le rappel dans Réglages > Réglages d'hiver, puis choisissez l'heure du rappel (21 h par défaut) et la température de la nuit qui le déclenche (-15 °C par défaut). La minimale de la nuit est la plus basse température prévue jusqu'à 9 h le lendemain, selon le service météo gratuit [Open-Meteo](https://open-meteo.com).
{: .fs-5 .fw-300 }

La vérification se fait à chaque rafraîchissement d'un widget après l'heure du rappel, avec au plus une notification par soir. C'est iOS qui décide du moment exact où les widgets se rafraîchissent : pour un rappel à l'heure, ajoutez une **automatisation personnelle** dans Raccourcis : « Heure de la journée » à l'heure du rappel, « Exécuter immédiatement », avec l'action « Exécuter le script » (Scriptable, cette app) et le paramètre **rappel**. Le rappel se base sur le dernier état connu des serveurs Bluelink.
{: .fs-5 .fw-300 }

## Departure Preconditioning

The app can start the climate before your calendar departures. Turn it on in Settings > Departure Preconditioning, and optionally choose the calendars to read (none selected = all), whether only events with a location count (on by default), and whether the car must be plugged in.
{: .fs-5 .fw-300 }

The next event in the coming 2 hours is the departure. Depending on the forecast temperature at that time, the climate starts 30 minutes before (-15 °C or colder), 20 minutes (-5 °C or colder), 15 minutes (5 °C or colder), or 10 minutes to cool the car (27 °C or warmer). Between 5 °C and 27 °C nothing is started. Each event is preconditioned once, and a notification tells you when it starts.
{: .fs-5 .fw-300 }

Scriptable cannot schedule an action in the future, so the check runs on widget refreshes (the widget asks iOS to refresh at the planned start time) and from Shortcuts. For reliable timing add a Shortcuts **personal automation** such as "Alarm is stopped" or "Time of Day", with "Run Script" (Scriptable, this app) and the parameter **departure** (or **départ**). Saying "Hey Siri, ask the car... prepare the car for my departure" starts it right away when the departure is within 30 minutes.
{: .fs-5 .fw-300 }

### Préconditionnement des départs

L'app peut lancer la climatisation avant vos départs inscrits au calendrier. Activez-le dans Réglages > Préconditionnement des départs, puis choisissez au besoin les calendriers à lire (aucun = tous), si seuls les événements avec un lieu comptent (activé par défaut) et si l'auto doit être branchée.
{: .fs-5 .fw-300 }

Le prochain événement des 2 prochaines heures est le départ. Selon la température prévue à ce moment, la climatisation démarre 30 minutes avant (-15 °C ou moins), 20 minutes (-5 °C ou moins), 15 minutes (5 °C ou moins), ou 10 minutes pour rafraîchir l'auto (27 °C ou plus). Entre 5 °C et 27 °C, rien n'est lancé. Chaque événement n'est préconditionné qu'une fois, et une notification vous avertit du lancement.
{: .fs-5 .fw-300 }

Scriptable ne peut pas programmer une action à l'avance : la vérification se fait aux rafraîchissements du widget (qui demande à iOS de se rafraîchir à l'heure de démarrage prévue) et depuis Raccourcis. Pour un démarrage fiable, ajoutez une **automatisation personnelle** dans Raccourcis, par exemple « L'alarme est arrêtée » ou « Heure de la journée », avec « Exécuter le script » (Scriptable, cette app) et le paramètre **départ**. Dire « Dis Siri, demande à l'auto… prépare l'auto pour mon départ » la lance tout de suite si le départ est dans 30 minutes ou moins.
{: .fs-5 .fw-300 }

### "I'm leaving in 10 minutes" / « Je pars dans 10 minutes »

Tell Siri when you leave ("I'm leaving in 10 minutes", "in half an hour", "in 1 h 30"). Depending on the forecast at that time, the app warms or cools the car with the lead times above (nothing in mild weather). If the departure is within 30 minutes the climate starts right away and runs until you leave. Further departures (up to 12 hours) are noted and started on a later widget refresh or Shortcuts "departure" check, since Scriptable cannot schedule an action itself.
{: .fs-5 .fw-300 }

Dites à Siri quand vous partez (« je pars dans 10 minutes », « dans une demi-heure », « dans 1 h 30 »). Selon la météo prévue à ce moment, l'app chauffe ou rafraîchit l'auto avec les délais ci-dessus (rien par temps doux). Si le départ est dans 30 minutes ou moins, la climatisation démarre tout de suite et dure jusqu'au départ. Un départ plus lointain (jusqu'à 12 heures) est noté et lancé lors d'un prochain rafraîchissement du widget ou d'une vérification Raccourcis « départ », car Scriptable ne peut pas programmer une action lui-même.
{: .fs-5 .fw-300 }

## Snow Alert

When snow is forecast overnight, the app can warn you in the evening so you plan time to clear the car. Turn it on in Settings > Winter Settings, with the alert time (8 PM by default) and the amount of snow that triggers it (2 cm by default). Scriptable cannot change iOS alarms, so the notification suggests setting your alarm earlier. When departure preconditioning is on, it also starts 10 minutes earlier when that much snow falls in the 12 hours before a departure. The check runs on widget refreshes after the alert time and from Siri / Shortcuts with **snow** (or **neige**).
{: .fs-5 .fw-300 }

### Alerte de déneigement

Quand de la neige est prévue la nuit, l'app peut vous avertir en soirée pour que vous prévoyiez le temps de déneiger. Activez l'alerte dans Réglages > Réglages d'hiver, avec l'heure de l'alerte (20 h par défaut) et la quantité de neige qui la déclenche (2 cm par défaut). Scriptable ne peut pas modifier les alarmes iOS : la notification vous suggère donc d'avancer votre réveil. Si le préconditionnement des départs est activé, il démarre aussi 10 minutes plus tôt quand cette quantité de neige tombe dans les 12 heures avant un départ. La vérification se fait aux rafraîchissements du widget après l'heure de l'alerte, et depuis Siri ou Raccourcis avec **neige**.
{: .fs-5 .fw-300 }

## Charging Notifications

The app can notify you a few minutes before charging ends ("almost done") and when it should be complete, so you move the car before idle fees start. Turn it on in Settings > Charging Notifications, for fast chargers only (default) or all charging sessions, and choose the reminder (5 minutes before the end by default). The notifications are scheduled on the iPhone from the estimated completion time of the latest car status. Each new status (widget refresh, app, Siri) updates them, and they are removed when the car is no longer charging. Times are estimates, and a notification can still fire if you unplug early and no new status is read.
{: .fs-5 .fw-300 }

### Notifications de recharge

L'app peut vous avertir quelques minutes avant la fin de la recharge (« presque terminée ») puis quand elle devrait être terminée, pour déplacer l'auto avant les frais d'attente. Activez-les dans Réglages > Notifications de recharge, pour les bornes rapides seulement (par défaut) ou toutes les recharges, et choisissez le rappel (5 minutes avant la fin par défaut). Les notifications sont programmées sur l'iPhone d'après l'heure de fin estimée du dernier état de l'auto. Chaque nouvel état (widget, app, Siri) les met à jour, et elles sont retirées quand l'auto ne se recharge plus. Les heures sont des estimations, et une notification peut encore arriver si vous débranchez plus tôt sans qu'un nouvel état soit lu.
{: .fs-5 .fw-300 }

### Charging milestones / Paliers de recharge

Optionally (Settings > Charging Notifications), the app also notifies you when the charge should reach chosen milestones (50 % and 80 % by default). Times are estimated linearly between the current charge and the charge limit, and DC charging slows down near the end, so later milestones often come a little later. While charging, the rectangular lock screen widget shows the charge limit the car is charging to (ex: "45% → 80%").
{: .fs-5 .fw-300 }

En option (Réglages > Notifications de recharge), l'app vous avertit aussi quand la recharge devrait atteindre les paliers choisis (50 % et 80 % par défaut). Les heures sont estimées de façon linéaire entre la charge actuelle et la limite de recharge. Comme la recharge rapide ralentit vers la fin, les derniers paliers arrivent souvent un peu plus tard. Pendant la recharge, le widget rectangulaire de l'écran verrouillé affiche aussi la limite visée (ex. : « 45% → 80% »).
{: .fs-5 .fw-300 }

## Vehicle Health

The app lists the warnings reported by Bluelink: 12V battery level (below the threshold set in Settings > Vehicle Health, 60 % by default), tire pressure warning light, brake fluid, washer fluid, exterior light failure, smart key battery, and open doors / trunk / hood / windows. In the app, the 12V battery row shows the number of warnings, and tapping it shows the details with the date and age of the reading. Siri: "vehicle health", "tires". Optionally, a notification is sent once for each new maintenance warning (open doors and windows are only listed).
{: .fs-5 .fw-300 }

Bluelink Canada only reports a tire pressure **warning light**, not the pressure of each tire, and the 12V battery as a percentage, not a voltage. Warnings are currently read for the Canadian region only.
{: .fs-5 .fw-300 }

MAD Zero-Strand keeps up to 180 valid 12V percentage readings already received during normal app, Siri or widget status updates; it sends no extra refresh request. It scores the latest level, repeated low readings and a drop of at least 15 points over 6–72 hours while the odometer is unchanged. The result is normal, watch, intervention soon or critical. Tap the 12V row to view it or export an anonymous JSON diagnostic. This is an explainable risk indicator, not a voltage measurement, ICCU diagnosis or guaranteed failure prediction. Have the vehicle inspected when warnings persist.
{: .fs-5 .fw-300 }

### Santé du véhicule

L'app liste les avertissements transmis par Bluelink : niveau de la batterie 12 V (sous le seuil réglé dans Réglages > Santé du véhicule, 60 % par défaut), voyant de pression des pneus, liquide de frein, liquide lave-glace, défaillance d'un feu extérieur, pile de la clé intelligente, ainsi que les portières, le coffre, le capot et les fenêtres ouverts. Dans l'app, la ligne de la batterie 12 V indique le nombre d'avertissements ; touchez-la pour voir le détail, avec la date et l'âge de la lecture. Siri : « santé de l'auto », « pneus ». En option, une notification est envoyée une seule fois pour chaque nouvel avertissement d'entretien (les ouvertures sont seulement listées).
{: .fs-5 .fw-300 }

Bluelink Canada indique seulement le **voyant** de pression des pneus, pas la pression de chaque pneu, et la batterie 12 V en pourcentage, pas en volts. Les avertissements ne sont lus pour l'instant que pour la région Canada.
{: .fs-5 .fw-300 }

MAD Zero-Strand conserve jusqu’à 180 lectures valides du pourcentage 12 V déjà reçues pendant les mises à jour normales de l’app, Siri ou du widget; il ne demande aucune actualisation supplémentaire. Il évalue le dernier niveau, les lectures faibles répétées et une baisse d’au moins 15 points sur 6 à 72 heures lorsque l’odomètre ne change pas. Le résultat est normal, surveillance, intervention bientôt ou critique. Touchez la ligne 12 V pour le voir ou exporter un diagnostic JSON anonyme. C’est un indicateur de risque explicable, pas une mesure de tension, un diagnostic ICCU ni une prédiction garantie de panne. Faites inspecter l’auto si les avertissements persistent.
{: .fs-5 .fw-300 }

## Hydro-Québec Peak Events (Québec)

For Hydro-Québec customers on the Winter Credit Option (CPC-D) or the Flex D rate (TPC-DPC), the app reads the winter peak events published in Hydro-Québec open data (dataset "evenements-pointe"). Turn it on in Settings > Hydro-Québec Peak Events and choose your offer. During a peak, home (AC) charging is paused, then resumed after the peak if the car is still plugged in; fast charging is never paused. A notification announces each new peak. Say "force charging" ("force la recharge") to charge anyway during the current peak.
{: .fs-5 .fw-300 }

The check runs on widget refreshes (the widget asks iOS to refresh at the peak start and end) and from Shortcuts with the parameter **peak** (or **pointe**). Peaks are announced in advance, so for reliable timing add Shortcuts automations at the usual peak start and end times (6 AM, 10 AM, 4 PM, 8 PM).
{: .fs-5 .fw-300 }

### Pointes Hydro-Québec

Pour les clients d'Hydro-Québec à l'option de crédit hivernal (CPC-D) ou au tarif Flex D (TPC-DPC), l'app lit les événements de pointe hivernaux publiés dans les données ouvertes d'Hydro-Québec (jeu de données « evenements-pointe »). Activez la fonction dans Réglages > Pointes Hydro-Québec et choisissez votre offre. Pendant une pointe, la recharge à domicile (CA) est suspendue, puis relancée après la pointe si l'auto est toujours branchée ; la recharge sur borne rapide n'est jamais suspendue. Une notification annonce chaque nouvelle pointe. Dites « force la recharge » pour recharger quand même pendant la pointe en cours.
{: .fs-5 .fw-300 }

La vérification se fait aux rafraîchissements du widget (qui demande à iOS de se rafraîchir au début et à la fin de la pointe) et depuis Raccourcis avec le paramètre **pointe**. Les pointes étant annoncées à l'avance, ajoutez pour plus de fiabilité des automatisations Raccourcis aux heures habituelles de début et de fin (6 h, 10 h, 16 h, 20 h).
{: .fs-5 .fw-300 }

## Best Time to Charge

Ask Siri "best time to charge" ("quand recharger?"): the app computes when to start charging at home so it finishes just before your departure (next calendar departure within 18 hours, else your usual departure time, 7 AM by default), preferably at night (from 11 PM, when grid demand is low) and before a Hydro-Québec peak when that feature is on. The estimate uses the energy needed to reach your charge limit and your home charger power (Settings > Best Time to Charge).
{: .fs-5 .fw-300 }

Optionally, the app can automatically delay a home charge that starts too early: it stops it and restarts it at the planned time. It only applies at the home position you save (button in the settings), never on public chargers. Scriptable cannot act at a given time by itself, so the restart happens on a widget refresh (requested for that time), a Shortcuts check with **best time** (or **meilleur moment**), or when you open the app. As a safety net, a notification comes 10 minutes after the planned start: tapping it opens the app, which restarts the charge. **The car's own scheduled charging (car menu or Bluelink app) remains the most reliable option.**
{: .fs-5 .fw-300 }

**Important limit:** iOS decides when a widget refreshes, so the app cannot guarantee the restart happens at the planned time. If iOS does not refresh the widget, the car stays stopped until the safety notification (10 minutes after the planned start) or until you open the app. Do not rely on this feature when the car must be charged by a precise time; check that it works with your own car before depending on it.
{: .fs-5 .fw-300 }

### Recharge au meilleur moment

Demandez à Siri « quand recharger? » : l'app calcule quand commencer la recharge à domicile pour qu'elle se termine juste avant votre départ (prochain départ du calendrier dans les 18 heures, sinon votre heure de départ habituelle, 7 h par défaut), de préférence la nuit (à partir de 23 h, quand le réseau est moins sollicité) et avant une pointe Hydro-Québec si cette fonction est activée. L'estimation se base sur l'énergie nécessaire pour atteindre votre limite de recharge et sur la puissance de votre borne (Réglages > Recharge au meilleur moment).
{: .fs-5 .fw-300 }

En option, l'app peut reporter automatiquement une recharge à domicile qui commence trop tôt : elle l'arrête puis la relance à l'heure prévue. Cela ne s'applique qu'à la position du domicile enregistrée (bouton dans les réglages), jamais sur une borne publique. Scriptable ne peut pas agir à une heure donnée : la relance se fait lors d'un rafraîchissement du widget (demandé pour cette heure), d'une vérification Raccourcis avec **meilleur moment**, ou à l'ouverture de l'app. Par sécurité, une notification arrive 10 minutes après l'heure prévue : la toucher ouvre l'app, qui relance la recharge. **La recharge programmée de l'auto (menu de l'auto ou app Bluelink) reste l'option la plus fiable.**
{: .fs-5 .fw-300 }

**Limite importante :** c'est iOS qui décide quand un widget se rafraîchit, donc l'app ne peut pas garantir que la relance se fait à l'heure prévue. Si iOS ne rafraîchit pas le widget, l'auto reste arrêtée jusqu'à la notification de sécurité (10 minutes après l'heure prévue) ou jusqu'à ce que vous ouvriez l'app. Ne comptez pas sur cette fonction quand l'auto doit être chargée à une heure précise, et vérifiez qu'elle fonctionne avec votre auto avant de vous y fier.
{: .fs-5 .fw-300 }
