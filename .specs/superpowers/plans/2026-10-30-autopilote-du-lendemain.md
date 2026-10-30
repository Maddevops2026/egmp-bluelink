# Autopilote du lendemain — Plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lire les événements du calendrier de la prochaine journée, estimer l'énergie requise (aller, entre-deux, retour) et recommander une cible de charge, par notification, par Siri et dans l'app.

**Architecture:** Un module de calculs purs (`tomorrowPlanCalculations.ts`, testé avec vitest) et un module d'orchestration (`tomorrowPlan.ts`) qui réutilise le calendrier de `precondition.ts`, le géocodage de `tripPlanner.ts`, `getTripConsumptions` de `ecoCoach.ts`, la météo de `weather.ts` et `computeChargePlan` de `smartCharge.ts`. Modes `notify` et `suggest` seulement ; le mode `auto` est reporté.

**Tech Stack:** TypeScript strict (Scriptable iOS), vitest, Prettier (120 colonnes, sans point-virgule, guillemets simples), i18n `t()`.

**Spec:** `.specs/superpowers/specs/2026-10-30-autopilote-du-lendemain-design.md`

## Global Constraints

- Branche locale `feature/tomorrow-autopilot` créée depuis la branche courante ; **jamais de push**. L'arbre de travail contient déjà des modifications non commitées d'autres chantiers : ne jamais utiliser `git add -A` ou `git add .`, seulement les fichiers nommés dans chaque tâche. Les messages de commit se terminent par `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Réserve par défaut **15 %**, cible arrondie au multiple de **5** supérieur, minimum **30**, maximum 100.
- Consommation **pessimiste** : la plus haute des consommations de l'historique à ±5 °C de la température prévue, sur 180 jours, au moins 3 échantillons (même filtre que `estimatePersonalRange`). Repli sans historique : consommation implicite de la voiture (`capacité × 100 / autonomie à 100 %`) × facteur froid **1,3 sous 0 °C, 1,15 sous 10 °C**, sinon 1.
- Repli de distance sans réseau : distance à vol d'oiseau × **1,3**, signalée dans le message.
- Cache de géocodage dans le Keychain, expiration **90 jours**, **50 entrées** maximum.
- Heure du récapitulatif par défaut **21** (h). Mode par défaut `notify`.
- Les titres et lieux d'événements ne sont jamais journalisés.
- Toutes les chaînes visibles via `t('tomorrow.*')` dans `en.ts` (référence) et `fr.ts`. Les valeurs enregistrées (`'notify'`, `'suggest'`) restent en anglais.
- Les distances et consommations suivent l'unité de la voiture (`getVehicleDistanceUnit`) : convertir les km des routes si l'unité est `mi`.
- Après chaque tâche : `npx vitest run` et `npx tsc` passent. Avant la dernière : `npm run lint`.

## Review Focus

1. Accès au calendrier refusé ou aucun calendrier : message clair, aucune exception.
2. Lieu multi-lignes (iOS met souvent « Nom\nAdresse ») : normalisé en une chaîne avant géocodage.
3. Événement dont le lieu n'est pas reconnu : listé dans le message ; si plus aucun événement n'est exploitable, message « aucun déplacement ».
4. Réseau indisponible pour les routes : repli à vol d'oiseau, signalé.
5. État de charge périmé, NaN, autonomie nulle ou consommation invalide : aucune cible chiffrée, message « inconnu », pas de division par zéro.

---

### Task 1: Calculs purs

**Files:**
- Create: `src/lib/tomorrowPlanCalculations.ts`
- Test: `tests/tomorrowPlan.test.ts`

**Interfaces:**
- Produces:
  - `normalizeEventLocation(raw: string | undefined): string | undefined` — lignes rognées, vides retirées, jointes par `', '`, 200 caractères max ; `undefined` si vide.
  - `interface LatLon { latitude: number; longitude: number }`
  - `buildLegs(origin: LatLon, stops: LatLon[]): { from: LatLon; to: LatLon }[]` — origine → stop 1 → … → stop N → origine ; liste vide si aucun stop.
  - `straightLineKm(a: LatLon, b: LatLon): number`
  - `consumptionForTemperature(samples: TripConsumption[], tempC: number, now: number): number | undefined` (kWh/100 unités)
  - `fallbackConsumption(capacityKwh: number, soc: number, range: number, tempC: number): number | undefined`
  - `interface TargetInput { distance: number; consumption: number; capacityKwh: number; reservePercent: number; usualLimit: number }`
  - `interface TargetResult { needPercent: number; target: number; verdict: 'ok' | 'raise' | 'needsFastCharge' }`
  - `requiredTarget(input: TargetInput): TargetResult | undefined`

- [ ] **Step 1: Écrire les tests (échouent)** dans `tests/tomorrowPlan.test.ts`, au style de `tests/departureAdvice.test.ts` (`import { describe, expect, it } from 'vitest'`) :
  - `normalizeEventLocation('Bureau\n  123 rue X\n\nMontréal')` → `'Bureau, 123 rue X, Montréal'` ; `'  \n '` → `undefined` ; `undefined` → `undefined` ; texte de 300 caractères → longueur 200.
  - `buildLegs(home, [a, b])` → 3 trajets `[home→a, a→b, b→home]` ; `buildLegs(home, [])` → `[]`.
  - `consumptionForTemperature` : 3 échantillons à 18, 22 et 25 kWh/100 km autour de −10 °C → `25` ; seulement 2 échantillons → `undefined` ; échantillon de 200 jours ignoré ; échantillon à 8 °C d'écart ignoré.
  - `fallbackConsumption(75, 50, 200, −10)` → `(75*100/400) * 1.3` ; `(75, 50, 200, 5)` → `×1.15` ; `(75, 50, 200, 15)` → `18.75` ; `soc = 0`, `range = 0`, `NaN` → `undefined`.
  - `requiredTarget({distance: 142, consumption: 25, capacityKwh: 75, reservePercent: 15, usualLimit: 80})` : besoin `35.5/75*100 ≈ 47.33 %`, +15 → 62.33 → cible `65`, verdict `'ok'`.
  - `usualLimit: 60` avec la même entrée → verdict `'raise'`, cible `65`.
  - Distance 0 → cible `30` (minimum), verdict `'ok'`.
  - Besoin + réserve > 100 (ex. distance 400) → verdict `'needsFastCharge'`, cible `100`.
  - Entrées invalides (distance négative, consommation 0, capacité NaN) → `undefined`.

- [ ] **Step 2: Lancer** `npx vitest run tests/tomorrowPlan.test.ts` — attendu : échec (module absent).

- [ ] **Step 3: Implémenter** `src/lib/tomorrowPlanCalculations.ts` avec les signatures ci-dessus. Haversine ou `distanceInMetres` de `src/lib/location.ts` pour `straightLineKm` (vérifier que `location.ts` s'importe sous vitest, sinon écrire la formule localement). `requiredTarget` : besoin% = `distance × consumption / 100 / capacityKwh × 100` ; `raw = besoin + reserve` ; `raw > 100` → `needsFastCharge` ; sinon cible = `max(30, ceil(raw / 5) × 5)` ; verdict `raise` si cible > `usualLimit`, sinon `ok`.

- [ ] **Step 4: Lancer** les mêmes tests — attendu : PASS.

- [ ] **Step 5: Commit** (branche `feature/tomorrow-autopilot` créée au préalable avec `git switch -c feature/tomorrow-autopilot`)

```bash
git add src/lib/tomorrowPlanCalculations.ts tests/tomorrowPlan.test.ts
git commit -m "feat: pure calculations for the tomorrow plan"
```

---

### Task 2: Collecte des données (calendrier, géocodage en cache, routes)

**Files:**
- Create: `src/lib/tomorrowPlan.ts`
- Modify: `src/lib/tripPlanner.ts` (exporter `getRoutes`, sans changer son comportement)
- Test: `tests/tomorrowPlanData.test.ts`

**Interfaces:**
- Consumes: Task 1 (`normalizeEventLocation`, `buildLegs`, `straightLineKm`, `LatLon`) ; `geocodeDestination(query): Promise<Place | undefined>` et `getRoutes(from, to, alternatives): Promise<{distanceKm; durationMinutes; points}[]>` de `tripPlanner.ts` ; `getPreconditionConfig(config)` de `config.ts`.
- Produces:
  - `interface DayEvent { title: string; start: number; location: string }`
  - `interface DayPlanData { events: DayEvent[]; unrecognized: string[]; legsKm: number[]; totalKm: number; usedFallback: boolean; firstDeparture?: number }`
  - `getDayEvents(config: Config, now: number): Promise<DayEvent[]>` — événements non « toute la journée », avec lieu, de la prochaine journée qui en contient (fenêtre de 36 h depuis `now`), calendriers selon `getPreconditionConfig`. Calendrier inaccessible → `[]`.
  - `geocodeCached(location: string, now: number): Promise<LatLon | undefined>` — cache Keychain `egmp-bluelink-tomorrow-geocache` (90 jours, 50 entrées, le plus ancien évincé).
  - `collectDayPlanData(config: Config, origin: LatLon, now: number): Promise<DayPlanData>`

- [ ] **Step 1: Écrire les tests (échouent)** dans `tests/tomorrowPlanData.test.ts` en simulant `Keychain` (globale Scriptable, `vi.stubGlobal`), `../src/lib/tripPlanner` et `../src/lib/precondition` avec `vi.mock` (voir `tests/departureAdviceIntegration.test.ts`) :
  - `geocodeCached` n'appelle `geocodeDestination` qu'une fois pour deux appels au même lieu ; une entrée de 91 jours est relancée ; le 51ᵉ lieu évince le plus ancien.
  - `collectDayPlanData` avec deux événements géocodés et `getRoutes` simulé → `legsKm` de longueur 3, `totalKm` égal à la somme, `usedFallback: false`.
  - `getRoutes` qui rejette → `usedFallback: true`, distance = `straightLineKm × 1.3`.
  - Un lieu que `geocodeDestination` ne reconnaît pas → présent dans `unrecognized`, absent des trajets.
  - `Calendar.forEvents` qui lève → `getDayEvents` renvoie `[]` sans exception.

- [ ] **Step 2: Lancer** `npx vitest run tests/tomorrowPlanData.test.ts` — attendu : échec.

- [ ] **Step 3: Implémenter** `getDayEvents` en reprenant le filtrage de `getNextCalendarDeparture` (`precondition.ts`, `CalendarEvent.between`, exclusion des événements toute la journée et passés) et en appliquant `normalizeEventLocation` sur `event.location` ; garder seulement la première journée civile qui contient un événement. `collectDayPlanData` : géocoder en série (politique Nominatim), puis `getRoutes(from, to, false)` par trajet, première route retenue ; en cas d'exception ou de liste vide, repli à vol d'oiseau × 1,3. Exporter `getRoutes` dans `tripPlanner.ts`.

- [ ] **Step 4: Lancer** `npx vitest run` et `npx tsc` — attendu : PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/tomorrowPlan.ts src/lib/tripPlanner.ts tests/tomorrowPlanData.test.ts
git commit -m "feat: collect calendar legs for the tomorrow plan"
```

---

### Task 3: Réglages et textes

**Files:**
- Modify: `src/config.ts` (interface `Config` ~ligne 140, `DEFAULT_CONFIG` ~ligne 512, nouvel écran près de `loadPreconditionConfigScreen` ~ligne 1640 ; enregistrement du nouvel écran là où les autres sont listés)
- Modify: `src/lib/i18n/en.ts`, `src/lib/i18n/fr.ts`
- Test: `tests/tomorrowPlanConfig.test.ts`

**Interfaces:**
- Produces:
  - `interface TomorrowPlanConfig { enabled: boolean; mode: 'notify' | 'suggest'; reservePercent: number; summaryHour: number }`, défauts `{ enabled: false, mode: 'notify', reservePercent: 15, summaryHour: 21 }`
  - `getTomorrowPlanConfig(config: Config): TomorrowPlanConfig` (fusion avec défauts, comme `getSmartChargeConfig`)
  - `loadTomorrowPlanConfigScreen()` ; les calendriers viennent de `preconditionConfig.calendars`, sans doublon de réglage.

- [ ] **Step 1: Test (échoue)** : `getTomorrowPlanConfig({} as Config)` renvoie les défauts ; une config partielle `{ tomorrowPlanConfig: { enabled: true } }` garde les autres défauts.
- [ ] **Step 2: Lancer** le test — attendu : échec.
- [ ] **Step 3: Implémenter** le type, les défauts, `getTomorrowPlanConfig` et l'écran de réglages sur le modèle de `loadPreconditionConfigScreen` (cases à cocher / champs numériques / liste via `mapDisplayValue` pour le mode). Ajouter les clés `config.tomorrow.*` et `tomorrow.*` utilisées par les tâches 4 et 5 : `tomorrow.title`, `tomorrow.summary` (nombre de déplacements, distance, température, cible, heure de fin), `tomorrow.noTrips`, `tomorrow.unrecognized`, `tomorrow.fallback`, `tomorrow.unknown`, `tomorrow.needsFastCharge`, `tomorrow.alreadyOk`, `tomorrow.apply`, `tomorrow.applied`, `tomorrow.restoreReminder`, `tomorrow.disclaimer`.
- [ ] **Step 4: Lancer** `npx vitest run` et `npx tsc` — attendu : PASS.
- [ ] **Step 5: Commit**

```bash
git add src/config.ts src/lib/i18n/en.ts src/lib/i18n/fr.ts tests/tomorrowPlanConfig.test.ts
git commit -m "feat: tomorrow plan settings and strings"
```

---

### Task 4: Verdict, message, notification du soir et Siri

**Files:**
- Modify: `src/lib/tomorrowPlan.ts`, `src/lib/smartCharge.ts` (`computeChargePlan` reçoit `targetOverride?: number`), `src/siri.ts`
- Test: `tests/tomorrowPlanSummary.test.ts`

**Interfaces:**
- Consumes: Tasks 1–3 ; `getWeather`, `getTemperatureAt`, `formatTemperature` (`weather.ts`) ; `getTripConsumptions(config, sessions)` (`ecoCoach.ts`) avec `readChargingSessions()` ; `getChargingLogConfig(config).batteryCapacityKwh` ; `isFreshStatus` (`practicalEstimates.ts`).
- Produces:
  - `interface TomorrowResult { message: string; target?: number; verdict?: 'ok' | 'raise' | 'needsFastCharge'; departure?: number }`
  - `computeTomorrowPlan(config: Config, status: Status, now: number): Promise<TomorrowResult>` — origine = position de la maison (`getSmartChargeConfig(config).home`) sinon position de la voiture ; température = `getTemperatureAt` à l'heure du premier départ ; limite habituelle = `status.status.chargeLimit?.acPercent`.
  - `runTomorrowPlanCheck(config: Config, status: Status, explicit: boolean): Promise<string>` — hors mode explicite, n'agit que si `enabled`, si l'heure locale ≥ `summaryHour`, et une seule fois par jour (clé Keychain `egmp-bluelink-tomorrow-sent` = date locale) ; envoie une `Notification` dont `scriptName = Script.name()`.
  - `computeChargePlan(config, status, targetOverride?: number)` (signature étendue, comportement inchangé sans le paramètre).
  - Siri : `{ words: ['plan', 'demain'], function: tomorrowPlan }` et `{ words: ['tomorrow', 'plan'], function: tomorrowPlan }`, placés avant `{ words: ['trajet'] ... }` pour ne pas être captés par la planification de trajet.

- [ ] **Step 1: Tests (échouent)** avec `weather`, `precondition` et `tomorrowPlan` simulés comme dans `tests/departureAdviceIntegration.test.ts` :
  - Journée de 2 événements géocodés, 142 km, −12 °C, historique de 3 échantillons à 25 → `target: 65`, `verdict: 'ok'`, `departure` = début du premier événement.
  - État de charge vieux de plus d'une heure ou `soc = NaN` → pas de `target`, message contenant la clé `tomorrow.unknown`.
  - Aucun événement exploitable → message `tomorrow.noTrips`, pas de `target`.
  - Un lieu non reconnu et un reconnu → message mentionnant le lieu non reconnu.
  - `usedFallback: true` → message contenant `tomorrow.fallback`.
  - `runTomorrowPlanCheck(…, false)` : désactivé → chaîne vide, aucune notification ; activé avant l'heure → rien ; activé après l'heure → une notification, un deuxième appel le même jour → rien de plus.
  - `computeChargePlan(config, status, 85)` utilise 85 comme cible (au lieu de `getChargeTarget`).
- [ ] **Step 2: Lancer** `npx vitest run tests/tomorrowPlanSummary.test.ts` — attendu : échec.
- [ ] **Step 3: Implémenter** `computeTomorrowPlan` (consommation : `consumptionForTemperature`, sinon `fallbackConsumption`, sinon inconnu) puis le message via `t('tomorrow.*')` ; câbler `runTomorrowPlanCheck` aux mêmes déclencheurs que `runSmartChargeCheck` (appel depuis `bestTimeToCharge` n'est pas nécessaire ; appeler depuis le chemin widget de `src/index.ts` et depuis la fonction Siri `tomorrowPlan`, qui passe `explicit = true`). Quand `target` existe, ajouter l'heure de fin de charge issue de `computeChargePlan(config, status, target)`.
- [ ] **Step 4: Lancer** `npx vitest run` et `npx tsc` — attendu : PASS.
- [ ] **Step 5: Commit**

```bash
git add src/lib/tomorrowPlan.ts src/lib/smartCharge.ts src/siri.ts src/index.ts tests/tomorrowPlanSummary.test.ts
git commit -m "feat: tomorrow plan summary, evening notification and Siri"
```

---

### Task 5: Écran de l'app et mode « suggérer »

**Files:**
- Create: `src/tomorrowPlanView.ts`
- Modify: `src/app.ts` (entrée de menu sur le modèle de `showPersonalRange`, ~ligne 59 et ~ligne 802)
- Test: `tests/tomorrowPlanView.test.ts`

**Interfaces:**
- Consumes: Task 4 (`computeTomorrowPlan`) ; `bl.processRequest('chargeLimit', { acPercent, dcPercent } as ChargeLimit, callback)` ; `confirm`/`OK` de `scriptable-utils`.
- Produces:
  - `showTomorrowPlan(bl: Bluelink): Promise<void>` — affiche le message ; en mode `suggest` et verdict `raise`, propose « Appliquer la cible N % ».
  - `applySuggestedTarget(bl: Bluelink, target: number, departure: number): Promise<boolean>` — enregistre la limite d'origine dans le Keychain (`egmp-bluelink-tomorrow-restore`) **avant** l'envoi, envoie `chargeLimit` (en conservant `dcPercent`), puis programme une notification à `departure + 30 min` : « Remettre la limite à X % » (`scriptName = Script.name()`). Échec d'envoi → efface l'entrée et la notification, renvoie `false`.

- [ ] **Step 1: Tests (échouent)** : `applySuggestedTarget` écrit la limite d'origine avant l'appel de commande (vérifier l'ordre) ; commande en échec → clé Keychain supprimée et `false` ; commande réussie → notification planifiée à `departure + 30 min` et `true`.
- [ ] **Step 2: Lancer** `npx vitest run tests/tomorrowPlanView.test.ts` — attendu : échec.
- [ ] **Step 3: Implémenter** les deux fonctions et l'entrée de menu ; inspirer la mise en page de `innovationView.ts`.
- [ ] **Step 4: Lancer** `npx vitest run` et `npx tsc` — attendu : PASS.
- [ ] **Step 5: Commit**

```bash
git add src/tomorrowPlanView.ts src/app.ts tests/tomorrowPlanView.test.ts
git commit -m "feat: tomorrow plan screen with suggested charge target"
```

---

### Task 6: Documentation et vérification finale

**Files:**
- Modify: `docs/pages/features.md` (nouvelle section bilingue « Autopilote du lendemain / Tomorrow plan », au même format que « Departure energy check »), `README.md` si les fonctions y sont listées

- [ ] **Step 1: Rédiger** la section : ce que ça fait, réglages, déclenchement (automatisation Raccourcis à 21 h, widget, Siri « plan de demain »), mention que les lieux sont envoyés à Open-Meteo/Nominatim, avertissement « estimation », limite iOS (Scriptable ne se planifie pas seul).
- [ ] **Step 2: Vérifier** `npx vitest run`, `npx tsc`, `npm run lint` (si le formatage échoue : `npm run format`, puis relancer) — attendu : tout passe.
- [ ] **Step 3: Compiler** (Git Bash) : `export PATH="$PWD/node_modules/.bin:$PATH"; source ./build.sh; build ./src/index.ts egmp-bluelink` — attendu : `build/egmp-bluelink.js` produit sans erreur.
- [ ] **Step 4: Commit**

```bash
git add docs/pages/features.md
git commit -m "docs: document the tomorrow plan"
```

---

## Autocontrôle

- **Couverture du design :** parcours stop-à-stop (T1–T2), cache de géocodage (T2), consommation pessimiste et repli (T1, T4), cible et verdicts (T1), `notify`/`suggest` avec restauration par rappel (T4–T5), déclencheurs Raccourcis/widget/Siri (T4), réglages et textes (T3), confidentialité (Contraintes), documentation (T6). `auto` volontairement absent.
- **Cohérence des types :** `LatLon`, `DayEvent`, `DayPlanData`, `TomorrowResult`, `TargetResult` et `getTomorrowPlanConfig` sont définis une seule fois et réutilisés avec les mêmes noms.
- **Hypothèses à vérifier à l'exécution :** `location.ts` s'importe sous vitest ; `getTripConsumptions` retourne déjà des kWh/100 dans l'unité de la voiture.
