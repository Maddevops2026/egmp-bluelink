# Rapport d’analyse — E-GMP Bluelink Scriptable

> **Document archivé.** Ce rapport décrit l'état du 30 octobre 2026. La section « Mise à jour du 16 décembre 2026 » ci-dessous donne l'état à jour des constats. Pour l'architecture actuelle, voir [ARCHITECTURE.md](./ARCHITECTURE.md) ; le corps du rapport est conservé tel quel, comme trace de l'analyse.

Date : 30 octobre 2026. Copie locale, branche `feature/docs-tutorials`, commit `db9d423`. Analyse principalement statique; aucune commande automobile ni essai iPhone.

## Mise à jour du 16 décembre 2026

Cette section corrige l'analyse ci-dessous, qui décrit l'état du 30 octobre. Vérifié dans le code :

- **Journaux (P1) : corrigé en partie.** Le caviardage a lieu avant écriture (`logger.ts`, `log()`), et les en-têtes et corps des requêtes sont caviardés dans `base.ts` (`redactHeaders`, `redactSensitiveText`). Il reste à le couvrir par des tests ciblés.
- **Comparaison de versions (P2) : corrigé.** `Version.compareVersions` compare composante par composante. La politique qui ne signale pas les correctifs dans l'invite automatique est volontaire.
- **Mise à jour (P2) : corrigé.** Le script actuel est sauvegardé et restauré si l'écriture échoue; l'installation exige maintenant le SHA-256 publié par GitHub et refuse tout contenu différent.
- **Tests (P2) : présents.** 41 fichiers, 265 tests, exécutés par `npm test`; la CI impose aussi un seuil de couverture de base via `npm run test:coverage`.
- **Script `build.sh` (P2) : corrigé.** `build_and_watch` transmet bien le nom de sortie.
- **Transport (P3) : corrigé.** `allowInsecureRequest` a été retiré et la couche commune refuse toute URL Bluelink qui n'est pas en HTTPS.
- **Commandes et performance : corrigés.** Les commandes sont typées, ont un délai maximal de 120 secondes et libèrent toujours leurs timers. La rotation des journaux utilise correctement 100 Kio et le planificateur indexe spatialement les points de route.
- **Fins de ligne : nouveau point.** Sous Windows, `core.autocrlf=true` laissait des fichiers en CRLF, ce qui faisait échouer le lint sur tout le dépôt.

## Résumé

Application tierce pour Scriptable sur iOS permettant de consulter et commander des véhicules Hyundai, Kia et Genesis selon la région. Le projet comprend widgets, Siri, automatisations, recharge et fonctions hivernales. Le dépôt pointe vers `andyfase/egmp-bluelink-scriptable`, pas vers MADSuite.

**Évaluation :** fonctionnalités riches et configuration locale, mais risques importants de divulgation dans les journaux, absence de tests automatisés repérés et automatisations dépendantes d’iOS. Une validation réelle sur appareil et véhicule reste indispensable.

## Architecture

- [src/index.ts](src/index.ts) initialise configuration et fournisseur régional, choisit application, widget ou Siri, et lance des contrôles lors des actualisations des widgets.
- [src/lib/bluelink.ts](src/lib/bluelink.ts) sélectionne les adaptateurs Canada, États-Unis, Europe, Inde ou Australie. [base.ts](src/lib/bluelink-regions/base.ts) centralise authentification, requêtes, cache et commandes communes.
- [src/config.ts](src/config.ts) centralise les paramètres, dont identifiants et NIP; configuration et cache sont enregistrés dans le trousseau iOS.
- [src/app.ts](src/app.ts), [src/widget.ts](src/widget.ts) et [src/siri.ts](src/siri.ts) portent les interfaces. Les textes français et anglais sont dans [src/lib/i18n](src/lib/i18n).
- [smartCharge.ts](src/lib/smartCharge.ts), [precondition.ts](src/lib/precondition.ts), [weather.ts](src/lib/weather.ts) et les autres modules ajoutent recharge, préchauffage, météo, entretien, trajets et analyses.
- [docs](docs) contient le site Jekyll; [exampleData](exampleData) fournit des exemples de réponses API. L’inventaire local compte 194 fichiers TypeScript sous `src`.

## Constats prioritaires

### P1 — Secrets et données sensibles dans les journaux

[base.ts:637](src/lib/bluelink-regions/base.ts#L637) conserve les en-têtes et le corps complets de la dernière requête. Avec le débogage activé, ils sont écrits dans le journal API; les réponses complètes peuvent aussi être journalisées. Selon la requête, cela peut inclure jetons, cookies, NIP ou données du véhicule. [logger.ts:1](src/lib/logger.ts#L1) écrit dans le répertoire iCloud de Scriptable; le masquage intervient à la lecture, pas avant l’écriture.

En cas d’erreur réseau, [base.ts:663](src/lib/bluelink-regions/base.ts#L663) construit une exception contenant la requête complète, même sans débogage. Pendant l’initialisation, [index.ts:46](src/index.ts#L46) journalise cette erreur, puis [index.ts:64](src/index.ts#L64) propose de partager le journal de l’application sans le caviarder. Le filtre du journal API ne couvre pas tous les champs possibles, notamment `Cookie`. Risque démontré par le code; aucune fuite effective observée.

**Action :** caviarder structurellement en-têtes, corps, réponses et erreurs avant toute écriture ou tout partage. Ajouter des tests ciblés et réviser la conservation des anciens journaux.

### P1 — Recharge automatique dépendante des réveils iOS

[smartCharge.ts:147](src/lib/smartCharge.ts#L147) peut arrêter une recharge, enregistrer une heure de reprise et compter sur une prochaine exécution pour la redémarrer. Une notification de secours est prévue et les échecs de commande conservent le plan. Cependant, l’heure d’exécution d’un widget est pilotée par iOS, pas garantie par l’application; l’analyse statique ne prouve donc pas une reprise à temps. Une panne entre l’arrêt et l’enregistrement du plan ou la programmation de l’alerte mérite aussi d’être vérifiée.

**Action :** communiquer cette limite, tester interruptions et reprises sur un véhicule de test, et privilégier une programmation native du véhicule ou une solution à exécution garantie lorsque disponible.

### P2 — Mise à jour sans vérification d’intégrité indépendante

[version.ts:60](src/lib/version.ts#L60) récupère la dernière release GitHub; [about.ts:20](src/about.ts#L20) télécharge puis remplace le script après un HTTP 200. Une sauvegarde est tentée, mais son échec ne bloque pas l’écriture. Aucun contrôle de signature ou de somme de contrôle indépendante n’est visible dans ce chemin.

**Action :** vérifier origine et intégrité, valider le contenu, et interrompre la mise à jour si une sauvegarde récupérable ne peut être créée. Aucune compromission n’a été établie.

### P2 — Comparaison de versions incorrecte

[version.ts:27](src/lib/version.ts#L27) concatène les composantes : `v1.9.10` devient `1910` et `v1.10.0` devient `1100`. La comparaison classe donc incorrectement ces versions. [version.ts:31](src/lib/version.ts#L31) ignore aussi intentionnellement les mises à jour de correctif dans l’invite automatique, ce qui peut retarder un correctif important.

**Action :** comparer les composantes semver et définir explicitement la politique de notification des correctifs.

### P2 — Assurance qualité insuffisante

Aucun fichier de test ou de spécification nommé comme tel n’a été repéré hors dépendances et sorties générées; [package.json](package.json) ne définit pas de commande de test. L’unique workflow repéré, [docs.yml](.github/workflows/docs.yml), construit et déploie la documentation, sans validation visible du code applicatif. Cela ne démontre ni l’absence absolue de tests externes ni l’état réel de la CI distante.

**Action :** commencer par des tests isolés des commandes, du masquage, des versions et des calculs de recharge; ajouter vérification TypeScript, lint non destructif et compilation en CI. Tester les adaptateurs régionaux avec des réponses simulées.

### P2 — Outils de développement modifiant les sources

Dans [package.json:8](package.json#L8), la compilation lance automatiquement `lint`; celui-ci exécute Prettier avec `--write` puis ESLint avec `--fix`. Une compilation peut donc modifier des fichiers existants. Le script s’appuie aussi sur Bash (`source ./build.sh`), sans garantie de fonctionnement dans PowerShell standard.

Dans [build.sh](build.sh), `build_and_watch` passe `--watch` comme deuxième argument, mais `build` interprète ce même argument comme nom de sortie : le fichier généré peut être nommé `--watch.js` plutôt que selon l’entrée. Le README indique aussi `cd src` avant de référencer `./src/index.ts`, chemin à vérifier depuis ce répertoire.

**Action :** séparer vérification et formatage, rendre les commandes portables ou documenter Bash, corriger les arguments et vérifier les instructions depuis une copie propre.

### P3 — Transport réseau trop permissif

[base.ts:636](src/lib/bluelink-regions/base.ts#L636) active `allowInsecureRequest` sur chaque requête régionale. Les domaines observés sont généralement en HTTPS; cette option réduit néanmoins la défense contre une URL HTTP future ou mal configurée. L’analyse ne démontre pas à elle seule une connexion non chiffrée en production.

**Action :** imposer HTTPS par défaut et ne tolérer une exception qu’avec justification et test.

## Données et dépendances externes

- Bluelink et les fournisseurs régionaux reçoivent les informations nécessaires à l’authentification et aux commandes. Capacités et réponses peuvent varier selon le pays et le constructeur.
- [weather.ts](src/lib/weather.ts) consulte Open-Meteo avec une localisation; examiner consentement, réglages et politique de confidentialité.
- Le copilote facultatif [copilot.ts](src/lib/copilot.ts) transmet à Anthropic la question et un contexte automobile; sa clé est conservée séparément dans le trousseau. Le code indique exclure identifiants, NIP, NIV et coordonnées du contexte construit, mais une question libre peut elle-même contenir des renseignements sensibles. Le modèle et la version API configurés n’ont pas été validés auprès du service.
- Localisation, trajets, calendrier, recharge et journaux peuvent être sensibles. La suppression des clés du trousseau par [reset.ts](src/reset.ts) ne prouve pas l’effacement complet des journaux, exports ou autres fichiers iCloud.
- Mises à jour, images et documentation dépendent aussi de services distants. Leur disponibilité et la compatibilité des API ne sont pas garanties par cette analyse.

## Points forts

- Adaptateurs régionaux séparés et exemples de réponses.
- TypeScript en mode strict et interfaces distinctes pour application, widgets et Siri.
- Préférences linguistiques et documentation bilingue; compatibilité et accessibilité à confirmer sur appareil.
- Trousseau pour la configuration et la clé du copilote; protections et notifications de secours dans les automatisations.

## Plan recommandé

1. Supprimer l’exposition des secrets dans journaux, exceptions et partages; prévoir une rotation si une fuite est confirmée.
2. Sécuriser l’arrêt et la reprise de recharge; documenter les limites iOS et valider sur matériel de test.
3. Ajouter tests automatisés et CI non destructifs pour les chemins critiques et fournisseurs régionaux.
4. Durcir les mises à jour, corriger versions et scripts de compilation.
5. Documenter données envoyées, conservation et effacement; vérifier les dépendances avec un outil de sécurité adapté.

## Limites et état local

- Aucun test, build, audit CVE réseau, appel API, déploiement ou essai iOS n’a été exécuté. Les dépendances installées et `build` ne prouvent pas une compilation réussie.
- La copie contenait déjà des modifications à `rollup.config.ts` et `rollup-plugin-add-file-icon-settings.ts`, ainsi qu’un `CLAUDE.md` non suivi. Elles ont été préservées; les constats portent sur l’état local observé.
- L’inventaire est limité aux fichiers examinés : ce rapport ne certifie pas l’absence d’autres défauts, la compatibilité de chaque véhicule ni une conformité réglementaire.
