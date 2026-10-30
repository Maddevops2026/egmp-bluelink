# Guide du contributeur

Ce guide mène un développeur TypeScript qui découvre le dépôt jusqu'à une première modification compilée, testée et essayée sur iPhone. Il ne suppose aucune connaissance de Scriptable. Pour comprendre comment le code est organisé, lisez ensuite [CLAUDE.md](./CLAUDE.md) (section Architecture). Pour utiliser l'app, voir https://bluelink.andyfase.com.

## Ce qu'il faut avant de commencer

- **Node.js 22** : c'est la version de la CI ([.github/workflows/ci.yml](./.github/workflows/ci.yml)).
- **Git**. Sous Windows, installez aussi **Git Bash** : le script de build est écrit pour bash.
- Pour essayer le résultat : un iPhone avec l'app [Scriptable](https://scriptable.app/) et un compte Bluelink. Les tests automatisés, eux, n'ont besoin ni de l'un ni de l'autre.

## 1. Installer et vérifier

```bash
npm ci
npx tsc          # vérification des types
npm run lint     # prettier --check puis eslint
npm test         # vitest
```

Résultat attendu : `npx tsc` et `npm run lint` ne produisent aucune sortie. `npm test` se termine par un résumé du genre :

```
 Test Files  25 passed (25)
      Tests  96 passed (96)
```

Les nombres changent avec le temps. Ce qui compte, c'est qu'il n'y ait aucun échec. Ces trois commandes, suivies du build ci-dessous, sont exactement celles que la CI exécute à chaque pull request.

## 2. Compiler

Le projet produit **un seul fichier JavaScript** que Scriptable exécute. Lancez le build depuis la racine du dépôt, dans un terminal bash (Git Bash sous Windows) :

```bash
export PATH="$PWD/node_modules/.bin:$PATH"
source ./build.sh
build ./src/index.ts egmp-bluelink   # -> build/egmp-bluelink.js (app principale)
build ./src/reset.ts                 # -> build/reset.js (réinitialisation du Keychain)
```

Résultat attendu pour chaque commande :

```
./src/index.ts → build/egmp-bluelink.js...
created build/egmp-bluelink.js in 3.3s
```

- Le 2e argument de `build` est le nom du fichier de sortie. Pour l'app principale, **il doit être `egmp-bluelink`** : la mise à jour automatique ([src/lib/version.ts](./src/lib/version.ts)) cherche un fichier `egmp-bluelink.js` dans les releases GitHub.
- Le dossier `build/` est ignoré par Git.
- Le fichier commence par un commentaire `// icon-color: ...` ajouté par [rollup-plugin-add-file-icon-settings.ts](./rollup-plugin-add-file-icon-settings.ts). Scriptable le lit : il doit rester en toute première ligne.
- Pour recompiler à chaque modification de `src/`, utilisez `build_and_watch ./src/index.ts egmp-bluelink` à la place de `build`, dans le même terminal (fonction définie par `build.sh`).

> Pourquoi pas `npm run build` ? Les scripts `build` et `watch` de `package.json` utilisent `source`, que le shell de npm sous Windows (cmd) ne connaît pas. Voir le dépannage plus bas. Sur les autres systèmes, ils fonctionnent si `sh` connaît `source`.

## 3. Essayer sur l'iPhone

1. Copiez `build/egmp-bluelink.js` sur l'iPhone, dans iCloud Drive > Scriptable, avec l'app Fichiers (même geste que l'étape 3 de la [page d'installation](./docs/pages/install.md)).
2. Ouvrez Scriptable et lancez `egmp-bluelink`. Au premier lancement, l'écran de réglages demande les identifiants Bluelink.
3. L'essai sur appareil demande un vrai compte Bluelink : il n'existe pas de mode de démonstration. Pour travailler sur la conversion des réponses d'API sans voiture, `exampleData/` contient des exemples de réponses (état, recharge, climatisation, liste des véhicules).

## 4. Écrire des tests

Les tests sont dans `tests/`, sans fichier de configuration vitest. Ils tournent sous Node, donc **sans** les globales de Scriptable : chaque test déclare celles dont il a besoin. Modèle, tiré de [tests/winterLabView.test.ts](./tests/winterLabView.test.ts) :

```ts
vi.mock('../src/lib/i18n', () => ({ getLocale: () => 'en-CA', t: (key: string) => key }))
vi.mock('../src/lib/scriptable-utils', () => ({ OK: vi.fn(), quickOptions: vi.fn() }))

beforeEach(() => {
  vi.stubGlobal('Script', { name: () => 'test' })
  vi.stubGlobal('Keychain', { contains, get, set, remove }) // Map en mémoire
})
```

Séparez la logique pure (`src/lib/*.ts`, facile à tester avec des données synthétiques) de l'écran (`src/*View.ts`). Il n'y a pas d'obligation de couvrir tout le code, mais une règle de calcul ou de confidentialité modifiée doit venir avec son test.

## 5. Tâches courantes

### Modifier ou ajouter un texte visible

Tout texte affiché passe par `t('clé', { param })`. `src/lib/i18n/en.ts` est la référence, `fr.ts` traduit, et une clé absente du français revient à l'anglais. Deux groupes de clés vivent dans des fichiers séparés, rassemblés par `en.ts` et `fr.ts` avec `...` : `winter.ts` (`winterEn` et `winterFr`) et `decisionTools.ts`. `winterFr` est typé `Record<keyof typeof winterEn, string>` : une clé d'hiver non traduite fait échouer `npx tsc`. Pour ajouter une langue, suivez la section « Traductions / Ajouter une langue » du [README](./README.md).

### Enregistrer une nouvelle donnée

Utilisez le Keychain de Scriptable, avec une clé suffixée par le nom du script (voir les fonctions `getKey` de `src/lib/*.ts`). **Ajoutez ensuite le préfixe de la clé à `feature_key_prefixes` dans [src/reset.ts](./src/reset.ts)** : sinon l'utilitaire de réinitialisation ne l'efface pas. Si vous journalisez un champ sensible (jeton, identifiant, NIV), vérifiez que `readAndRedact` dans `src/lib/logger.ts` le masque.

### Ajouter une région

1. Créez `src/lib/bluelink-regions/<région>.ts`, une sous-classe de `Bluelink` ([base.ts](./src/lib/bluelink-regions/base.ts)) avec un `static async init(config, refreshAuth, ...)` qui appelle `superInit`.
2. Redéfinissez les méthodes protégées de l'API : `login`, `getCar`, `getCarStatus`, `lock`, `unlock`, `startCharge`, `stopCharge`, `climateOn`, `climateOff`, `setChargeLimit`. Convertissez chaque réponse vers `BluelinkCar` / `BluelinkStatus`, les seules formes que l'interface connaît.
3. Dans [src/lib/bluelink.ts](./src/lib/bluelink.ts), ajoutez la région à **`regionSupport` et au `switch`** de `initRegionalBluelink`. Oublier l'un des deux la rend inutilisable.

### Documenter

La documentation utilisateur est dans `docs/` (site Jekyll, thème just-the-docs), publiée par [.github/workflows/docs.yml](./.github/workflows/docs.yml) à chaque push sur `main`. Les pages récentes sont bilingues (anglais puis français). Mettez à jour la page concernée et, pour un pas à pas, [docs/pages/tutorials.md](./docs/pages/tutorials.md).

## Style de code

Prettier fait foi (`.prettierrc`) : 120 colonnes, sans point-virgule, guillemets simples, virgules finales. `npm run format` réécrit les fichiers, `npm run lint` vérifie seulement. TypeScript est en mode strict avec `noUncheckedIndexedAccess`. Préfixez d'un `_` les arguments inutilisés. Sans point-virgule, une ligne qui commence par `(` ou `[` doit débuter par `;` (par exemple `;(async () => {`).

Messages de commit : une phrase à l'impératif, en anglais, comme dans l'historique (`git log --oneline`). N'incrémentez pas `src/version.json` : les mainteneurs le font avant chaque release.

## Avant d'ouvrir une pull request

- [ ] `npx tsc`, `npm run lint` et `npm test` passent.
- [ ] Les deux `build` ci-dessus réussissent.
- [ ] Les nouveaux textes existent en anglais et en français.
- [ ] Toute nouvelle clé Keychain est dans `src/reset.ts`.
- [ ] La page de documentation concernée est à jour.

## Dépannage

| Symptôme | Cause | Solution |
| --- | --- | --- |
| `rollup: command not found` | `node_modules/.bin` n'est pas dans le `PATH` du terminal. | Lancez `export PATH="$PWD/node_modules/.bin:$PATH"` avant `source ./build.sh`. |
| `'source' n'est pas reconnu en tant que commande interne` | `npm run build` passe par cmd sous Windows. | Utilisez la procédure de la section 2 dans Git Bash. |
| `npm run build` s'arrête sur le lint | `prebuild` lance `npm run lint`, qui refuse un mauvais formatage. | Lancez `npm run format`, puis relancez. |
