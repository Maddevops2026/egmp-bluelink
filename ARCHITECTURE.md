# Architecture

> Destiné aux développeurs qui modifient le code. Pour l'utilisation de l'app, voir le [site utilisateur](https://bluelink.andyfase.com) ; pour les commandes de build et de test, voir [README.md](./README.md) et [CONTRIBUTING.md](./CONTRIBUTING.md). Ce document explique *pourquoi* le code est découpé ainsi, et où se trouve chaque responsabilité.

Dernière vérification : version `v1.15.1` (`src/version.json`), 49 fichiers de tests, 299 tests (`npx vitest run`).

## 1. Contexte et contraintes

L'app est un **script unique** pour [Scriptable](https://scriptable.app/) (iOS). Ces contraintes déterminent presque toutes les décisions ci-dessous :

- **Un seul fichier JavaScript** est livré (`build/egmp-bluelink.js`), généré par Rollup. Il sert à l'app, aux widgets (écran d'accueil et verrouillé), à Siri et aux Raccourcis.
- **Pas de backend** ni d'application compagnon. Les seules sorties réseau sont les API Bluelink de la région de l'utilisateur et, pour les fonctions optionnelles, des API publiques (OSRM, Open-Meteo, Nominatim, données ouvertes d'Hydro-Québec et de Circuit électrique, fournisseur d'IA choisi par l'utilisateur).
- **Pas de SDK Node ni de `fetch`** : les requêtes HTTP passent par la classe `Request` de Scriptable. C'est pour cela que le client IA est écrit à la main dans [src/lib/aiProvider.ts](./src/lib/aiProvider.ts).
- **Persistance uniquement dans le Keychain** de Scriptable. Aucun autre stockage.
- **Les widgets et Siri ne doivent jamais afficher d'interface interactive** : ils s'exécutent en arrière-plan, avec une authentification bloquante.

## 2. Vue d'ensemble

```mermaid
flowchart TD
  subgraph Points d'entrée
    IDX[src/index.ts<br/>choix du contexte]
    APP[app.ts<br/>interface principale]
    WID[widget.ts<br/>widgets]
    SIRI[siri.ts<br/>Siri / Raccourcis]
  end

  subgraph Écrans spécialisés
    VIEWS[*View.ts<br/>écrans : hiver, charge, santé batterie, innovation...]
  end

  subgraph Logique métier (pure quand possible)
    LIB[src/lib/*.ts<br/>calculs, validation, journaux, copilote]
  end

  subgraph Accès véhicule
    BL[lib/bluelink.ts<br/>sélection de la région]
    REG[lib/bluelink-regions/base.ts<br/>+ sous-classes par région]
  end

  KC[(Keychain Scriptable)]
  EXT[API externes<br/>Bluelink, OSRM, Open-Meteo, IA...]

  IDX --> APP & WID & SIRI
  APP --> VIEWS
  VIEWS --> LIB
  APP & WID & SIRI --> BL --> REG --> EXT
  LIB --> KC
  REG --> KC
```

Le point d'entrée choisit son chemin d'après les globales de Scriptable (`config.runsInWidget`, `config.runsWithSiri`, `config.widgetFamily`, `args.shortcutParameter`) :

| Contexte | Fichier | Comportement |
| --- | --- | --- |
| Application | [src/app.ts](./src/app.ts) (`createApp`) | Interface interactive ; rafraîchit l'authentification sans bloquer. |
| Widget | [src/widget.ts](./src/widget.ts) | Une construction par famille (petit, moyen, verrouillé) ; erreurs via `createErrorWidget`. |
| Siri / Raccourcis | [src/siri.ts](./src/siri.ts) (`processSiriRequest`) | Renvoie du texte via `Script.setShortcutOutput`. Aucune interface. |

Si une connexion passe par une webview, `bl.needRestart()` relance l'app avec `URLScheme.forRunningScript()`.

## 3. Couche véhicule (API régionales)

[src/lib/bluelink.ts](./src/lib/bluelink.ts) (`initRegionalBluelink`) vérifie le couple constructeur / région dans `regionSupport`, puis instancie la bonne sous-classe. Les États-Unis ont deux classes distinctes : Hyundai ([usa.ts](./src/lib/bluelink-regions/usa.ts)) et Kia ([usa-kia.ts](./src/lib/bluelink-regions/usa-kia.ts)).

Décisions :

- **Une sous-classe par région, toutes héritées de `Bluelink`** ([base.ts](./src/lib/bluelink-regions/base.ts)). `base.ts` porte les cookies, la conservation de la dernière requête pour le débogage, les nouvelles tentatives (`recoverRequestForRetry`), le cache et le caviardage des en-têtes. Les sous-classes ne redéfinissent que les appels d'API.
- **Deux méthodes publiques seulement pour l'interface** : `getStatus(forceUpdate, noCache, location)`, mise en cache et rafraîchie après `statusCheckInterval`, et `processRequest(type, input, callback)`, qui envoie une commande et appelle `callback(isComplete, didSucceed, data)` toutes les 500 ms.
- **Formes communes** : chaque réponse régionale est convertie en `BluelinkCar` / `BluelinkStatus`. Les couches supérieures ne connaissent jamais le format d'une région.
- **Signature Europe** : [europe-crypto.ts](./src/lib/bluelink-regions/europe-crypto.ts) isole la cryptographie propre à l'Europe.
- **Données factices** : [mock.ts](./src/lib/bluelink-regions/mock.ts) fournit une voiture et un statut sans compte, utiles aux tests.
- **HTTPS obligatoire** : la couche commune refuse toute URL Bluelink qui n'est pas en HTTPS.

Pour ajouter une région, voir [ONBOARDING.md](./ONBOARDING.md#ajouter-une-région) et [CONTRIBUTING.md](./CONTRIBUTING.md).

## 4. Logique métier et écrans

Le dépôt suit une séparation simple :

- **`src/lib/*.ts`** contient la logique : calculs, validation, journaux, parsing. Quand c'est possible, ces fichiers sont **purs** (pas d'accès à Scriptable ni au réseau), donc testables sous Node.
- **`src/*View.ts`** contient les écrans (tableaux `UITable`, menus). Ils appellent la logique et affichent le résultat.

Exemples :

| Domaine | Logique | Écran |
| --- | --- | --- |
| Journal de recharge | [chargingLog.ts](./src/lib/chargingLog.ts) | [chargingLogView.ts](./src/chargingLogView.ts) |
| Santé de la batterie | [batteryHealth.ts](./src/lib/batteryHealth.ts) | [batteryHealthView.ts](./src/batteryHealthView.ts) |
| Suite MAD (expérimentale) | [madInnovations.ts](./src/lib/madInnovations.ts), [madInnovationsNext.ts](./src/lib/madInnovationsNext.ts), [madInnovationsThird.ts](./src/lib/madInnovationsThird.ts) | [innovationView.ts](./src/innovationView.ts) |
| Laboratoire d'apprentissage | [learningLab.ts](./src/lib/learningLab.ts) | [learningLabView.ts](./src/learningLabView.ts) |
| Outils de décision | [decisionTrace.ts](./src/lib/decisionTrace.ts), [sharedCharging.ts](./src/lib/sharedCharging.ts) | [decisionToolsView.ts](./src/decisionToolsView.ts) |

Les fonctions **désactivées par défaut** (suite MAD, copilote, garde de batterie) restent des modules à part, pour que le cœur de l'app ne dépende pas d'elles.

### Copilote IA

[copilot.ts](./src/lib/copilot.ts) construit le contexte de la voiture et appelle le fournisseur. [aiProvider.ts](./src/lib/aiProvider.ts) contient un adaptateur par fournisseur (`buildAiRequest`, `extractAiText`). Les fournisseurs possibles sont `claude`, `openai`, `gemini`, `muse` et `custom` (HTTPS uniquement). Chaque fournisseur a sa clé dans le Keychain ([copilotKey.ts](./src/lib/copilotKey.ts)). Les identifiants Bluelink, le NIP, le NIV et la position GPS ne sont jamais envoyés.

## 5. Persistance

Tout passe par le `Keychain` de Scriptable. Les clés sont suffixées par le nom du script (`getCacheKey` pour le mode multi-voitures).

| Donnée | Clé ou préfixe | Module |
| --- | --- | --- |
| Configuration | `egmp-bluelink-config` | `getConfig` / `setConfig` dans [config.ts](./src/config.ts) |
| Cache voiture et statut | `egmp-bluelink-cache` | [base.ts](./src/lib/bluelink-regions/base.ts) |
| État des widgets | `egmp-bluelink-widget` | [widget.ts](./src/widget.ts) |
| Clés IA | `egmp-bluelink-ai-key-<fournisseur>-…` | [copilotKey.ts](./src/lib/copilotKey.ts) |
| Autres fonctions | préfixes listés | [reset.ts](./src/reset.ts) |

**Règle :** toute nouvelle clé doit figurer dans `feature_key_prefixes` de [src/reset.ts](./src/reset.ts), sinon l'utilitaire de réinitialisation ne l'efface pas. Les identifiants et le NIP ne doivent jamais être déplacés ni lus autrement qu'aujourd'hui.

## 6. Journalisation et confidentialité

[src/lib/logger.ts](./src/lib/logger.ts) écrit trois journaux : API Bluelink (`getBluelinkLogger`), widget et application (`getAppLogger` dans [util.ts](./src/lib/util.ts)). Le caviardage se fait **avant l'écriture**, et la lecture (`readAndRedact`) le réapplique. Si vous journalisez un nouveau champ sensible (jeton, identifiant, NIV, position), ajoutez-le au caviardage et couvrez-le par un test.

Le caviardage est appliqué avant l'écriture (`Logger.log`, qui appelle `redactSensitiveText`), donc un fichier ne contient jamais de secret connu, même lu sans `readAndRedact`. Le partage depuis `index.ts` passe par `readAndRedact`. Gardez malgré tout les secrets hors des messages d'erreur : le caviardage ne couvre que les motifs connus.

## 7. Interface et langues

- Toute chaîne visible passe par `t('clé', { param })` de [src/lib/i18n](./src/lib/i18n). `en.ts` est la référence, `fr.ts` traduit, une clé absente revient à l'anglais.
- Les valeurs enregistrées restent en anglais ; seul leur affichage est traduit (`mapDisplayValue`).
- [src/lib/theme.ts](./src/lib/theme.ts) : `widgetColor` suit le réglage de thème des widgets, `statusColor` suit le mode de l'iPhone.
- `applyDisplayPreferences(config)` (dans `config.ts`) applique langue et thème ; il doit être appelé dès que la configuration est chargée.
- La boîte à outils d'interface est dans [src/lib/scriptable-utils](./src/lib/scriptable-utils) (`getTable`, `quickOptions`, `textInput`, etc.).

## 8. Versions et mise à jour

[src/version.json](./src/version.json) contient la version de release, incrémentée par les mainteneurs avant chaque publication. `Version.promptForUpdate` compare les numéros majeur et mineur avec la dernière release GitHub. L'asset de release doit s'appeler `egmp-bluelink.js` (voir [version.ts](./src/lib/version.ts)).

## 9. Build et qualité

```mermaid
flowchart LR
  SRC[src/*.ts] -->|Rollup + terser| BUILD[build/egmp-bluelink.js]
  SRC --> TSC[npx tsc]
  SRC --> LINT[prettier + eslint]
  SRC --> TEST[vitest]
  LINT -. prebuild .-> BUILD
```

- `npm run build` lance `scripts/build.mjs`, qui appelle Rollup directement (sans Bash). Le plugin [rollup-plugin-add-file-icon-settings.ts](./rollup-plugin-add-file-icon-settings.ts) ajoute le commentaire d'icône Scriptable en première ligne.
- `prebuild` lance le lint : un build échoue si le formatage est incorrect.
- La CI ([.github/workflows/ci.yml](./.github/workflows/ci.yml)) exécute `tsc`, `lint`, `test:coverage` (avec un seuil de couverture) et le build à chaque pull request.
- Les tests sont dans `tests/`, sans configuration vitest. Ils n'ont pas accès aux globales de Scriptable : chaque test les simule. **Les tests ne remplacent pas un essai sur iPhone.**

## 10. Documentation utilisateur

Le site [bluelink.andyfase.com](https://bluelink.andyfase.com) est un site Jekyll dans `docs/`, publié par [.github/workflows/docs.yml](./.github/workflows/docs.yml) à chaque push sur `main`. La page de référence des fonctions est [docs/pages/features.md](./docs/pages/features.md) ; les tutoriels pas à pas sont dans [docs/pages/tutorials.md](./docs/pages/tutorials.md).

## 11. Décisions et compromis

| Décision | Raison | Compromis |
| --- | --- | --- |
| Un seul fichier compilé | Scriptable exécute un script, pas un module ou un paquet | Pas de découpage à l'exécution ; le fichier grossit. |
| Pas de backend | Les données restent sur l'iPhone, pas de service à maintenir | Pas d'alerte serveur : sans exécution du script (widget, Siri, ouverture de l'app), aucune vérification n'a lieu, car Scriptable ne peut pas se programmer lui-même. |
| Fonctions expérimentales désactivées par défaut (la plupart des ajouts récents) | Ne pas imposer de nouveaux comportements aux autres utilisateurs | Il faut activer les réglages pour les voir. |
| Logique pure séparée des écrans | Tests sous Node sans simulateur | Un peu plus de fichiers. |
| Déclenchement par rafraîchissement du widget et Siri / Raccourcis | Scriptable ne peut pas planifier une tâche par lui-même | Les données dépendent de la fréquence de rafraîchissement d'iOS. |
| Clés IA dans le Keychain uniquement | Aucun secret dans le code ni dans les journaux | Chaque fournisseur demande sa propre clé. |

## 12. Pour aller plus loin

- Règles de contribution, tests et pull requests : [CONTRIBUTING.md](./CONTRIBUTING.md).
- Parcours d'arrivée pour un nouveau développeur : [ONBOARDING.md](./ONBOARDING.md).
- Consignes de travail pour l'assistant de code : [CLAUDE.md](./CLAUDE.md).
- Spécifications et plans internes : `.specs/` (hors de `docs/`, non publié).
