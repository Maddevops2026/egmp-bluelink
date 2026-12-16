# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Présentation

Application TypeScript pour [Scriptable](https://scriptable.app/) (iOS) qui contrôle les véhicules électriques E-GMP Hyundai / Kia / Genesis via les API Bluelink. Un seul fichier JS compilé sert à la fois d'interface dans l'app, de widgets (écran d'accueil et écran verrouillé) et de gestionnaire Siri/Raccourcis. La documentation utilisateur est sur https://bluelink.andyfase.com (sources dans `docs/`, un site Jekyll déployé par `.github/workflows/docs.yml` à chaque push sur `main`).

## Commandes

Tout se lance depuis la racine du dépôt (le `cd src` du README est obsolète). `build` et `watch` appellent `scripts/build.mjs` (Node pur) : ils fonctionnent sous Windows (cmd, PowerShell) comme sous Git Bash.

```bash
npm i
npm run build ./src/index.ts egmp-bluelink   # -> build/egmp-bluelink.js (app principale)
npm run build ./src/reset.ts                 # -> build/reset.js (utilitaire de réinitialisation du Keychain)
npm run watch ./src/index.ts                 # recompile à chaque modification dans src/
npm run lint                                 # prettier --check + eslint (vérification seulement)
npm run format                               # prettier --write + eslint --fix (réécrit les fichiers)
npx tsc                                      # vérification des types uniquement (noEmit)
```

- Le build ne dépend plus de Bash : `scripts/build.mjs` lance Rollup directement (`node node_modules/rollup/dist/bin/rollup`), avec les mêmes options que l'ancien `build.sh`, supprimé. Vérifié : même fichier de sortie octet pour octet.
- `prebuild` lance `lint`, qui ne modifie plus les fichiers : un build échoue si le formatage est incorrect, il faut alors lancer `npm run format`.
- Le 2e argument du build fixe le nom du fichier de sortie. L'asset de release doit s'appeler `egmp-bluelink.js` : `src/lib/version.ts` cherche ce nom dans les releases GitHub pour la mise à jour automatique.
- Les tests unitaires sont dans `tests/` et se lancent avec `npm test` (vitest, sans configuration, les globales Scriptable sont simulées dans chaque test). Ils ne remplacent pas un essai sur appareil : il faut copier le fichier compilé dans Scriptable sur un iPhone. `exampleData/` contient des exemples de réponses de l'API. Le guide complet pour contribuer est dans `CONTRIBUTING.md`. Les specs et plans internes sont dans `.specs/` (hors de `docs/`, qui est publié).
- Rollup regroupe tout (node-resolve + polyfills Node + terser) en un seul module ES. Un plugin maison (`rollup-plugin-add-file-icon-settings.ts`) ajoute le commentaire d'icône Scriptable, qui doit rester en tout début de fichier.

## Architecture

**Point d'entrée et contexte d'exécution** — `src/index.ts` est une IIFE async qui choisit son chemin selon les globales Scriptable (`config.runsInWidget`, `config.runsWithSiri`, `config.widgetFamily`, `args.shortcutParameter`) :
- Widget : constructeurs de `widget.ts` selon la famille (small, medium, accessoryCircular/Rectangular/Inline). Les erreurs s'affichent via `createErrorWidget`.
- Siri/Raccourcis : `processSiriRequest` dans `siri.ts` renvoie son texte via `Script.setShortcutOutput`.
- App : `createApp` dans `app.ts`. `config.ts` contient les écrans de réglages, `about.ts` l'écran À propos (mise à jour / retour à une version antérieure).

Les exécutions widget et Siri ne doivent jamais afficher d'interface interactive. Elles initialisent Bluelink avec `refreshAuth=true` (bloquant). L'app, elle, rafraîchit l'authentification sans bloquer. Si une webview de connexion a servi, `bl.needRestart()` fait relancer l'app via `URLScheme.forRunningScript()`.

**Couche API régionale** — `initRegionalBluelink` dans `src/lib/bluelink.ts` vérifie le couple constructeur/région dans `regionSupport`, puis choisit la sous-classe. Les États-Unis ont deux classes distinctes : Hyundai (`usa.ts`) et Kia (`usa-kia.ts`). Chaque région de `src/lib/bluelink-regions/` hérite de `Bluelink` (`base.ts`) :
- Chaque sous-classe a un `static async init(config, refreshAuth, ...)` qui configure l'hôte et les en-têtes de l'API, puis appelle `superInit`.
- Les sous-classes redéfinissent les méthodes protégées de l'API : `login`, `getCar`, `getCarStatus`, `lock`, `unlock`, `startCharge`, `stopCharge`, `climateOn`, `climateOff`, `setChargeLimit`, et au besoin `getAdditionalHeaders` / `recoverRequestForRetry`.
- Chaque réponse est convertie vers les formes communes `BluelinkCar` / `BluelinkStatus`, les seules qu'utilisent les couches d'interface.
- L'interface n'utilise que deux méthodes publiques. `getStatus(forceUpdate, noCache, location)` est mise en cache et rafraîchie après `statusCheckInterval`. `processRequest(type, input, callback)` envoie une commande, puis appelle `callback(isComplete, didSucceed, data)` toutes les 500 ms jusqu'à la fin de la commande.
- `request()` dans `base.ts` enveloppe les appels HTTP : cookies, conservation de la dernière requête pour le débogage, et nouvelle tentative via `recoverRequestForRetry`. `europe-crypto.ts` contient la signature/crypto propre à l'Europe. `mock.ts` fournit des données factices de voiture et de statut.
- Pour ajouter une région, l'enregistrer à la fois dans `regionSupport` et dans le `switch` de `bluelink.ts`.

**Persistance** — uniquement le `Keychain` de Scriptable :
- Configuration : `egmp-bluelink-config`, via `getConfig`/`setConfig` dans `config.ts`.
- Cache voiture/statut : `egmp-bluelink-cache`, dans `base.ts`.
- État des widgets : `egmp-bluelink-widget`.
- Les clés peuvent recevoir un suffixe en mode multi-voitures (`getCacheKey`). `reset.ts` est un script séparé qui efface ces clés.

**Journalisation** — `src/lib/logger.ts` écrit des journaux dans des fichiers : API Bluelink (`getBluelinkLogger`, expurgé via `readAndRedact`), widget, et app (`getAppLogger` dans `lib/util.ts`). Les utilisateurs les partagent depuis la boîte de dialogue d'erreur de `index.ts`. Si vous journalisez de nouveaux champs sensibles (jetons, identifiants, VIN), vérifiez que `readAndRedact` les masque bien.

**Boîte à outils d'interface** — `src/lib/scriptable-utils/` est une bibliothèque intégrée au dépôt (`getTable` basé sur UITable, `quickOptions`, `confirm`, `textInput`, SF Symbols, etc.). On l'importe depuis `./lib/scriptable-utils`. Les imports s'appuient sur `baseUrl: src` (ex. `import { getConfig } from 'config'`).

**Traductions et thème** — Tous les textes visibles passent par `t('clé', { param })` de `src/lib/i18n` :
- `en.ts` est la référence. `fr.ts` traduit, et toute clé absente revient à l'anglais.
- Les menus utilisent des paires `{ label: t(...), value: 'English' }` et les listes déroulantes des réglages utilisent `mapDisplayValue`. Les valeurs enregistrées et la logique restent donc en anglais.
- Les messages d'erreur techniques des fichiers de région restent en anglais.
- `src/lib/theme.ts` gère les couleurs : `widgetColor` suit le réglage de thème des widgets, et `statusColor` suit toujours l'iPhone (vues de l'app).
- `applyDisplayPreferences(config)` dans `config.ts` applique la langue et le thème. Il faut l'appeler dès que la configuration est chargée.

**Versions** — `src/version.json` contient la version de release, que les mainteneurs incrémentent avant chaque release (voir l'historique git). `Version.promptForUpdate` ne compare que les numéros majeur et mineur avec la dernière release GitHub.

## Style de code

Prettier : 120 colonnes, sans points-virgules, guillemets simples, virgules finales. TypeScript en mode strict avec `noUncheckedIndexedAccess`. `any` et `@ts-ignore` sont autorisés, car les API non documentées de Scriptable en ont besoin. Préfixer les arguments inutilisés par `_`. Comme il n'y a pas de points-virgules, une ligne qui commence par `(` ou `[` doit débuter par `;` (ex. `;(async () => {`).
