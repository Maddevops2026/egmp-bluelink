---
title: Siri / Shortcuts
layout: home
nav_order: 5
---

# Siri Shortcuts Support
{: .fs-9 }

The app supports direct Siri interaction via the "Shortcuts" IOS app. A collection of Shortcut download link are provided below. These can be used both while talking to Siri, or through interaction through the [IOS control center](./control-center.md).
{: .fs-5 .fw-300 }

New to this? Follow the [step by step tutorials](./tutorials.md). / Nouveau? Suivez les [tutoriels pas à pas](./tutorials.md).
{: .fs-5 .fw-300 }

## Common Commmands Shortcuts

These shortcuts can be used via Siri or through [Control Center](./control-center.md).

### Lock the Car - "Hey Siri, Lock the car"
[Install "Lock Car" Shortcut](https://www.icloud.com/shortcuts/5b569f78ef00452b9d7fe4455635d36d)
{: .fs-5 .fw-300 }

### UnLock the Car - "Hey Siri, Unlock the car"
[Install "Unlock the Car" Shortcut](https://www.icloud.com/shortcuts/631cb0865dfc4358837485410eb2a46f)
{: .fs-5 .fw-300 }

### Warm the Car - "Hey Siri, warm the car"
[Install "Warm the Car" Shortcut](https://www.icloud.com/shortcuts/ea24582e07e44edea66b0d7a9773ea75)
{: .fs-5 .fw-300 }

### Cool the Car - "Hey Siri, Cool the car"
[Install "Cool the Car" Shortcut](https://www.icloud.com/shortcuts/486487c8d3c841feb9d4b46476eef294)
{: .fs-5 .fw-300 }



## Ask the Car Shortcut
[Install "Ask the Car" Shortcut](https://www.icloud.com/shortcuts/b3bd704fa2bf4c6dabceec096c291342)
{: .fs-5 .fw-300 }

Once installed, interact with the shortcut by saying **"Hey Siri, Ask the car"**. Siri will respond by asking **"Whats the Command?"** and you can reply with a natural text string, which will be passed to the app. The app identifies the commands by matching specific keywords, listed below.
{: .fs-5 .fw-300 }

A interaction starts by you asking Siri to run the shortcut name, in this case its named "Start the Car", hence an interaction is like: 
{: .fs-5 .fw-300 }

**You: "Hey Siri, Ask the car"**  *(This runs the shortcut)*  
**Siri: "Whats the Command?"**  *(The shortcut prompts for some input)*    
**You: "What's the status of the car?"**  *(Your input will be sent to the app)*   
**Siri: "Your Ioniq 5's battery is at 75% and locked. Your car is also charging at 6kw and will be finished at 9pm"** *(This is the response from the app that Siri will read to you)*
{: .fs-5 .fw-400 }

You can change the name of the shortcut, or the command prompt - just remember if you change the name - thats what you have to say to start the interation.
{: .fs-5 .fw-300 }

## Supported Keywords

The following keywords are supported:
{: .fs-5 .fw-400 }

### Status

This will return the latest status of the car from the Bluelink API. Typically this will be a sentence stating charge status, if the car is locked and if the car is charging (and if it is when it will finish charging).
{: .fs-5 .fw-400 }

Example: "What's the **status** of the car?"
{: .fs-5 .fw-400 }

### Remote Status

This will issue a remote status command to the car to get the latest updated information. Once issued a normal status command will need to be issued approx 30 seconds later to retrieve this information
{: .fs-5 .fw-400 }

Example: "What's the **remote status** of the car?"
{: .fs-5 .fw-400 }

### Tomorrow plan

Reads the calendar of the next day with trips and gives the distance, the forecast temperature and the recommended charge target (see [Tomorrow plan](./features.md)). Sends no command to the car.
{: .fs-5 .fw-400 }

Example: "What's the **tomorrow plan**?"
{: .fs-5 .fw-400 }

### Lock

This will issue a remote lock command to the car
{: .fs-5 .fw-400 }

Example: "Please **lock** the car?"
{: .fs-5 .fw-400 }

### Unlock

This will issue a remote un-lock command to the car
{: .fs-5 .fw-400 }

Example: "Please **unlock** the car?"
{: .fs-5 .fw-400 }

By default the app asks for a spoken confirmation before unlocking: Siri replies "say confirm within the next minute", then run the shortcut again and say "**confirm**" (or "**cancel**"). A sentence that already contains the confirmation, such as "unlock, I confirm", unlocks right away. This lets a Shortcut ask for confirmation itself (with a "Show Alert" action) and then pass "unlock confirm" to the app. The confirmation can be turned off in Settings > "Ask for confirmation before unlocking with Siri".
{: .fs-5 .fw-400 }

### Cool

This will issue a remote command to pre-cool the car.
{: .fs-5 .fw-400 }

Example: "Can you start **cooling** the car?"
{: .fs-5 .fw-400 }

### Warm

This will issue a remote command to pre-heat the car.
{: .fs-5 .fw-400 }

Example: "Can you start **warming** the car?"
{: .fs-5 .fw-400 }

### Storm mode

This will start storm mode: maximum front and rear defrost (the rear defrost also heats the side mirrors), heated steering wheel, all heated seats on high and the maximum temperature. The duration is set in Settings > Winter Settings (15 minutes by default). In the app it is the "Storm mode" climate option, which asks for a confirmation.
{: .fs-5 .fw-400 }

Example: "Start **storm** mode"
{: .fs-5 .fw-400 }

### Climate off

This will issue a remote command to stop the climate controls in the car.
{: .fs-5 .fw-400 }

Example: "Turn the **climate off** please"
{: .fs-5 .fw-400 }

### Custom Climate Start

this will issue a remote command to start the climate controls based on your confiured custom climate configuration (created within the settings screens). This option is triggered based on the word "climate" plus the name of the custom climate configuration. 

As an example, given a custom climate configuration named "Super Hot" you would say:

Example "Turn on **climate super hot** please"

### Start charging

This will issue a remote command to start charging the car.
{: .fs-5 .fw-400 }

Example: "**Start charging** the car"
{: .fs-5 .fw-400 }

### Stop charging

This will issue a remote command to stop charging the car.
{: .fs-5 .fw-400 }

Example: "**Stop charging** the car"
{: .fs-5 .fw-400 }

### Set Charge Limits
This will issue a remote command to set the named charge limit of the car (i.e. percentage of battery to stop charging at).
{: .fs-5 .fw-400 }

Example: "Set **Charge Limit RoadTrip**"
{: .fs-5 .fw-400 }

### Data
This is a advanced keyword that can be used in IOS Shortcuts so that the status of the car can be extracted into a Shortcut Dictionary for further use. This data can then be used in whatever condition is desired. For example you could define a shortcut that checks every night the cars range against known calendar entries and alerts if a road-trip is planned and the range is low.
{: .fs-5 .fw-400 }

The data extracted is in the following format 

```
{
    "car": {
        "id": string,
        "vin": string,
        "nickName": string,
        "modelName": string,
        "modelYear": string,
        "modelColour": string,
        "modelTrim": string
    },
    "status": {
        "lastStatusCheck": int # epoch_milliseconds_since_last_api_status,
        "lastRemoteStatusCheck": int # <epoch_milliseconds_since_last_remote_api_status>,
        "isCharging": boolean,
        "isPluggedIn": boolean,
        "chargingPower": int,
        "remainingChargeTimeMins": int,
        "range": int,
        "locked": boolean,
        "climate": boolean,
        "soc": int,
        "twelveSoc": int,
        "odometer": float,
        "location": {
            "latitude": string,
            "longitude": string
        },
        "chargeLimit": {
            "dcPercent": int,
            "acPercent": int
        }
    }
}
```

Example: "**data**"
{: .fs-5 .fw-400 }
## Commandes en français

Quand l'iPhone est en français, l'app reconnaît aussi les phrases françaises et Siri répond en français (la langue suit le réglage « Langue » de l'app). Les mots-clés sont reconnus sans tenir compte des majuscules ni des accents : « état » et « etat » donnent le même résultat.
{: .fs-5 .fw-300 }

| Phrase (exemple) | Mot-clé reconnu | Action |
|---|---|---|
| « Quel est l'**état** de l'auto? » | état, statut | État de l'auto |
| « **Actualise** l'état », « **État à distance** » | actualise, état + distance | Demande d'état à distance |
| « **Réchauffe** l'auto », « Démarre le **chauffage** » | chauffe, démarre / allume / lance + chauffage | Préchauffage |
| « **Climatise** l'auto », « Démarre la **clim** » | climatise, rafraîchi, démarre / allume / lance + clim | Rafraîchissement |
| « **Arrête** la **clim**atisation », « Éteins le chauffage » | arrêt / éteins / ferme / coupe + clim / chauff | Arrêt de la climatisation |
| « **Verrouille** l'auto », « Barre l'auto » | verrouill, barre | Verrouillage |
| « **Déverrouille** l'auto », « Débarre l'auto » | déverrouill, débarr | Déverrouillage (avec confirmation) |
| « **Confirme** », « **Annule** » | confirm, annul | Confirme ou annule le déverrouillage |
| « **Démarre** la **recharge** » | démarre / commence / lance + recharge | Démarrage de la recharge |
| « **Arrête** la **recharge** » | arrêt / stop / suspend + recharge | Arrêt de la recharge |
| « **Clim**atisation Matin » | nom + clim | Climatisation personnalisée « Matin » |
| « **Limite** de **recharge** Maison » | nom + limite + recharge | Limite de recharge « Maison » |
| « Je **pars** dans 10 minutes », « Je **pars** à 7 h 30 » | pars, quitte, départ + dans | Chauffe ou rafraîchit l'auto pour l'heure du départ |
| « Prépare l'auto pour mon **départ** » | départ | Préconditionnement du prochain départ du calendrier |
| « Va-t-il **neig**er cette nuit? » | neige | Vérifie la neige prévue cette nuit (alerte de déneigement) |
| « **Santé** de l'auto », « Pression des **pneu**s » | santé, pneu | Résumé des avertissements du véhicule |
| « **Stationné** » | stationn | Enregistre la position de l'iPhone comme position de l'auto |
| « **Éloigné** » | éloign | Alerte ou verrouille si l'auto n'est pas verrouillée et que vous êtes loin (jamais de déverrouillage) |
| « **Bilan** du mois » | bilan | Bilan du mois en cours et du mois précédent |
| « **Plan** de **demain** » | plan + demain | Distance de la prochaine journée avec déplacements et cible de charge recommandée |
| « Y a-t-il une **pointe** demain? » | pointe | Prochaine pointe Hydro-Québec (et suspension / reprise de la recharge si activé) |
| « **Force** la **recharge** » | force + recharge | Lance la recharge en ignorant la pointe en cours |
| « **Quand** **recharge**r? », « **Meilleur moment** pour recharger » | quand + recharge, meilleur moment | Heure idéale pour recharger (et relance d'une recharge reportée) |
| « **Partage** mon **arrivée** vers Québec » | partage + arrivée | Message d'heure d'arrivée (arrêts de recharge compris), à envoyer par un raccourci |
| « **Début** de **trajet** d'affaires, réunion client » | début + trajet | Commence un trajet du registre de kilométrage (motif) |
| « **Fin** de **trajet** à Laval » | fin + trajet | Termine le trajet (destination) |
| « **Trajet** vers Québec », « Itinéraire pour Sherbrooke » | trajet, itinéraire | Plan du trajet avec arrêts aux bornes rapides du Circuit électrique |
| « **Entretien** de l'auto » | entretien | Prochains entretiens (kilométrage réel) et pneus d'hiver |
| « **Où est** l'**auto**? » | où est + auto | Adresse où l'auto est stationnée |
| « **Parcomètre** 2 heures » | parcomètre | Minuteur de parcomètre avec rappel avant l'expiration |
| « Mode **V2L** » | v2l | Surveillance de la batterie pendant le V2L (ou son état si elle est en cours) |
| « Mode **camping** » | camping | Surveillance de la batterie pour la nuit et consignes de sécurité |
| « **Arrête** la **surveillance** » | arrêt + surveillance | Arrête la surveillance V2L / camping |
| « **Mode tempête** » | tempête | Dégivrage maximal, volant, sièges et rétroviseurs chauffants |
| « **Rappel** », « Est-ce que l'auto est **branché**e? » | rappel, branché | Vérification du rappel « oubli de brancher » |
| « **Données** » | données | Données brutes (pour Raccourcis) |
{: .fs-5 .fw-300 }

Pour une climatisation personnalisée, dites « climatisation » suivi du nom (pas « climatise », qui lance le rafraîchissement par défaut). Une question comme « Est-ce que l'auto est verrouillée? » donne l'état de l'auto : elle ne verrouille ni ne déverrouille jamais l'auto.
{: .fs-5 .fw-300 }

Le déverrouillage demande une confirmation : Siri répond « dites confirme dans la prochaine minute ». Relancez le raccourci et dites « confirme » (ou « annule »). Une phrase qui contient déjà la confirmation, comme « déverrouille, je confirme », déverrouille tout de suite : un raccourci peut donc poser la question lui-même (action « Afficher une alerte »), puis envoyer « déverrouille confirme » à l'app.
{: .fs-5 .fw-300 }
