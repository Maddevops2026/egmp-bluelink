---
title: Automations
layout: home
nav_order: 6
---

# Automations
{: .fs-9 }

Using IOS Shortcuts it is possible to configure a number of automations. A automation is a combination of a defined shortcut and then an IOS automation that will trigger that shortcut [based on a IOS supported event](https://support.apple.com/en-ca/guide/shortcuts/apd932ff833f/ios). Both the shortcut itself and the automation are created within the Shortcuts app.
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
