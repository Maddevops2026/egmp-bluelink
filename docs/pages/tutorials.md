---
title: Tutorials
layout: home
nav_order: 4.5
---

# Tutorials / Tutoriels
{: .fs-9 }

Step by step guides for the widgets, Shortcuts, Siri, automations and the other functions of the app. Each tutorial is written in English, then in French. The other pages ([Widgets](./widgets.md), [Siri](./siri.md), [Automations](./automations.md), [App Features](./features.md)) stay the reference.
{: .fs-6 .fw-300 }

Des guides pas à pas pour les widgets, Raccourcis, Siri, les automatisations et les autres fonctions de l'app. Chaque tutoriel est d'abord en anglais, puis en français. Les autres pages restent la référence.
{: .fs-6 .fw-300 }

- [Before you start / Avant de commencer](#before-you-start--avant-de-commencer)
- [1. Add a home screen widget / Ajouter un widget d'écran d'accueil](#1-add-a-home-screen-widget--ajouter-un-widget-décran-daccueil)
- [2. Add a lock screen widget / Ajouter un widget d'écran verrouillé](#2-add-a-lock-screen-widget--ajouter-un-widget-décran-verrouillé)
- [3. Add the winter widget / Ajouter le widget d'hiver](#3-add-the-winter-widget--ajouter-le-widget-dhiver)
- [4. Install a shortcut / Installer un raccourci](#4-install-a-shortcut--installer-un-raccourci)
- [5. Talk to the car with Siri / Parler à l'auto avec Siri](#5-talk-to-the-car-with-siri--parler-à-lauto-avec-siri)
- [6. Create your own shortcut / Créer votre propre raccourci](#6-create-your-own-shortcut--créer-votre-propre-raccourci)
- [7. Set up an automation / Configurer une automatisation](#7-set-up-an-automation--configurer-une-automatisation)
- [8. Add a Control Center button / Ajouter un bouton au Centre de contrôle](#8-add-a-control-center-button--ajouter-un-bouton-au-centre-de-contrôle)
- [9. Other functions / Les autres fonctions](#9-other-functions--les-autres-fonctions)
{: .fs-5 .fw-300 }

## Before you start / Avant de commencer

1. Install the app by following the [Installation](./install.md) page, then open it once and sign in.
2. Open **Settings** in the app and check **Enable widget remote refresh**. Without it, widgets show stale data (see [Widgets](./widgets.md)).
3. To use the app in French, open Settings and choose the language (it follows the iPhone language by default).
{: .fs-5 .fw-300 }

1. Installez l'app en suivant la page [Installation](./install.md), puis ouvrez-la une fois et connectez-vous.
2. Ouvrez les **Réglages** de l'app et cochez **Enable widget remote refresh** (actualisation à distance des widgets). Sans cela, les widgets affichent des données périmées (voir [Widgets](./widgets.md)).
3. Pour utiliser l'app en français, ouvrez les Réglages et choisissez la langue (elle suit celle de l'iPhone par défaut).
{: .fs-5 .fw-300 }

---

## 1. Add a home screen widget / Ajouter un widget d'écran d'accueil

1. Press and hold an empty spot of your home screen until the icons shake.
2. Tap **+** at the top left, search for **Scriptable** and pick the **small** or **medium** size, then tap **Add Widget**.
3. While the icons still shake, tap the new widget (or press and hold it, then **Edit Widget**).
4. Next to **Script**, choose the app script (named `egmp-bluelink` by default). Leave **Parameter** empty.
5. Tap outside the widget. It shows the battery, the range and the charging state. Tapping it opens the app.
{: .fs-5 .fw-300 }

**Check:** the widget shows your car name and battery level within a few seconds. If it says there is an error, open the app once and sign in again.
{: .fs-5 .fw-300 }

1. Maintenez le doigt sur un espace vide de l'écran d'accueil jusqu'à ce que les icônes tremblent.
2. Touchez **+** en haut à gauche, cherchez **Scriptable** et choisissez la taille **petite** ou **moyenne**, puis **Ajouter le widget**.
3. Pendant que les icônes tremblent, touchez le nouveau widget (ou maintenez-le, puis **Modifier le widget**).
4. À côté de **Script**, choisissez le script de l'app (nommé `egmp-bluelink` par défaut). Laissez **Paramètre** vide.
5. Touchez en dehors du widget. Il affiche la batterie, l'autonomie et l'état de recharge. Le toucher ouvre l'app.
{: .fs-5 .fw-300 }

**Vérification :** le widget affiche le nom de l'auto et le niveau de batterie en quelques secondes. S'il indique une erreur, ouvrez l'app une fois et reconnectez-vous.
{: .fs-5 .fw-300 }

---

## 2. Add a lock screen widget / Ajouter un widget d'écran verrouillé

1. Lock the iPhone, wake it, then press and hold the lock screen. Tap **Customize** and choose **Lock Screen**.
2. Tap the area under the time for the circle and rectangle widgets, or the line above the time for the inline widget.
3. Search for **Scriptable**, pick the size you want and tap it to add it.
4. Tap the widget you just added, choose the app script and leave **Parameter** empty.
5. Tap **Done**.
{: .fs-5 .fw-300 }

Sizes: circle (battery only), rectangle (battery, range and charge end time), inline (above the time).
{: .fs-5 .fw-300 }

1. Verrouillez l'iPhone, réveillez-le, puis maintenez le doigt sur l'écran verrouillé. Touchez **Personnaliser** et choisissez **Écran verrouillé**.
2. Touchez la zone sous l'heure pour les widgets rond et rectangulaire, ou la ligne au-dessus de l'heure pour le widget en ligne.
3. Cherchez **Scriptable**, choisissez la taille voulue et touchez-la pour l'ajouter.
4. Touchez le widget ajouté, choisissez le script de l'app et laissez **Paramètre** vide.
5. Touchez **OK**.
{: .fs-5 .fw-300 }

Tailles : rond (batterie seulement), rectangulaire (batterie, autonomie et heure de fin de recharge), en ligne (au-dessus de l'heure).
{: .fs-5 .fw-300 }

---

## 3. Add the winter widget / Ajouter le widget d'hiver

1. Add a **small** or **medium** Scriptable widget on your home screen, as in tutorial 1.
2. Edit it, choose the app script and type **winter** in **Parameter**.
3. In the app, open **Settings > Winter Settings** to change the temperature that triggers the cold warning (-10 °C by default).
{: .fs-5 .fw-300 }

**Check:** the widget shows the outdoor temperature, and a warning when it is cold.
{: .fs-5 .fw-300 }

1. Ajoutez un widget Scriptable **petit** ou **moyen** sur l'écran d'accueil, comme au tutoriel 1.
2. Modifiez-le, choisissez le script de l'app et tapez **hiver** dans **Paramètre**.
3. Dans l'app, ouvrez **Réglages > Réglages d'hiver** pour changer la température qui déclenche l'avertissement de froid (-10 °C par défaut).
{: .fs-5 .fw-300 }

**Vérification :** le widget affiche la température extérieure, et un avertissement quand il fait froid.
{: .fs-5 .fw-300 }

---

## 4. Install a shortcut / Installer un raccourci

1. On the [Siri](./siri.md) page, tap the link of the shortcut you want (for example **Lock Car**) from your iPhone.
2. In the Shortcuts app, tap **Add Shortcut**.
3. If the shortcut asks to choose the script, pick the app script.
4. To test it, tap the shortcut once in the Shortcuts app. The car receives the command and Siri or a notification confirms it.
{: .fs-5 .fw-300 }

1. Sur la page [Siri](./siri.md), touchez depuis l'iPhone le lien du raccourci voulu (par exemple **Lock Car**).
2. Dans l'app Raccourcis, touchez **Ajouter le raccourci**.
3. Si le raccourci demande de choisir le script, choisissez celui de l'app.
4. Pour l'essayer, touchez le raccourci une fois dans l'app Raccourcis. L'auto reçoit la commande, et Siri ou une notification le confirme.
{: .fs-5 .fw-300 }

---

## 5. Talk to the car with Siri / Parler à l'auto avec Siri

1. Install the **Ask the Car** shortcut from the [Siri](./siri.md) page (tutorial 4).
2. Say **"Hey Siri, Ask the car"**. Siri asks **"What's the command?"**
3. Answer with a sentence, for example **"What is the status?"** or **"Warm the car"**. Siri reads the answer.
4. To unlock, say **"unlock"**, then confirm with **"confirm"** when Siri asks (the app never unlocks without it).
{: .fs-5 .fw-300 }

In French: say **"Dis Siri, demande à l'auto"**, then for example **"Quel est l'état?"**, **"Réchauffe l'auto"** or **"Je pars dans 10 minutes"**. The French phrases are listed on the [Siri](./siri.md) page.
{: .fs-5 .fw-300 }

The name of the shortcut is what you say to start it: rename it in the Shortcuts app if you prefer another phrase (for example "Ioniq").
{: .fs-5 .fw-300 }

1. Installez le raccourci **Ask the Car** depuis la page [Siri](./siri.md) (tutoriel 4).
2. Dites **« Dis Siri, demande à l'auto »**. Siri demande la commande.
3. Répondez par une phrase, par exemple **« Quel est l'état? »**, **« Réchauffe l'auto »** ou **« Je pars dans 10 minutes »**. Siri lit la réponse.
4. Pour déverrouiller, dites **« déverrouille »**, puis **« confirme »** quand Siri le demande (l'app ne déverrouille jamais sans confirmation).
{: .fs-5 .fw-300 }

Les phrases françaises reconnues sont listées sur la page [Siri](./siri.md). Le nom du raccourci est ce que vous dites pour le lancer : renommez-le dans l'app Raccourcis si vous préférez une autre phrase (par exemple « Ioniq »).
{: .fs-5 .fw-300 }

---

## 6. Create your own shortcut / Créer votre propre raccourci

Every command of the app can be sent from a shortcut. This one asks nothing and answers out loud, for example to hear if the car is plugged in.
{: .fs-5 .fw-300 }

1. In the Shortcuts app, tap **+** to create a shortcut and name it (for example "Is it plugged in").
2. Add the action **Run Script** (Scriptable) and choose the app script.
3. Tap **Parameter** and type the command, for example **plug reminder** (see the keyword lists on the [Siri](./siri.md) page).
4. Add the action **Speak Text** after it, using the result of **Run Script**.
5. Tap **Play** to test it, then say "Hey Siri" followed by its name.
{: .fs-5 .fw-300 }

Chaque commande de l'app peut être envoyée depuis un raccourci. Celui-ci ne demande rien et répond à voix haute, par exemple pour savoir si l'auto est branchée.
{: .fs-5 .fw-300 }

1. Dans l'app Raccourcis, touchez **+** pour créer un raccourci et nommez-le (par exemple « Est-elle branchée »).
2. Ajoutez l'action **Exécuter le script** (Scriptable) et choisissez le script de l'app.
3. Touchez **Paramètre** et tapez la commande, par exemple **rappel** (voir les listes de mots-clés sur la page [Siri](./siri.md)).
4. Ajoutez après elle l'action **Énoncer le texte**, avec le résultat de **Exécuter le script**.
5. Touchez **Lire** pour l'essayer, puis dites « Dis Siri » suivi de son nom.
{: .fs-5 .fw-300 }

---

## 7. Set up an automation / Configurer une automatisation

An automation runs a shortcut by itself when something happens. Example: remind you to plug in the car on cold evenings.
{: .fs-5 .fw-300 }

1. In **Settings > Winter Settings**, turn on the evening reminder and choose the time (9 PM by default).
2. In the Shortcuts app, create a shortcut with one action: **Run Script** (the app script) with the parameter **plug reminder**.
3. Open the **Automation** tab, tap **+**, then **Time of Day** and choose the reminder time.
4. Choose **Run Immediately** so that the iPhone does not ask each time, then pick the shortcut from step 2.
{: .fs-5 .fw-300 }

Other examples use the same four steps with another trigger or parameter: **departure** ("Alarm is stopped"), **parked** and **walk away** (CarPlay or Bluetooth "Is Disconnected"). See [Automations](./automations.md) for the details and the warnings (the walk away lock can lock you out).
{: .fs-5 .fw-300 }

Une automatisation lance un raccourci toute seule quand quelque chose se produit. Exemple : vous rappeler de brancher l'auto les soirs froids.
{: .fs-5 .fw-300 }

1. Dans **Réglages > Réglages d'hiver**, activez le rappel en soirée et choisissez l'heure (21 h par défaut).
2. Dans l'app Raccourcis, créez un raccourci avec une action : **Exécuter le script** (le script de l'app) avec le paramètre **rappel**.
3. Ouvrez l'onglet **Automatisation**, touchez **+**, puis **Heure de la journée** et choisissez l'heure du rappel.
4. Choisissez **Exécuter immédiatement** pour que l'iPhone ne demande pas à chaque fois, puis le raccourci de l'étape 2.
{: .fs-5 .fw-300 }

Les autres exemples suivent les mêmes quatre étapes avec un autre déclencheur ou paramètre : **départ** (« L'alarme est arrêtée »), **stationné** et **éloigné** (CarPlay ou Bluetooth « Est déconnecté »). Voir [Automations](./automations.md) pour les détails et les avertissements (le verrouillage en s'éloignant peut vous laisser enfermé dehors).
{: .fs-5 .fw-300 }

---

## 8. Add a Control Center button / Ajouter un bouton au Centre de contrôle

1. Install the shortcut you want as a button (tutorial 4), for example **Lock Car**.
2. Swipe down from the top right corner of the screen, then press and hold an empty area (or tap **+** at the top left).
3. Tap **Add a Control**, search for **Shortcut** and pick your shortcut.
4. Resize the control to a small circle. The icon is chosen for you.
{: .fs-5 .fw-300 }

See [Control Center](./control-center.md) for the screenshot.
{: .fs-5 .fw-300 }

1. Installez le raccourci voulu comme bouton (tutoriel 4), par exemple **Lock Car**.
2. Glissez vers le bas depuis le coin supérieur droit de l'écran, puis maintenez le doigt sur une zone vide (ou touchez **+** en haut à gauche).
3. Touchez **Ajouter un contrôle**, cherchez **Raccourci** et choisissez votre raccourci.
4. Réduisez le contrôle en petit cercle. L'icône est choisie automatiquement.
{: .fs-5 .fw-300 }

Voir [Control Center](./control-center.md) pour la capture d'écran.
{: .fs-5 .fw-300 }

---

## 9. Other functions / Les autres fonctions

These functions are in the app itself. Most are off by default: turn them on in **Settings** first. The details of each one are on the [App Features](./features.md) page.
{: .fs-5 .fw-300 }

Ces fonctions sont dans l'app. La plupart sont désactivées par défaut : activez-les d'abord dans les **Réglages**. Le détail de chacune est sur la page [App Features](./features.md).
{: .fs-5 .fw-300 }

### Charging Log / Journal de recharge

1. Open the app and tap **Charging Log** (**Journal de recharge**).
2. Open **Log settings** (**Réglages du journal**), turn on **Record charging sessions** and enter your home charging rate per kWh.
3. Charge the car as usual: sessions are recorded when the app or a widget refreshes. Come back to see the cost, the energy and the monthly report.
{: .fs-5 .fw-300 }

1. Ouvrez l'app et touchez **Journal de recharge**.
2. Ouvrez les **Réglages du journal**, activez l'enregistrement des séances de recharge et entrez votre tarif de recharge à domicile par kWh.
3. Rechargez comme d'habitude : les séances sont enregistrées quand l'app ou un widget se rafraîchit. Revenez voir le coût, l'énergie et le bilan du mois.
{: .fs-5 .fw-300 }

### Plan a Trip / Planifier un trajet

1. Open the app and tap **Plan a Trip** (**Planifier un trajet**).
2. Type the destination. The app shows the route, the fast chargers to stop at and the arrival time.
3. Pick an option at the end of the plan, for example to open the route in Maps or to share your arrival time by message.
{: .fs-5 .fw-300 }

By voice: "Hey Siri, Ask the car", then **"Trip to Québec"** (**« Trajet vers Québec »**).
{: .fs-5 .fw-300 }

1. Ouvrez l'app et touchez **Planifier un trajet**.
2. Tapez la destination. L'app affiche l'itinéraire, les bornes rapides où s'arrêter et l'heure d'arrivée.
3. Choisissez une option à la fin du plan, par exemple ouvrir l'itinéraire dans Plans ou partager votre heure d'arrivée par message.
{: .fs-5 .fw-300 }

À voix haute : « Dis Siri, demande à l'auto », puis **« Trajet vers Québec »**.
{: .fs-5 .fw-300 }

### Parking / Stationnement

1. Open the app and tap **Parking** (**Stationnement**).
2. Choose **Save the parking position here** after parking, **Walk back to the car (Maps)** to find it again, or **Start a parking meter timer** (the app reminds you before it ends).
{: .fs-5 .fw-300 }

By voice: **"Parking meter 2 hours"** (**« Parcomètre 2 heures »**) or **"Where is the car?"** (**« Où est l'auto? »**).
{: .fs-5 .fw-300 }

1. Ouvrez l'app et touchez **Stationnement**.
2. Choisissez d'enregistrer la position de stationnement ici après vous être garé, de revenir à l'auto à pied (Plans), ou de démarrer un minuteur de parcomètre (l'app vous prévient avant la fin).
{: .fs-5 .fw-300 }

À voix haute : **« Parcomètre 2 heures »** ou **« Où est l'auto? »**.
{: .fs-5 .fw-300 }

### Departure preconditioning / Préconditionnement des départs

1. Open **Settings > Departure Preconditioning** (**Réglages > Préconditionnement des départs**) and turn it on.
2. Pick the calendars to read, or leave them all selected.
3. Add a calendar event with a location. The climate starts before it, based on the forecast.
4. For on-time starts, add the **departure** automation (tutorial 7).
{: .fs-5 .fw-300 }

By voice, without a calendar: **"I'm leaving in 10 minutes"** (**« Je pars dans 10 minutes »**).
{: .fs-5 .fw-300 }

1. Ouvrez **Réglages > Préconditionnement des départs** et activez-le.
2. Choisissez les calendriers à lire, ou laissez-les tous cochés.
3. Ajoutez un événement au calendrier avec un lieu. La climatisation démarre avant, selon la météo prévue.
4. Pour un démarrage à l'heure, ajoutez l'automatisation **départ** (tutoriel 7).
{: .fs-5 .fw-300 }

À voix haute, sans calendrier : **« Je pars dans 10 minutes »**.
{: .fs-5 .fw-300 }

### Simplified mode / Mode simplifié

1. Open the app and tap **Simplified Mode** (**Mode simplifié**).
2. Tap a big button: status, lock, unlock (with a confirmation), warm, cool, stop the climate, start or stop charging. The result is read aloud.
3. To open the app directly in this mode, turn on the simplified mode in **Settings**. The buttons **Open the full app** and **Settings** (**Ouvrir l'app complète**, **Réglages**) bring you back.
{: .fs-5 .fw-300 }

1. Ouvrez l'app et touchez **Mode simplifié**.
2. Touchez un gros bouton : état, verrouiller, déverrouiller (avec confirmation), réchauffer, rafraîchir, arrêter la climatisation, démarrer ou arrêter la recharge. Le résultat est lu à voix haute.
3. Pour ouvrir l'app directement dans ce mode, activez le mode simplifié dans les **Réglages**. Les boutons **Ouvrir l'app complète** et **Réglages** permettent d'en sortir.
{: .fs-5 .fw-300 }

### Departure energy check / Bilan énergie avant départ

1. Open the app and tap **Departure energy check**.
2. Optional: type the total distance of the trip, return included, in the unit of your car, then tap **OK**. Leave the field empty to use only the calendar and the weather.
3. Read the result. It compares the range shown by the car with a 20 % margin and estimates the charge to the AC limit with your configured home charger. Missing or old data are named in the result.
4. To keep the calculation, choose **Record calculation** and confirm. At most 20 are kept, without location, VIN or calendar title.
{: .fs-5 .fw-300 }

The check sends no command to the car. The first time, iOS may ask for access to the calendar and to the location used for the weather.
{: .fs-5 .fw-300 }

1. Ouvrez l'app et touchez **Bilan énergie avant départ**.
2. Facultatif : tapez la distance totale du trajet, retour compris, dans l'unité de votre auto, puis touchez **OK**. Laissez le champ vide pour utiliser seulement le calendrier et la météo.
3. Lisez le résultat. Il compare l'autonomie affichée par l'auto avec une marge de 20 % et estime la recharge jusqu'à la limite CA avec la borne résidentielle configurée. Les données manquantes ou trop anciennes sont signalées.
4. Pour garder le calcul, choisissez **Enregistrer le calcul** et confirmez. Vingt calculs au maximum sont conservés, sans position, NIV ni titre de calendrier.
{: .fs-5 .fw-300 }

Le bilan n'envoie aucune commande à l'auto. La première fois, iOS peut demander l'accès au calendrier et à la position utilisée pour la météo.
{: .fs-5 .fw-300 }

### Trip scenario sandbox / Bac à sable de trajet

1. Open the app and tap **Trip scenario sandbox**.
2. In the first window, type the starting battery % (80 is proposed), the reserve % (20) and the distance in km (200), then tap **OK**.
3. In the second window, type the baseline consumption in kWh/100 km (20, measured at 20 °C and 90 km/h), the temperature in °C (20) and the speed in km/h (90), then tap **OK**.
4. Read the estimated range, consumption and energy. Open the sandbox again with other values to compare cases, for example -15 °C and 110 km/h.
{: .fs-5 .fw-300 }

The values proposed are examples, not the state of your car. Everything is in metric units, and the usable battery capacity comes from the charging log settings. It is an illustration, not a prediction: wind, terrain, traffic and heating are not included.
{: .fs-5 .fw-300 }

1. Ouvrez l'app et touchez **Bac à sable de trajet**.
2. Dans la première fenêtre, tapez la batterie au départ en % (80 est proposé), la réserve en % (20) et la distance en km (200), puis touchez **OK**.
3. Dans la deuxième, tapez la consommation de référence en kWh/100 km (20, mesurée à 20 °C et 90 km/h), la température en °C (20) et la vitesse en km/h (90), puis touchez **OK**.
4. Lisez l'autonomie, la consommation et l'énergie estimées. Rouvrez le bac à sable avec d'autres valeurs pour comparer des cas, par exemple -15 °C et 110 km/h.
{: .fs-5 .fw-300 }

Les valeurs proposées sont des exemples, pas l'état de votre auto. Tout est en unités métriques, et la capacité utile de la batterie vient des réglages du journal de recharge. C'est une illustration, pas une prévision : vent, relief, circulation et chauffage ne sont pas inclus.
{: .fs-5 .fw-300 }

### Split trip expenses / Partager les frais de trajet

1. Open the app and tap **Split trip expenses**.
2. In **Amounts**, type the expenses separated by **+**, for example **23.50+12** (same currency, two decimals at most).
3. In **Number of people**, type how many share the cost, the driver included if they pay too (1 to 99). Tap **OK**.
4. The app shows the total and what each person pays. When the cents do not divide evenly, some people pay one cent more.
{: .fs-5 .fw-300 }

Nothing is saved and no payment is sent.
{: .fs-5 .fw-300 }

1. Ouvrez l'app et touchez **Partager les frais de trajet**.
2. Dans **Montants**, tapez les dépenses séparées par **+**, par exemple **23,50+12** (une seule devise, deux décimales au plus).
3. Dans **Nombre de personnes**, tapez combien de personnes se partagent le coût, conducteur compris s'il paie aussi (de 1 à 99). Touchez **OK**.
4. L'app affiche le total et ce que chaque personne paie. Quand les cents ne se divisent pas également, certaines personnes paient un cent de plus.
{: .fs-5 .fw-300 }

Rien n'est enregistré et aucun paiement n'est envoyé.
{: .fs-5 .fw-300 }

### Breakdown kit / Kit de dépannage

1. Open the app and tap **Breakdown kit**. The safety checklist is shown.
2. Tap **Prepare an assistance card**. You can describe the problem in 200 characters or less, or leave it empty.
3. Check the card in the preview. To send it to roadside assistance, tap **Open share sheet** and choose how to send it.
{: .fs-5 .fw-300 }

The card adds no car data or location by itself: only what you typed. It is not a diagnosis. In case of smoke, fire or immediate danger, move away and call the emergency services.
{: .fs-5 .fw-300 }

1. Ouvrez l'app et touchez **Kit de dépannage**. La liste de sécurité s'affiche.
2. Touchez **Préparer une fiche d'assistance**. Vous pouvez décrire le problème en 200 caractères ou moins, ou laisser vide.
3. Vérifiez la fiche dans l'aperçu. Pour l'envoyer à l'assistance routière, touchez **Ouvrir les options de partage** et choisissez comment l'envoyer.
{: .fs-5 .fw-300 }

La fiche n'ajoute d'elle-même ni données de l'auto ni position : seulement ce que vous avez tapé. Ce n'est pas un diagnostic. En cas de fumée, de feu ou de danger immédiat, éloignez-vous et appelez les secours.
{: .fs-5 .fw-300 }

### Self-correcting forecasts / Prévisions qui se corrigent

1. Open the app, tap **Self-correcting forecasts — local** and choose **Record a forecast**.
2. Type a **profile** name for one car in comparable conditions, for example "Ioniq winter" (1 to 40 letters, digits, spaces, _ or -). Then type your **baseline** in kWh/100 km (between 5 and 100) and the **usable energy after reserve** in kWh.
3. Read the forecast, then choose **Save forecast locally**.
4. After the trip, open the screen again, choose **Add a trip observation**, pick the forecast and type the consumption shown by the car, in kWh/100 km.
5. Repeat on similar trips. From **three observations** of the same profile in the last 180 days, the next forecast corrects your baseline with the average observed ratio and shows the average error.
{: .fs-5 .fw-300 }

Metric units only, and the correction is experimental: weather, speed and route are not taken into account. **Delete forecast history** erases everything stored.
{: .fs-5 .fw-300 }

1. Ouvrez l'app, touchez **Prévisions qui se corrigent — local** et choisissez **Enregistrer une prévision**.
2. Tapez un nom de **profil** pour une auto dans des conditions comparables, par exemple « Ioniq hiver » (1 à 40 lettres, chiffres, espaces, _ ou -). Tapez ensuite votre **base** en kWh/100 km (entre 5 et 100) et l'**énergie utilisable après réserve** en kWh.
3. Lisez la prévision, puis choisissez **Enregistrer localement**.
4. Après le trajet, rouvrez l'écran, choisissez **Ajouter une observation**, sélectionnez la prévision et tapez la consommation indiquée par l'auto, en kWh/100 km.
5. Recommencez sur des trajets semblables. À partir de **trois observations** du même profil durant les 180 derniers jours, la prochaine prévision corrige votre base avec le rapport moyen observé et affiche l'erreur moyenne.
{: .fs-5 .fw-300 }

Unités métriques seulement, et la correction est expérimentale : la météo, la vitesse et le parcours ne sont pas pris en compte. **Effacer l'historique des prévisions** supprime tout ce qui est enregistré.
{: .fs-5 .fw-300 }

### Personal winter lab / Laboratoire d'hiver personnel

1. Open the app and tap **Personal winter lab**, then **Create an A/B experiment**. Give nicknames to the car and the route (no address), then enter the usable battery capacity, the route distance in km, the cabin temperature you aim for and two different preheating durations, for example 5 and 15 minutes.
2. On a cold day, right **before preheating**, choose **Begin an observation**. Enter the battery %, the odometer in km and the outdoor temperature. If the car is plugged in, also note the charger meter.
3. Preheat and drive yourself. The lab never sends a command to the car.
4. Right after driving, open the lab and choose **Finish the pending observation**: final battery %, final odometer, driving minutes and your comfort from 1 to 5.
5. Alternate A and B on comparable days. With three pairs (six observations), choose **Compare routines**.
{: .fs-5 .fw-300 }

The comparison is exploratory, never proof of savings. The rules for plugged trials and for pairing observations are on the [Winter lab](./winter-lab.md) page.
{: .fs-5 .fw-300 }

1. Ouvrez l'app et touchez **Personal winter lab** (**Laboratoire d'hiver personnel**), puis **Créer une expérience A/B**. Donnez des surnoms à l'auto et au parcours (sans adresse), puis entrez la capacité utile de la batterie, la distance du parcours en km, la température d'habitacle visée et deux durées de préchauffage différentes, par exemple 5 et 15 minutes.
2. Par temps froid, juste **avant de préchauffer**, choisissez **Commencer une observation**. Entrez le % de batterie, l'odomètre en km et la température extérieure. Si l'auto est branchée, notez aussi le compteur de la borne.
3. Préchauffez et conduisez vous-même. Le laboratoire n'envoie jamais de commande à l'auto.
4. Juste après la conduite, ouvrez le laboratoire et choisissez **Terminer l'observation en cours** : % final de batterie, odomètre final, minutes de conduite et confort de 1 à 5.
5. Alternez A et B lors de journées comparables. Avec trois paires (six observations), choisissez **Comparer les routines**.
{: .fs-5 .fw-300 }

Le bilan est exploratoire et ne prouve jamais une économie. Les règles des essais branchés et de l'appariement sont sur la page [Laboratoire d'hiver](./winter-lab.md).
{: .fs-5 .fw-300 }

### Home automation data / Données pour la domotique

1. In the Shortcuts app, create a shortcut and add the action **Run Script** (Scriptable) with the app script.
2. In **Parameter**, type exactly **home assistant json** (or **domotique json**), with nothing else.
3. Add the action **Show Result** after it, then tap **Play**. You get a JSON text with `schema`, `generatedAt`, `observedAt`, `stale`, `distanceUnit`, `batteryPercent`, `range`, `charging` and `pluggedIn`.
4. Optional: to feed Home Assistant, add an action that sends a web request (**Get Contents of URL**, method POST) to your webhook automation. Keep that URL secret.
{: .fs-5 .fw-300 }

The app only reads the status it already stored: it does not ask the car for a new one, and a measurement older than one hour is returned as `null` (refresh from a widget or the app first). The JSON has no VIN, credentials or location, and no command. Check `schema` and `stale` before using the data. If the parameter has any other text after these words, the app answers that the request is not supported.
{: .fs-5 .fw-300 }

1. Dans l'app Raccourcis, créez un raccourci et ajoutez l'action **Exécuter le script** (Scriptable) avec le script de l'app.
2. Dans **Paramètre**, tapez exactement **domotique json** (ou **home assistant json**), sans rien d'autre.
3. Ajoutez après elle l'action **Afficher le résultat**, puis touchez **Lire**. Vous obtenez un texte JSON avec `schema`, `generatedAt`, `observedAt`, `stale`, `distanceUnit`, `batteryPercent`, `range`, `charging` et `pluggedIn`.
4. Facultatif : pour alimenter Home Assistant, ajoutez une action qui envoie une requête web (**Obtenir le contenu de l'URL**, méthode POST) vers votre automatisation webhook. Gardez cette URL secrète.
{: .fs-5 .fw-300 }

L'app lit seulement l'état qu'elle a déjà enregistré : elle ne demande pas un nouvel état à l'auto, et une mesure vieille de plus d'une heure est renvoyée à `null` (rafraîchissez d'abord depuis un widget ou l'app). Le JSON ne contient ni NIV, ni identifiants, ni position, et aucune commande. Vérifiez `schema` et `stale` avant d'utiliser les données. Si le paramètre contient autre chose après ces mots, l'app répond que la demande n'est pas prise en charge.
{: .fs-5 .fw-300 }

### AI Copilot / Copilote IA

1. Get an API key from the Claude developer console (it is your own account and your own cost).
2. Open **Settings > AI Copilot** (**Copilote IA**), paste the key and turn on the copilot. The key stays in the iPhone Keychain only; your Bluelink login and PIN are never sent.
3. Ask Siri a question that is not a command, for example "Will I reach Sherbrooke with the heat on?". The copilot answers using the car data.
{: .fs-5 .fw-300 }

1. Obtenez une clé d'API dans la console développeur de Claude (c'est votre propre compte, à vos frais).
2. Ouvrez **Réglages > Copilote IA**, collez la clé et activez le copilote. La clé reste dans le trousseau de l'iPhone seulement; vos identifiants Bluelink et votre NIP ne sont jamais envoyés.
3. Posez à Siri une question qui n'est pas une commande, par exemple « Vais-je arriver à Sherbrooke avec le chauffage? ». Le copilote répond à partir des données de l'auto.
{: .fs-5 .fw-300 }
