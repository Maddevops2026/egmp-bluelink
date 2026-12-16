#!/usr/bin/env node
/**
 * Compile un point d'entrée TypeScript en un seul fichier JavaScript pour Scriptable.
 * Remplace build.sh : fonctionne avec npm sous Windows (cmd, PowerShell) comme sous macOS et Linux.
 *
 * Usage :
 *   npm run build ./src/index.ts egmp-bluelink      -> build/egmp-bluelink.js
 *   npm run build ./src/reset.ts                    -> build/reset.js (nom déduit du fichier)
 *   npm run watch ./src/index.ts                    -> recompile à chaque modification de src/
 *
 * Le premier argument positionnel est le chemin de l'entrée ; le second, s'il est présent, fixe le nom du fichier
 * de sortie (sans extension). L'option --watch relance Rollup à chaque changement.
 */
import { spawnSync } from 'node:child_process'
import { basename, extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROLLUP_BIN = fileURLToPath(new URL('../node_modules/rollup/dist/bin/rollup', import.meta.url))

const args = process.argv.slice(2)
const flags = args.filter((arg) => arg.startsWith('--'))
const positional = args.filter((arg) => !arg.startsWith('--'))
const [entryPath, nameOverride] = positional

if (!entryPath) {
  console.error('Usage : node scripts/build.mjs <chemin/entree.ts> [nom-de-sortie] [--watch]')
  process.exit(1)
}

// Nom de sortie : celui donné en argument, sinon le nom du fichier d'entrée sans extension
const outputName = nameOverride || basename(entryPath, extname(entryPath))

// rollup.config.ts lit ces deux variables pour choisir l'entrée et le fichier de sortie
const rollupArgs = [
  '--config',
  'rollup.config.ts',
  '--environment',
  `file_path:${entryPath},file:${outputName}`,
  '--configPlugin',
  '@rollup/plugin-typescript',
]
if (flags.includes('--watch')) rollupArgs.push('--watch')

const result = spawnSync(process.execPath, [ROLLUP_BIN, ...rollupArgs], { stdio: 'inherit' })
process.exit(result.status ?? 1)
