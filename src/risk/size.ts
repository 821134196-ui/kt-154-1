import type { PackageSizeInfo } from '../types'

interface SizeDBEntry {
  name: string
  gzipSize: number
  unpackedSize: number
  dependencyCount?: number
}

const KNOWN_SIZES: Record<string, SizeDBEntry> = {
  'react': { name: 'react', gzipSize: 42104, unpackedSize: 320438, dependencyCount: 2 },
  'react-dom': { name: 'react-dom', gzipSize: 126359, unpackedSize: 837589, dependencyCount: 3 },
  'react-is': { name: 'react-is', gzipSize: 5327, unpackedSize: 27914, dependencyCount: 0 },
  'vue': { name: 'vue', gzipSize: 105477, unpackedSize: 725790, dependencyCount: 5 },
  'lodash': { name: 'lodash', gzipSize: 71435, unpackedSize: 1451047, dependencyCount: 0 },
  'lodash-es': { name: 'lodash-es', gzipSize: 63050, unpackedSize: 1384180, dependencyCount: 0 },
  'moment': { name: 'moment', gzipSize: 68065, unpackedSize: 5458874, dependencyCount: 0 },
  'dayjs': { name: 'dayjs', gzipSize: 6961, unpackedSize: 51200, dependencyCount: 0 },
  'date-fns': { name: 'date-fns', gzipSize: 40250, unpackedSize: 434506, dependencyCount: 0 },
  'axios': { name: 'axios', gzipSize: 17290, unpackedSize: 113016, dependencyCount: 2 },
  'express': { name: 'express', gzipSize: 57123, unpackedSize: 284143, dependencyCount: 30 },
  'webpack': { name: 'webpack', gzipSize: 215000, unpackedSize: 3200000, dependencyCount: 85 },
  'vite': { name: 'vite', gzipSize: 250000, unpackedSize: 1800000, dependencyCount: 45 },
  'rollup': { name: 'rollup', gzipSize: 220000, unpackedSize: 1400000, dependencyCount: 20 },
  'typescript': { name: 'typescript', gzipSize: 16700000, unpackedSize: 72000000, dependencyCount: 0 },
  'eslint': { name: 'eslint', gzipSize: 890000, unpackedSize: 4500000, dependencyCount: 90 },
  'jest': { name: 'jest', gzipSize: 350000, unpackedSize: 1800000, dependencyCount: 65 },
  '@babel/core': { name: '@babel/core', gzipSize: 200000, unpackedSize: 950000, dependencyCount: 15 },
  '@babel/preset-env': { name: '@babel/preset-env', gzipSize: 185000, unpackedSize: 850000, dependencyCount: 60 },
  'postcss': { name: 'postcss', gzipSize: 190000, unpackedSize: 800000, dependencyCount: 8 },
  'tailwindcss': { name: 'tailwindcss', gzipSize: 250000, unpackedSize: 2000000, dependencyCount: 40 },
  'redux': { name: 'redux', gzipSize: 16105, unpackedSize: 126315, dependencyCount: 1 },
  'mobx': { name: 'mobx', gzipSize: 53000, unpackedSize: 280000, dependencyCount: 0 },
  'rxjs': { name: 'rxjs', gzipSize: 140611, unpackedSize: 927195, dependencyCount: 1 },
  'uuid': { name: 'uuid', gzipSize: 3544, unpackedSize: 16333, dependencyCount: 0 },
  'core-js': { name: 'core-js', gzipSize: 300000, unpackedSize: 2200000, dependencyCount: 0 },
  'tslib': { name: 'tslib', gzipSize: 10326, unpackedSize: 45506, dependencyCount: 0 },
  'regenerator-runtime': { name: 'regenerator-runtime', gzipSize: 6171, unpackedSize: 27894, dependencyCount: 0 },
  'semver': { name: 'semver', gzipSize: 12000, unpackedSize: 53000, dependencyCount: 1 },
  'js-yaml': { name: 'js-yaml', gzipSize: 56000, unpackedSize: 260000, dependencyCount: 1 },
  'minimist': { name: 'minimist', gzipSize: 5160, unpackedSize: 23230, dependencyCount: 0 },
  'marked': { name: 'marked', gzipSize: 30000, unpackedSize: 140000, dependencyCount: 0 },
  'flat': { name: 'flat', gzipSize: 3800, unpackedSize: 15294, dependencyCount: 0 },
  'ansi-regex': { name: 'ansi-regex', gzipSize: 1919, unpackedSize: 5134, dependencyCount: 0 },
  'loader-utils': { name: 'loader-utils', gzipSize: 13000, unpackedSize: 45000, dependencyCount: 4 },
  'xml2js': { name: 'xml2js', gzipSize: 18000, unpackedSize: 80000, dependencyCount: 2 },
  'dicer': { name: 'dicer', gzipSize: 16000, unpackedSize: 65000, dependencyCount: 1 },
  'flask': { name: 'flask', gzipSize: 250000, unpackedSize: 1200000, dependencyCount: 8 },
  'django': { name: 'django', gzipSize: 3500000, unpackedSize: 28000000, dependencyCount: 5 },
  'fastapi': { name: 'fastapi', gzipSize: 200000, unpackedSize: 900000, dependencyCount: 7 },
  'requests': { name: 'requests', gzipSize: 145000, unpackedSize: 600000, dependencyCount: 9 },
  'numpy': { name: 'numpy', gzipSize: 8500000, unpackedSize: 35000000, dependencyCount: 0 },
  'pandas': { name: 'pandas', gzipSize: 15000000, unpackedSize: 65000000, dependencyCount: 5 },
  'pyyaml': { name: 'pyyaml', gzipSize: 65000, unpackedSize: 250000, dependencyCount: 1 },
  'werkzeug': { name: 'werkzeug', gzipSize: 450000, unpackedSize: 1800000, dependencyCount: 0 },
  'urllib3': { name: 'urllib3', gzipSize: 250000, unpackedSize: 1000000, dependencyCount: 0 },
  'pytest': { name: 'pytest', gzipSize: 450000, unpackedSize: 2000000, dependencyCount: 12 },
  'setuptools': { name: 'setuptools', gzipSize: 600000, unpackedSize: 2500000, dependencyCount: 3 }
}

export interface PackageSizeDatabase {
  getSize(name: string, version?: string): PackageSizeInfo | undefined
  getTotalSize(names: Array<{ name: string; version?: string }>): { gzip: number; unpacked: number }
}

export class StubPackageSizeDatabase implements PackageSizeDatabase {
  getSize(name: string, version?: string): PackageSizeInfo | undefined {
    const known = KNOWN_SIZES[name.toLowerCase()]
    if (known) {
      return {
        ...known,
        version: version ?? 'latest'
      }
    }

    const hash = simpleHash(name)
    const baseSize = 5000 + (hash % 100000)
    const depCount = hash % 20

    return {
      name,
      version: version ?? 'latest',
      gzipSize: baseSize,
      unpackedSize: baseSize * (2 + (hash % 5)),
      dependencyCount: depCount
    }
  }

  getTotalSize(names: Array<{ name: string; version?: string }>): { gzip: number; unpacked: number } {
    let gzip = 0
    let unpacked = 0

    for (const pkg of names) {
      const size = this.getSize(pkg.name, pkg.version)
      if (size) {
        gzip += size.gzipSize
        unpacked += size.unpackedSize
      }
    }

    return { gzip, unpacked }
  }
}

function simpleHash(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  return Math.abs(hash)
}

const defaultSizeDB = new StubPackageSizeDatabase()

export function getPackageSize(name: string, version?: string): PackageSizeInfo | undefined {
  return defaultSizeDB.getSize(name, version)
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

export function calculateSizeDistribution(
  packages: Array<{ name: string; gzipSize: number }>
): Array<{ name: string; gzipSize: number; percentage: number }> {
  const total = packages.reduce((sum, p) => sum + p.gzipSize, 0)
  if (total === 0) return []

  return packages
    .map(p => ({
      ...p,
      percentage: (p.gzipSize / total) * 100
    }))
    .sort((a, b) => b.gzipSize - a.gzipSize)
}
