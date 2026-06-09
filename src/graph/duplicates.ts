import type { PackageNode, UnifiedLockFile } from '../types'

export interface DuplicateInfo {
  name: string
  versions: Array<{
    version: string
    ids: string[]
    count: number
    gzipSize?: number
  }>
  totalCount: number
  wastedBytes?: number
}

export function detectDuplicates(lockFile: UnifiedLockFile): DuplicateInfo[] {
  const byName = new Map<string, Map<string, string[]>>()

  for (const pkg of lockFile.packages.values()) {
    if (!byName.has(pkg.name)) {
      byName.set(pkg.name, new Map())
    }
    const versionMap = byName.get(pkg.name)!
    if (!versionMap.has(pkg.version)) {
      versionMap.set(pkg.version, [])
    }
    versionMap.get(pkg.version)!.push(pkg.id)
  }

  const result: DuplicateInfo[] = []

  for (const [name, versionMap] of byName.entries()) {
    if (versionMap.size <= 1) continue

    const versions: DuplicateInfo['versions'] = []
    let totalCount = 0

    for (const [version, ids] of versionMap.entries()) {
      versions.push({
        version,
        ids,
        count: ids.length,
        gzipSize: estimateSize(name, version)
      })
      totalCount += ids.length
    }

    result.push({
      name,
      versions: versions.sort((a, b) => b.count - a.count),
      totalCount,
      wastedBytes: calculateWastedBytes(versions)
    })
  }

  return result.sort((a, b) => (b.wastedBytes ?? 0) - (a.wastedBytes ?? 0))
}

export function getDuplicateNodes(
  nodes: Map<string, PackageNode>,
  name: string
): PackageNode[] {
  const result: PackageNode[] = []
  for (const node of nodes.values()) {
    if (node.name === name) {
      result.push(node)
    }
  }
  return result
}

export function isDuplicate(node: PackageNode, duplicates: DuplicateInfo[]): boolean {
  return duplicates.some(d => d.name === node.name)
}

export function getDuplicateInfo(
  node: PackageNode,
  duplicates: DuplicateInfo[]
): DuplicateInfo | null {
  return duplicates.find(d => d.name === node.name) ?? null
}

function estimateSize(name: string, _version: string): number {
  const baseSizes: Record<string, number> = {
    'react': 42000,
    'react-dom': 126000,
    'lodash': 71000,
    'lodash-es': 63000,
    'moment': 68000,
    'axios': 17000,
    'vue': 105000,
    'angular': 180000,
    'express': 57000,
    'webpack': 215000,
    'typescript': 16700000,
    'eslint': 890000,
    'jest': 350000,
    'vite': 250000,
    'rollup': 220000,
    'babel-core': 200000,
    '@babel/core': 200000,
    'postcss': 190000,
    'tailwindcss': 250000,
    'redux': 16000,
    'mobx': 53000,
    'rxjs': 140000,
    'dayjs': 7000,
    'date-fns': 40000,
    'uuid': 3500,
    'lodash': 71000,
    'core-js': 300000,
    'regenerator-runtime': 6000,
    'tslib': 10000
  }

  if (baseSizes[name]) return baseSizes[name]

  const hash = simpleHash(name)
  return 5000 + (hash % 100000)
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

function calculateWastedBytes(versions: DuplicateInfo['versions']): number {
  if (versions.length <= 1) return 0

  const sorted = [...versions].sort((a, b) => b.count - a.count)
  const baseVersion = sorted[0]
  let wasted = 0

  for (let i = 1; i < sorted.length; i++) {
    const extraCopies = sorted[i].count - 1
    if (extraCopies > 0 && baseVersion.gzipSize) {
      wasted += extraCopies * baseVersion.gzipSize
    } else if (sorted[i].gzipSize) {
      wasted += sorted[i].count * sorted[i].gzipSize
    }
  }

  return wasted
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
