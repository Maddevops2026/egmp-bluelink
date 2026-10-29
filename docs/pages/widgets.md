---
title: Widgets
layout: home
nav_order: 2
---

# Widget Support
{: .fs-9 }

Bluelink Scriptable supports  both Lockscreen and Homescreen widgets. 
{: .fs-6 .fw-300 }

All widgets provide single click access to the main app and all widgets allow for auto-updating of car data in the background.
{: .fs-5 .fw-300 }

{: .info-title }
> Remote Widget Refresh
>
> It should be noted that auto-updating of car data is "opt-in" you are required to check the setting "Enable widget remote refresh" in the settings screen to enable this feature. This feature will auto send intermittent remote status commands to the car to obtain up-to date data on the status of your car.
>
> This is required to get the latest data from the car directly, without enabling this setting it is likely your widget will always display stale data.
>
> 12V battery drain can occur if you send too many remote refresh commands. The defaults set in the app are very conservative for this reason. Only play with the advanced widget settings if you understand the potential consequences of sending too many commands.
{: .fs-5 .fw-300 }

## Home Screen Widgets

These widgets can be added to your homescreen. [See the apple instructions on how to do this](https://support.apple.com/en-ca/118610). These are larger widgets that can display more information and be placed on any homescreen of your choosing.
{: .fs-5 .fw-300 }

<table border="0" class="noBorder">
<tr>
<td width="40%">
<img src="../images/widget_home_big.png" width="500"/>
</td>
<td>
<p><b>Medium Size</b></p>
<p>Will display Car Name (Nick name if set, otherwise Model name) a large car image and  infromation on battery capacity and car range. If car is charging or plugged in - icons will display accordingly and the charging power and expected charge completion time will display. Finally the odometer and the last remote status check date/time will also be visible.</p>
</td>
</tr>
<tr>
<td>
<img src="../images/widget_home_small.png" width="150"/>
</td>
<td>
<p><b>Small Size</b></p>
<p>Will display a small car image and infromation on battery capacity and car range. If car is charging or plugged in - icons will display accordingly and the charging power and expected charge completion time will display. Finally the last remote status check date/time will also be visible.</p>
</td>

</tr>
</table>

## Lock Screen Widgets

These widgets can be added to your lockscreen. [See the apple instructions on how to do this](https://support.apple.com/en-ca/118610). These widgets are small, transparent and will match other apple lockscreen widgets (weather etc).
{: .fs-5 .fw-300 }

<table border="0" class="noBorder">

<tr>
<td width="40%">
<img src="../images/widget_lock_big.png" width="300"/>
</td>
<td>
<p><b>Large Size</b></p>
<p>Will display "battery circle" to reflect battery capacity. Plus display available range, exact percentage of battery capacity and, if charging, when charging will complete.</p>
<p>Note the car image will change based on if the car is charging or not.</p>
</td>
</tr>

<tr>
<td>
<img src="../images/widget_lock_small.png" width="100"/>
</td>
<td>
<p><b>Small Size</b></p>
<p>Will display just the "battery circle" to reflect battery capacity.</p>
<p>Note the car image will change based on if the car is charging or not.</p>
</td>

</tr>

<tr >
<td>
<img src="../images/widget_lock_inline.png" width="400"/>
</td>
<td>
<p><b>Inline Size</b></p>
<p>This widget is available for display above the time element on the homescreen</p>
<p>Will display a modified version of the "battery circle" with icons within it to indicate if charging / plugged in. The text will show range available and if charging when charging will complete</p>
</td>
</tr>

</table>

----

## Winter Widget

A home screen widget (small or medium) focused on cold weather: battery level, estimated range, outdoor temperature, plugged in / charging state, and a warning when it is cold ("plug in the car" when it is not plugged in, "reduced range" otherwise).
{: .fs-5 .fw-300 }

To use it, add a Scriptable widget, edit it, choose the app script and type **winter** in the "Parameter" field. The cold warning threshold is set in Settings > Winter Settings (-10 °C by default).
{: .fs-5 .fw-300 }

The outdoor temperature comes from the free [Open-Meteo](https://open-meteo.com) weather service, for the car location when the app knows it (after a "location" request), otherwise the iPhone location. It is cached for 30 minutes, and the widget uses the same Bluelink refresh schedule as the other widgets, so it does not add Bluelink API calls.
{: .fs-5 .fw-300 }

### Widget d'hiver

Un widget d'écran d'accueil (petit ou moyen) pensé pour le froid : niveau de batterie, autonomie estimée, température extérieure, état branché ou en recharge, et un avertissement par temps froid (« branchez l'auto » si elle n'est pas branchée, « autonomie réduite » sinon).
{: .fs-5 .fw-300 }

Pour l'utiliser, ajoutez un widget Scriptable, modifiez-le, choisissez le script de l'app et tapez **hiver** dans le champ « Paramètre ». Le seuil de l'avertissement de froid se règle dans Réglages > Réglages d'hiver (-10 °C par défaut).
{: .fs-5 .fw-300 }

La température extérieure vient du service météo gratuit [Open-Meteo](https://open-meteo.com), pour la position de l'auto quand l'app la connaît (après une demande de localisation), sinon celle de l'iPhone. Elle est gardée en cache 30 minutes, et le widget suit le même calendrier d'actualisation Bluelink que les autres widgets : il n'ajoute donc aucun appel à l'API Bluelink.
{: .fs-5 .fw-300 }
