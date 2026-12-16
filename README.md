# E-GMP Bluelink Scriptable

## What is this?

An alternative Bluelink app to use on Hyundai / Kia E-GMP Electric Cars. Its a [scriptable app](https://scriptable.app/) for IOS that allows you to control your Hyundai / Kia electric car using the Bluelink API. 

## Features

* Auto-Updating Homescreen and Lockscreen Widgets
* Fresh and more responsive app UI
* Single click options for common commands (lock, warm, charge etc) in both app and in IOS Control Center
* Siri voice support "Hey Siri, Warm the car"
* Automations via IOS Shortcuts like walk-away lock
* Unlimited Custom Climate configurations
* Charging log, with cost, energy and winter consumption, and CSV export
* Battery health estimate and resale report (both estimates, labelled as such)
* Trip planner with fast-charger stops, and a winter widget
* Optional AI copilot, with your own API key from Claude, OpenAI, Google Gemini, Meta Muse or a custom endpoint
* V2L and camping battery guard
* Experimental MAD innovation lab, read-only

Every function is described, with its limits, in [the feature page](./docs/pages/features.md) (English and French).

## Docs

See [https://bluelink.andyfase.com](https://bluelink.andyfase.com) for all documentation on feature set, installation instructions and usage of the app. The step by step [tutorials](./docs/pages/tutorials.md) (English and French) cover widgets, Shortcuts, Siri, automations and the other functions of the app.

### Documentation map (for developers)

| Document | For | Content |
| --- | --- | --- |
| [README.md](./README.md) (this page) | Everyone | What the app is, how to build and check it |
| [ONBOARDING.md](./ONBOARDING.md) | New developers | Setup in 30 minutes, reading order, common tasks |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Developers changing the code | Entry points, regional layer, persistence, privacy, decisions |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Contributors, in French | Tests, adding a region or a language, pull request checklist |
| [CLAUDE.md](./CLAUDE.md) | AI coding assistant | Commands and rules for the codebase |
| [docs/pages/features.md](./docs/pages/features.md) | App users | Every feature, with its limits (English and French) |

## In-use

[<img src="./docs/images/widget_charging.png" width="400px"/>](https://bluelink.andyfase.com/images/egmp-scriptable-in-use.mp4)
<center>(click to view video)</center>

## Dev Instructions

### Repo Structure / Codebase

The code is written in TypeScript and transpiled to JavaScript, which the Scriptable app requires. The result is a single file.

`/src` is the main source code of the app  
`/tests` holds the vitest unit tests  
`/docs` is a Jekyll static site, which GitHub Pages supports  
`/.github/workflows/docs.yml` is the GitHub Action pipeline that builds and deploys the GitHub Pages  
`/.github/workflows/ci.yml` runs the type check, lint, tests and build on every pull request  
`/exampleData` is a set of example API payloads

### Building the code

Run everything from the repository root. The build is a Node script, so it works the same in cmd, PowerShell, Git Bash or a Mac terminal:

```
npm ci
npm run build ./src/index.ts egmp-bluelink
```

This creates `build/egmp-bluelink.js`. Copy it to iCloud Drive > Scriptable on the iPhone to try it. To recompile on every change in `src/`, use `npm run watch ./src/index.ts`.

### Checking the code

```
npx tsc        # type check
npm run lint   # prettier --check + eslint (npm run format fixes the files)
npm test       # vitest
```

See [CONTRIBUTING.md](./CONTRIBUTING.md) (in French) for the full contributor guide: tests, adding a region, storing new data and the pull request checklist.

### Translations / Adding a language

The app follows the iPhone language by default (any language code starting with `fr` shows French, anything else English). Users can force a language in Settings > Language. Home screen widgets follow the iPhone light / dark appearance by default, and can be forced in Settings > Widget theme.

All user visible strings live in `src/lib/i18n`:

- `en.ts` is the reference language and defines every key. Parameters are written `{name}` and filled with `t('key', { name: 'value' })`.
- `fr.ts` translates the keys. Any missing key falls back to English automatically.

To add a language (example: Spanish, `es`):

1. Copy `src/lib/i18n/fr.ts` to `src/lib/i18n/es.ts` and translate the values. Keep the keys and the `{parameters}` unchanged.
2. In `src/lib/i18n/index.ts`, add `'es'` to the `Language` type and to `SUPPORTED_LANGUAGES`, register `es` in `translations`, and update `getDeviceLanguage()` so iPhone language codes starting with `es` select it.
3. Add a `'language.es': 'Español'` key to `en.ts` so the language shows in the Settings dropdown.
4. Rebuild as shown in "Building the code" above (`npm run lint` and `npx tsc` catch unknown keys).

Stored config values (seat levels, climate options, colors) stay in English. Only how they are displayed is translated, so changing the language never changes saved settings.

### Traductions / Ajouter une langue

Par défaut, l'app suit la langue de l'iPhone : tout code de langue qui commence par `fr` affiche le français, les autres l'anglais. On peut forcer une langue dans Réglages > Langue. Les widgets de l'écran d'accueil suivent par défaut le mode clair ou sombre de l'iPhone, et on peut forcer un thème dans Réglages > Thème des widgets.

Tous les textes visibles se trouvent dans `src/lib/i18n` :

- `en.ts` est la langue de référence et définit toutes les clés. Les paramètres s'écrivent `{nom}` et sont remplis avec `t('clé', { nom: 'valeur' })`.
- `fr.ts` traduit les clés. Une clé manquante revient automatiquement à l'anglais.

Pour ajouter une langue (exemple : l'espagnol, `es`) :

1. Copier `src/lib/i18n/fr.ts` vers `src/lib/i18n/es.ts` et traduire les valeurs, sans changer les clés ni les `{paramètres}`.
2. Dans `src/lib/i18n/index.ts`, ajouter `'es'` au type `Language` et à `SUPPORTED_LANGUAGES`, inscrire `es` dans `translations`, puis adapter `getDeviceLanguage()` pour que les codes de langue de l'iPhone qui commencent par `es` la sélectionnent.
3. Ajouter une clé `'language.es': 'Español'` dans `en.ts` pour que la langue apparaisse dans le menu des réglages.
4. Recompiler comme indiqué dans « Building the code » plus haut (`npm run lint` et `npx tsc` signalent les clés inconnues).

Les valeurs enregistrées dans la configuration (niveaux des sièges, options de climatisation, couleurs) restent en anglais. Seul leur affichage est traduit : changer de langue ne modifie donc jamais les réglages enregistrés.

# egmp-bluelink
