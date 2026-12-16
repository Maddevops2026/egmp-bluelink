# Parcours d'arrivée

Écrit pour : un développeur TypeScript qui rejoint le projet et veut comprendre les systèmes principaux, et faire sa première modification en une journée. Il ne suppose pas de connaissance de Scriptable.

Pour les commandes détaillées, lisez [CONTRIBUTING.md](./CONTRIBUTING.md). Pour la structure technique, lisez [ARCHITECTURE.md](./ARCHITECTURE.md). Ce document relie les deux et propose un parcours.

## 1. Mise en place (30 minutes)

Prérequis : Node.js 22 (version de la CI) et Git. Un iPhone avec Scriptable et un compte Bluelink ne sont nécessaires que pour l'essai sur appareil.

```bash
git clone <URL du dépôt>
cd egmp-bluelink-scriptable
npm ci
npx tsc          # types : ne doit rien afficher
npm run lint     # formatage : ne doit rien afficher
npm test         # 49 fichiers, 299 tests
npm run build ./src/index.ts egmp-bluelink   # -> build/egmp-bluelink.js
```

Si le build échoue sur le lint, lancez `npm run format`, puis relancez. Ne lancez pas de commandes depuis `src/` : tout se fait à la racine du dépôt.

**Vérification :** `build/egmp-bluelink.js` existe et sa première ligne est `// icon-color: ...`.

## 2. Lire le code dans cet ordre (1 heure)

1. [CLAUDE.md](./CLAUDE.md) : résumé du projet, commandes et règles de style. Court, à lire en premier.
2. [src/index.ts](./src/index.ts) : le point d'entrée. Repérez les trois chemins (app, widget, Siri).
3. [src/lib/bluelink.ts](./src/lib/bluelink.ts) puis [src/lib/bluelink-regions/base.ts](./src/lib/bluelink-regions/base.ts) : comment l'app parle à la voiture.
4. [src/config.ts](./src/config.ts) : la configuration, et `applyDisplayPreferences`.
5. Un écran simple, par exemple [src/parkingView.ts](./src/parkingView.ts), et la logique qui va avec dans `src/lib/`.
6. Un test dans `tests/` pour voir comment les globales de Scriptable sont simulées.

Le principe à retenir : **la logique est dans `src/lib/` et doit rester pure quand c'est possible ; les écrans sont dans `src/*View.ts`.**

## 3. Les systèmes et leurs liens

| Système | Où le trouver | À savoir |
| --- | --- | --- |
| Accès véhicule | `src/lib/bluelink-regions/` | Une sous-classe par région. Seules deux méthodes publiques sont utilisées par l'interface. |
| Persistance | `Keychain` (voir [ARCHITECTURE.md §5](./ARCHITECTURE.md#5-persistance)) | Toute nouvelle clé doit être ajoutée à `src/reset.ts`. |
| Textes | `src/lib/i18n/` | Tout texte visible passe par `t('clé')`. Ajoutez la clé dans `en.ts` **et** `fr.ts`. |
| Journaux | `src/lib/logger.ts` | Caviardage avant écriture. Vérifiez-le pour tout champ sensible. |
| Fonctions expérimentales | `src/lib/madInnovations*.ts`, `copilot.ts`, `batteryGuard.ts` | Désactivées par défaut. Ne les appelez pas depuis le cœur de l'app sans réglage. |
| Documentation utilisateur | `docs/pages/` | Site Jekyll publié à chaque push sur `main`. Pages bilingues. |

## 4. Tâches courantes, pas à pas

### Modifier un texte visible

1. Trouvez la clé dans [src/lib/i18n/en.ts](./src/lib/i18n/en.ts) (ou ajoutez-la).
2. Ajoutez la traduction dans [src/lib/i18n/fr.ts](./src/lib/i18n/fr.ts). Une clé absente revient à l'anglais, mais une traduction manquante est une régression pour les utilisateurs français.
3. Dans le code : `t('votre.clé', { param })`.
4. `npx tsc` signale les clés inconnues.

### Ajouter un réglage stocké

1. Ajoutez le champ au type de configuration dans `src/config.ts` et sa valeur par défaut.
2. Si c'est une donnée à part (non liée à la configuration), utilisez une clé Keychain suffixée par le nom du script, comme les fonctions `getKey` existantes.
3. Ajoutez le préfixe de la clé à `feature_key_prefixes` dans [src/reset.ts](./src/reset.ts).
4. Si la valeur est sensible, vérifiez le caviardage dans [src/lib/logger.ts](./src/lib/logger.ts).

### Ajouter une fonction avec un écran

1. Écrivez la logique dans `src/lib/<fonction>.ts` **sans accès à Scriptable**, avec JSDoc et commentaires sur les formules.
2. Écrivez un test dans `tests/<fonction>.test.ts` avec des données synthétiques.
3. Créez `src/<fonction>View.ts` pour l'écran, et branchez-le dans [src/app.ts](./src/app.ts) (ou [src/tripToolsView.ts](./src/tripToolsView.ts) si la fonction y appartient).
4. Activez la fonction par défaut seulement si elle ne change aucun comportement existant.
5. Ajoutez la page utilisateur dans [docs/pages/features.md](./docs/pages/features.md), en anglais et en français.

### Ajouter une région

Voir la section « Ajouter une région » de [CONTRIBUTING.md](./CONTRIBUTING.md). Points d'attention : la région doit être ajoutée à **`regionSupport` et au `switch`** de [src/lib/bluelink.ts](./src/lib/bluelink.ts). Les messages d'erreur techniques des régions restent en anglais.

### Vérifier avant une pull request

Les cinq points de la liste de CONTRIBUTING.md : types, lint, tests, deux builds, documentation à jour. La CI fait la même chose, mais un échec en local coûte moins cher.

## 5. Qui demander quoi

| Question | Qui |
| --- | --- |
| Comportement d'origine de l'app, API Bluelink d'une région, décisions du projet amont | Le mainteneur du projet d'origine (dépôt `andyfase/egmp-bluelink-scriptable`) |
| Fonctions propres à ce fork, feuille de route, priorités | Le mainteneur de ce fork |
| Vérification sur iPhone et sur véhicule | Une personne qui possède un véhicule compatible : les tests automatiques ne remplacent pas cet essai |
| Sécurité (identifiants, journaux, NIP) | Signalez-le au mainteneur avant toute publication ; ne mettez jamais de secret dans une issue |

## 6. Avant de finir la première semaine

- [ ] Un build local réussi et un fichier copié sur l'iPhone (si vous avez le matériel).
- [ ] Une modification de texte traduite en deux langues, testée.
- [ ] Un test ajouté pour une règle de calcul ou de confidentialité.
- [ ] La page de documentation concernée relue par une autre personne.
