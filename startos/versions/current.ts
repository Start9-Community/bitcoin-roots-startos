import { IMPOSSIBLE, T, VersionInfo } from '@start9labs/start-sdk'
import { readFile, rm, writeFile } from 'fs/promises'
import { bitcoinConfFile } from '../fileModels/bitcoin.conf'
import { clearPeerOnionTarget } from '../utils'

/**
 * Reset all mempool settings to undefined so the new flavor's upstream
 * defaults take effect.
 */
const mempoolReset = {
  // Shared mempool settings
  persistmempool: undefined,
  maxmempool: undefined,
  mempoolexpiry: undefined,
  mempoolfullrbf: undefined,
  permitbaremultisig: undefined,
  datacarrier: undefined,
  datacarriersize: undefined,
  // Knots/Roots policy settings
  permitbaredatacarrier: undefined,
  rejectparasites: undefined,
  rejecttokens: undefined,
  mempoolreplacement: undefined,
  mempooltruc: undefined,
  permitbareanchor: undefined,
  permitephemeral: undefined,
  minrelaytxfee: undefined,
  bytespersigop: undefined,
  bytespersigopstrict: undefined,
  maxtxlegacysigops: undefined,
  limitancestorcount: undefined,
  limitancestorsize: undefined,
  limitdescendantcount: undefined,
  limitdescendantsize: undefined,
  permitbarepubkey: undefined,
  maxscriptsize: undefined,
  datacarriercost: undefined,
  acceptnonstddatacarrier: undefined,
  dustrelayfee: undefined,
  acceptunknownwitness: undefined,
  minrelaycoinblocks: undefined,
  minrelaymaturity: undefined,
}

// Keys Core does not model and would carry over verbatim; Roots' writer always emits deprecatedrpc.
const rootsOnlyKey =
  /^(deprecatedrpc=create_bdb|blockmaxsize=|blockreconstructionextratxnsize=)/

const toCore = async ({ effects }: { effects: T.Effects }) => {
  await bitcoinConfFile.merge(effects, mempoolReset)
  const path = '/media/startos/volumes/main/bitcoin.conf'
  const conf = await readFile(path, 'utf8')
  await writeFile(
    path,
    conf
      .split('\n')
      .filter((line) => !rootsOnlyKey.test(line))
      .join('\n'),
  )
  await clearPeerOnionTarget(effects)
}

export const current = VersionInfo.of({
  version: '#roots:29.4:10',
  releaseNotes: {
    en_US: `- Once synced, Bitcoin uses less memory, especially after running for a long time.
- When Bitcoin stops because its block data or databases are corrupt, StartOS shows a task to run the reindex that repairs it, instead of restarting Bitcoin repeatedly.`,
    es_ES: `- Una vez sincronizado, Bitcoin usa menos memoria, sobre todo tras mucho tiempo en funcionamiento.
- Cuando Bitcoin se detiene porque sus datos de bloques o sus bases de datos están dañados, StartOS muestra una tarea para ejecutar la reindexación que los repara, en lugar de reiniciar Bitcoin repetidamente.`,
    de_DE: `- Nach der Synchronisierung benötigt Bitcoin weniger Arbeitsspeicher, besonders nach längerer Laufzeit.
- Wenn Bitcoin wegen beschädigter Blockdaten oder Datenbanken anhält, zeigt StartOS eine Aufgabe zum Ausführen der Neuindizierung an, die sie repariert, statt Bitcoin immer wieder neu zu starten.`,
    pl_PL: `- Po zsynchronizowaniu Bitcoin zużywa mniej pamięci, zwłaszcza po długim czasie działania.
- Gdy Bitcoin zatrzymuje się z powodu uszkodzonych danych bloków lub baz danych, StartOS pokazuje zadanie uruchomienia przeindeksowania, które je naprawia, zamiast wielokrotnie restartować Bitcoin.`,
    fr_FR: `- Une fois synchronisé, Bitcoin utilise moins de mémoire, surtout après une longue période de fonctionnement.
- Lorsque Bitcoin s’arrête parce que ses données de blocs ou ses bases de données sont corrompues, StartOS affiche une tâche pour lancer la réindexation qui les répare, au lieu de redémarrer Bitcoin en boucle.`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
    other: {
      // Core ↔ #roots, keyed by Core major series.
      ['^28']: {
        up: async ({ effects }) => {
          await bitcoinConfFile.merge(effects, mempoolReset)
        },
        down: toCore,
      },
      ['^29']: {
        up: async ({ effects }) => {
          await bitcoinConfFile.merge(effects, mempoolReset)
        },
        down: toCore,
      },
      ['^30']: {
        up: async ({ effects }) => {
          await bitcoinConfFile.merge(effects, mempoolReset)
          await rm('/media/startos/volumes/main/indexes/coinstatsindex', {
            recursive: true,
            force: true,
          }).catch(console.error)
        },
        down: toCore,
      },
      // Core 32 wallets containing unused() descriptors require Core 32.
      // Core 32's txindex stays readable: 29.4 re-indexes from its own legacy locator.
      ['>=31:0 && <33:0']: {
        up: async ({ effects }) => {
          await bitcoinConfFile.merge(effects, mempoolReset)
          await rm('/media/startos/volumes/main/fee_estimates.dat', {
            force: true,
          }).catch(console.error)
          await rm('/media/startos/volumes/main/indexes/coinstatsindex', {
            recursive: true,
            force: true,
          }).catch(console.error)
        },
        down: toCore,
      },
      ['^#knotsprerdts:29.3']: {
        up: async ({ effects }) => {
          await bitcoinConfFile.merge(effects, mempoolReset)
        },
        down: async ({ effects }) => {
          await bitcoinConfFile.merge(effects, mempoolReset)
          await clearPeerOnionTarget(effects)
        },
      },
      // #knots through :7 ran Knots 29.3.knots20260210 or earlier; :8 is the first RDTS build.
      ['<=#knots:29.3:7']: {
        up: async ({ effects }) => {
          await bitcoinConfFile.merge(effects, mempoolReset)
        },
      },
    },
  },
})
  .satisfies('29.4:16')
  .satisfies('28.4:28')
