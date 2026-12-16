import { getTable, Div, P, Img, Spacer, quickOptions, OK } from 'lib/scriptable-utils'
import {
  AUTO_UPDATE_ENABLED,
  GithubRelease,
  isTrustedDownloadUrl,
  normalizeSha256Digest,
  sha256Hex,
  Version,
} from 'lib/version'
import { getAppLogger } from './lib/util'
import { t } from './lib/i18n'
import { statusColor } from './lib/theme'

const SCRIPTABLE_DIR = '/var/mobile/Library/Mobile Documents/iCloud~dk~simonbs~Scriptable/Documents'
const logger = getAppLogger()
// En-tête que le build ajoute en tout début de fichier (voir rollup-plugin-add-file-icon-settings.ts)
const SCRIPTABLE_HEADER_MARKER = 'Variables used by Scriptable.'
// Le script compilé fait plusieurs centaines de Ko; en dessous, le téléchargement est forcément invalide
const MIN_SCRIPT_SIZE = 10_000

export function doDowngrade(appFile = `${Script.name()}.js`) {
  const fm = FileManager.iCloud()
  if (fm.fileExists(`${SCRIPTABLE_DIR}/${appFile}.backup`)) {
    fm.remove(`${SCRIPTABLE_DIR}/${appFile}`)
    fm.move(`${SCRIPTABLE_DIR}/${appFile}.backup`, `${SCRIPTABLE_DIR}/${appFile}`)
  } else {
    OK(t('about.downgradeFailed'), { message: t('about.noPreviousVersion', { file: appFile }) })
  }
}

async function doUpgrade(url: string, expectedDigest: string | undefined, appFile = `${Script.name()}.js`) {
  // Seules les adresses HTTPS de GitHub sont suivies: une URL vide ou inattendue n'est jamais téléchargée
  if (!isTrustedDownloadUrl(url)) {
    logger.log(`Update download refused: untrusted URL`)
    OK(t('about.downloadError'), { message: t('about.invalidDownload') })
    return
  }
  const req = new Request(url)
  const data = await req.load()
  if (req.response.statusCode === 200) {
    // Un HTTP 200 ne garantit pas un script valide (page d'erreur, fichier vide...): on contrôle avant de remplacer
    const content = data.toRawString()
    const digest = normalizeSha256Digest(expectedDigest)
    if (
      content.length < MIN_SCRIPT_SIZE ||
      !content.startsWith(`// ${SCRIPTABLE_HEADER_MARKER}`) ||
      !digest ||
      sha256Hex(content) !== digest
    ) {
      logger.log(`Downloaded update rejected: unexpected content (${content.length} bytes)`)
      OK(t('about.downloadError'), { message: t('about.invalidDownload') })
      return
    }

    const fm = FileManager.iCloud()
    const appPath = `${SCRIPTABLE_DIR}/${appFile}`
    const backupPath = `${appPath}.backup`
    // Si le script actuel existe mais ne peut pas être sauvegardé, on n'y touche pas.
    // S'il n'existe pas (script renommé par exemple), il n'y a rien à sauvegarder: la mise à jour continue comme avant.
    let backedUp = false
    if (fm.fileExists(appPath)) {
      try {
        if (fm.fileExists(backupPath)) {
          fm.remove(backupPath)
        }
        fm.move(appPath, backupPath)
        backedUp = true
      } catch (e) {
        logger.log(`Failed to backup current script, update aborted: ${e}`)
        OK(t('about.downloadError'), { message: t('about.backupFailed') })
        return
      }
    }
    try {
      fm.write(appPath, data)
    } catch (e) {
      // l'écriture a échoué: on remet l'ancienne version en place, et l'utilisateur est averti dans tous les cas
      logger.log(`Failed to write update, restoring backup: ${e}`)
      if (backedUp) {
        try {
          fm.move(backupPath, appPath)
        } catch (restoreError) {
          logger.log(`Failed to restore backup: ${restoreError}`)
        }
      }
      OK(t('about.downloadError'), { message: t('about.writeFailed') })
    }
  } else {
    OK(t('about.downloadError'), { message: t('about.downloadFailed', { code: req.response.statusCode }) })
  }
}

const { present, connect, setState } = getTable<{
  release: GithubRelease | undefined
  currentVersion: string
  coffeeImage: Image | undefined
}>({
  name: 'About App',
})

/** Fork this build comes from. Update checks still use the upstream repository (see loadAboutScreen). */
const FORK_REPO_URL = 'https://github.com/Maddevops2026/egmp-bluelink'
const FORK_ISSUES_URL = `${FORK_REPO_URL}/issues`
const FORK_DOCS_URL = `${FORK_REPO_URL}/blob/main/docs/pages/features.md`

export async function loadAboutScreen() {
  // load version async
  const version = new Version('andyfase', 'egmp-bluelink-scriptable')
  version.getRelease().then((release) => setState({ release: release }))

  // load image async
  const req = new Request('https://bluelink.andyfase.com/images/coffee.png')
  req.loadImage().then((image) => setState({ coffeeImage: image }))

  return present({
    defaultState: {
      release: undefined,
      currentVersion: version.getCurrentVersion(),
      coffeeImage: undefined,
    },
    render: () => [
      pageTitle(),
      appDescription(),
      appWebsite(),
      helpLinks(),
      author(),
      Spacer({ rowHeight: 30 }),
      currentVersion(),
      latestVersion(),
      Spacer(),
      upgrade(),
      upgradeNotes(),
    ],
  })
}

const pageTitle = connect(() => {
  return Div([
    P(t('about.title'), {
      font: (n) => Font.boldSystemFont(n),
      fontSize: 35,
      align: 'left',
    }),
  ])
})

const appDescription = connect(() => {
  return Div(
    [
      P(t('about.description'), {
        font: (n) => Font.mediumRoundedSystemFont(n),
        fontSize: 20,
        align: 'left',
      }),
    ],
    {
      height: 100,
    },
  )
})

const author = connect(({ state: { coffeeImage } }) => {
  const divArray = [
    P(t('about.author', { name: 'Andy Fase' }), {
      font: (n) => Font.mediumRoundedSystemFont(n),
      fontSize: 20,
      align: 'left',
    }),
  ]
  if (coffeeImage) {
    divArray.push(Img(coffeeImage, { align: 'right', width: '50%' }))
  }
  return Div(divArray, { height: 60, align: 'center', onTap: () => Safari.open('https://buymeacoffee.com/andyfase') })
})

const currentVersion = connect(({ state: { currentVersion } }) => {
  return Div([
    P(t('about.currentVersion'), {
      font: (n) => Font.mediumRoundedSystemFont(n),
      fontSize: 20,
      align: 'left',
    }),
    P(currentVersion, {
      font: (n) => Font.boldRoundedSystemFont(n),
      fontSize: 20,
      align: 'right',
    }),
  ])
})

const latestVersion = connect(({ state: { currentVersion, release } }) => {
  if (!release) return Spacer()

  return Div([
    P(t('about.latestVersion'), {
      font: (n) => Font.mediumRoundedSystemFont(n),
      fontSize: 20,
      align: 'left',
      width: '80%',
    }),
    P(release.version, {
      font: (n) => Font.boldRoundedSystemFont(n),
      fontSize: 20,
      align: 'right',
      color: Version.compareVersions(currentVersion, release.version) >= 0 ? statusColor('green') : statusColor('blue'),
    }),
  ])
})

const upgrade = connect(({ state: { currentVersion, release } }) => {
  if (!AUTO_UPDATE_ENABLED || !release || Version.compareVersions(currentVersion, release.version) >= 0) return Spacer()

  return Div(
    [
      P(t('about.autoInstall', { version: release.version }), {
        font: (n) => Font.mediumRoundedSystemFont(n),
        fontSize: 20,
        color: statusColor('blue'),
        align: 'center',
      }),
    ],
    {
      onTap: async () => {
        const appFile = `${Script.name()}.js`
        const menuOptions = [
          { label: t('about.install'), value: 'Install' },
          { label: t('common.cancel'), value: 'Cancel' },
        ]
        quickOptions(menuOptions, {
          title: t('about.confirmInstall', { file: appFile }),
          onOptionSelect: async (opt) => {
            if (opt === 'Install') {
              await doUpgrade(release.url, release.sha256, appFile)
              Script.complete()
              // @ts-ignore - undocumented api
              App.close()
            }
          },
        })
      },
    },
  )
})

const upgradeNotes = connect(({ state: { currentVersion, release } }) => {
  if (!release || Version.compareVersions(currentVersion, release.version) >= 0) return Spacer()

  return Div(
    [
      P(t('about.releaseDetails', { name: release.name, notes: release.notes }), {
        font: (n) => Font.mediumRoundedSystemFont(n),
        fontSize: 17,
        align: 'left',
      }),
    ],
    { height: 300 },
  )
})

const appWebsite = connect(() => {
  return Div(
    [
      P('https://bluelink.andyfase.com', {
        font: (n) => Font.mediumRoundedSystemFont(n),
        fontSize: 20,
        color: statusColor('blue'),
        align: 'left',
      }),
    ],
    {
      onTap: async () => {
        Safari.open('https://bluelink.andyfase.com')
      },
    },
  )
})

/**
 * Links to the project documentation, the issue tracker and the source code.
 * They point to the fork this build comes from (Maddevops2026/egmp-bluelink).
 * The documentation link needs the docs branch to be merged into main to resolve.
 */
const helpLinks = connect(() => {
  const links: { label: string; url: string }[] = [
    { label: t('about.docs'), url: FORK_DOCS_URL },
    { label: t('about.reportIssue'), url: FORK_ISSUES_URL },
    { label: t('about.sourceCode'), url: FORK_REPO_URL },
  ]
  return Div(
    links.map(({ label, url }) =>
      Div(
        [
          P(label, {
            font: (n) => Font.mediumRoundedSystemFont(n),
            fontSize: 17,
            align: 'left',
            color: statusColor('blue'),
          }),
        ],
        {
          height: 30,
          // Opens the page in Safari; the app sends nothing
          onTap: () => Safari.open(url),
        },
      ),
    ),
  )
})
