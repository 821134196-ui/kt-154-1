import type { UnifiedLockFile, LockDiffResult, DiffChange, DependencyGraph, PackageNode } from '../types'
import { buildDependencyGraph } from '../graph'

export interface DiffOptions {
  includeDev?: boolean
  includeOptional?: boolean
  detectUpgradeImpact?: boolean
}

export function diffLockFiles(
  lockA: UnifiedLockFile,
  lockB: UnifiedLockFile,
  options: DiffOptions = {}
): LockDiffResult {
  const { includeDev = true, includeOptional = true, detectUpgradeImpact = true } = options

  const changes: DiffChange[] = []

  const depsA = collectAllDeps(lockA, includeDev, includeOptional)
  const depsB = collectAllDeps(lockB, includeDev, includeOptional)

  const namesA = new Set(depsA.keys())
  const namesB = new Set(depsB.keys())
  const allNames = new Set([...namesA, ...namesB])

  const directA = new Set(getDirectDepNames(lockA, includeDev))
  const directB = new Set(getDirectDepNames(lockB, includeDev))

  for (const name of allNames) {
    const inA = namesA.has(name)
    const inB = namesB.has(name)

    if (inA && !inB) {
      changes.push({
        type: 'removed',
        name,
        oldVersion: depsA.get(name),
        impact: directA.has(name) ? 'direct' : 'transitive'
      })
    } else if (!inA && inB) {
      changes.push({
        type: 'added',
        name,
        newVersion: depsB.get(name),
        impact: directB.has(name) ? 'direct' : 'transitive'
      })
    } else {
      const verA = depsA.get(name)
      const verB = depsB.get(name)
      if (verA !== verB) {
        changes.push({
          type: 'modified',
          name,
          oldVersion: verA,
          newVersion: verB,
          impact: directA.has(name) || directB.has(name) ? 'direct' : 'transitive',
          scopeChange: directA.has(name) !== directB.has(name)
        })
      }
    }
  }

  const addedCount = changes.filter(c => c.type === 'added').length
  const removedCount = changes.filter(c => c.type === 'removed').length
  const modifiedCount = changes.filter(c => c.type === 'modified').length

  let upgradeImpact: string[] = []
  if (detectUpgradeImpact) {
    upgradeImpact = calculateUpgradeImpact(lockB, changes)
  }

  return {
    packageA: lockA,
    packageB: lockB,
    changes,
    addedCount,
    removedCount,
    modifiedCount,
    upgradeImpact
  }
}

function collectAllDeps(
  lock: UnifiedLockFile,
  includeDev: boolean,
  includeOptional: boolean
): Map<string, string> {
  const result = new Map<string, string>()

  for (const pkg of lock.packages.values()) {
    if (pkg.scope === 'development' && !includeDev) continue
    if (pkg.scope === 'optional' && !includeOptional) continue
    if (!result.has(pkg.name) || compareVersions(pkg.version, result.get(pkg.name)!) > 0) {
      result.set(pkg.name, pkg.version)
    }
  }

  return result
}

function getDirectDepNames(lock: UnifiedLockFile, includeDev: boolean): string[] {
  const names: string[] = []

  for (const id of lock.rootDependencies) {
    const name = id.split('@').slice(0, -1).join('@')
    names.push(name)
  }

  if (includeDev) {
    for (const id of lock.rootDevDependencies) {
      const name = id.split('@').slice(0, -1).join('@')
      names.push(name)
    }
  }

  return names
}

function compareVersions(a: string, b: string): number {
  const partsA = (a.match(/\d+/g) ?? ['0']).map(n => parseInt(n))
  const partsB = (b.match(/\d+/g) ?? ['0']).map(n => parseInt(n))

  for (let i = 0; i < Math.max(partsA.length, partsB.length); i++) {
    const pa = partsA[i] ?? 0
    const pb = partsB[i] ?? 0
    if (pa !== pb) return pa - pb
  }
  return 0
}

function calculateUpgradeImpact(
  lockB: UnifiedLockFile,
  changes: DiffChange[]
): string[] {
  const modified = changes.filter(c => c.type === 'modified' && c.newVersion && c.oldVersion)
  const impactSet = new Set<string>()

  const graphB = buildDependencyGraph(lockB)
  const byName = new Map<string, PackageNode>()

  for (const node of graphB.flatMap.values()) {
    if (node.id !== '__root__') {
      byName.set(node.name, node)
    }
  }

  for (const change of modified) {
    const node = byName.get(change.name)
    if (node) {
      collectDependents(node, graphB.flatMap, impactSet, change.name)
    }
  }

  return [...impactSet]
}

function collectDependents(
  target: PackageNode,
  flatMap: Map<string, PackageNode>,
  impact: Set<string>,
  originalChange: string
): void {
  for (const node of flatMap.values()) {
    if (node.id === '__root__') continue
    if (node.name === originalChange) continue
    if (impact.has(node.name)) continue

    const hasDep = node.children.some(c => c.name === target.name)
    if (hasDep) {
      impact.add(node.name)
      collectDependents(node, flatMap, impact, originalChange)
    }
  }
}

export function formatChangeSummary(result: LockDiffResult): string {
  const parts: string[] = []
  if (result.addedCount > 0) parts.push(`+${result.addedCount} 新增`)
  if (result.removedCount > 0) parts.push(`-${result.removedCount} 移除`)
  if (result.modifiedCount > 0) parts.push(`~${result.modifiedCount} 修改`)
  return parts.join(' | ') || '无变化'
}

export function filterChanges(
  changes: DiffChange[],
  filters: {
    types?: Array<'added' | 'removed' | 'modified'>
    impact?: Array<'direct' | 'transitive'>
    search?: string
  }
): DiffChange[] {
  return changes.filter(c => {
    if (filters.types && !filters.types.includes(c.type)) return false
    if (filters.impact && !filters.impact.includes(c.impact)) return false
    if (filters.search && !c.name.toLowerCase().includes(filters.search.toLowerCase())) return false
    return true
  })
}

export function groupChangesByType(
  changes: DiffChange[]
): Record<'added' | 'removed' | 'modified', DiffChange[]> {
  return {
    added: changes.filter(c => c.type === 'added'),
    removed: changes.filter(c => c.type === 'removed'),
    modified: changes.filter(c => c.type === 'modified')
  }
}

export function getVersionChangeType(
  oldVersion: string | undefined,
  newVersion: string | undefined
): 'major' | 'minor' | 'patch' | 'unknown' {
  if (!oldVersion || !newVersion) return 'unknown'

  const oldParts = (oldVersion.match(/\d+/g) ?? ['0', '0', '0']).map(n => parseInt(n))
  const newParts = (newVersion.match(/\d+/g) ?? ['0', '0', '0']).map(n => parseInt(n))

  if (oldParts[0] !== newParts[0]) return 'major'
  if (oldParts[1] !== newParts[1]) return 'minor'
  if (oldParts[2] !== newParts[2]) return 'patch'
  return 'unknown'
}
