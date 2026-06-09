import type {
  UnifiedLockFile,
  DependencyGraph,
  PackageNode,
  UnifiedDependency,
  VulnerabilityInfo,
  RiskFlags,
  Ecosystem,
  DependencyScope
} from '../types'
import { getRiskFlags, getVulnerabilities, emptyRiskFlags } from '../risk'

interface BuildOptions {
  includeDev?: boolean
  includeOptional?: boolean
  maxDepth?: number
}

export function buildDependencyGraph(
  lockFile: UnifiedLockFile,
  options: BuildOptions = {}
): DependencyGraph {
  const {
    includeDev = true,
    includeOptional = true,
    maxDepth = 50
  } = options

  const flatMap = new Map<string, PackageNode>()
  const cycles: string[][] = []

  const rootNode: PackageNode = {
    id: '__root__',
    name: lockFile.rootProject?.name ?? 'root',
    version: lockFile.rootProject?.version ?? '0.0.0',
    ecosystem: lockFile.ecosystem,
    scope: 'production',
    depth: 0,
    children: [],
    isDirect: false,
    risks: emptyRiskFlags(),
    vulnerabilities: []
  }

  flatMap.set(rootNode.id, rootNode)

  const visited = new Set<string>()
  const pathStack: string[] = []

  const rootIds = [
    ...lockFile.rootDependencies,
    ...(includeDev ? lockFile.rootDevDependencies : [])
  ]

  for (const rootDepId of rootIds) {
    const child = buildNodeRecursive(
      rootDepId,
      lockFile,
      lockFile.packages,
      1,
      maxDepth,
      includeDev,
      includeOptional,
      visited,
      pathStack,
      cycles,
      flatMap,
      true,
      null
    )
    if (child) {
      rootNode.children.push(child)
    }
  }

  const duplicates = findDuplicates(flatMap)

  return {
    root: rootNode,
    flatMap,
    cycles,
    duplicates
  }
}

function buildNodeRecursive(
  depId: string,
  lockFile: UnifiedLockFile,
  packages: Map<string, UnifiedDependency>,
  depth: number,
  maxDepth: number,
  includeDev: boolean,
  includeOptional: boolean,
  visited: Set<string>,
  pathStack: string[],
  cycles: string[][],
  flatMap: Map<string, PackageNode>,
  isDirect: boolean,
  parentId: string | null
): PackageNode | null {
  if (depth > maxDepth) return null

  if (pathStack.includes(depId)) {
    const cycleStart = pathStack.indexOf(depId)
    const cycle = [...pathStack.slice(cycleStart), depId]
    cycles.push(cycle)
    return null
  }

  if (visited.has(depId)) {
    const existing = flatMap.get(depId)
    if (existing) {
      return {
        ...existing,
        children: [],
        dedupedTo: existing.id
      }
    }
    return null
  }

  const pkg = findPackageById(depId, packages)
  if (!pkg) {
    const parts = depId.split('@')
    const version = parts.pop() ?? ''
    const name = parts.join('@')
    const stubNode: PackageNode = {
      id: depId,
      name,
      version: version || 'unknown',
      ecosystem: lockFile.ecosystem,
      scope: 'production',
      depth,
      parentId: parentId ?? undefined,
      children: [],
      isDirect,
      risks: emptyRiskFlags(),
      vulnerabilities: []
    }
    flatMap.set(depId, stubNode)
    visited.add(depId)
    return stubNode
  }

  if (pkg.scope === 'development' && !includeDev) return null
  if (pkg.scope === 'optional' && !includeOptional) return null

  visited.add(depId)
  pathStack.push(depId)

  const risks: RiskFlags = getRiskFlags(pkg.name, pkg.version, pkg.ecosystem)
  const vulnerabilities: VulnerabilityInfo[] = getVulnerabilities(pkg.name, pkg.version)

  const node: PackageNode = {
    id: pkg.id,
    name: pkg.name,
    version: pkg.version,
    ecosystem: pkg.ecosystem,
    scope: pkg.scope,
    depth,
    parentId: parentId ?? undefined,
    children: [],
    isDirect,
    risks,
    vulnerabilities
  }

  flatMap.set(pkg.id, node)

  const allChildIds = [
    ...pkg.dependencies,
    ...(includeOptional ? pkg.optionalDependencies : []),
    ...pkg.peerDependencies
  ]

  const uniqueChildIds = [...new Set(allChildIds)]

  for (const childId of uniqueChildIds) {
    const childNode = buildNodeRecursive(
      childId,
      lockFile,
      packages,
      depth + 1,
      maxDepth,
      includeDev,
      includeOptional,
      visited,
      pathStack,
      cycles,
      flatMap,
      false,
      pkg.id
    )
    if (childNode) {
      node.children.push(childNode)
    }
  }

  pathStack.pop()
  return node
}

function findPackageById(
  id: string,
  packages: Map<string, UnifiedDependency>
): UnifiedDependency | undefined {
  if (packages.has(id)) {
    return packages.get(id)
  }

  const parts = id.split('@')
  const version = parts.pop() ?? ''
  const name = parts.join('@')

  for (const pkg of packages.values()) {
    if (pkg.name === name) {
      if (pkg.version === version) return pkg
      if (version === '' || version === 'unknown') return pkg
      if (pkg.version.startsWith(version.split('.').slice(0, 2).join('.'))) {
        return pkg
      }
    }
  }

  return undefined
}

function findDuplicates(flatMap: Map<string, PackageNode>): Array<{
  name: string
  versions: string[]
  count: number
}> {
  const byName = new Map<string, string[]>()

  for (const node of flatMap.values()) {
    if (node.id === '__root__') continue
    if (!byName.has(node.name)) {
      byName.set(node.name, [])
    }
    const versions = byName.get(node.name)!
    if (!versions.includes(node.version)) {
      versions.push(node.version)
    }
  }

  const result: Array<{ name: string; versions: string[]; count: number }> = []
  for (const [name, versions] of byName.entries()) {
    if (versions.length > 1) {
      result.push({
        name,
        versions: versions.sort(),
        count: versions.length
      })
    }
  }

  return result.sort((a, b) => b.count - a.count)
}

export function searchNodes(
  graph: DependencyGraph,
  query: string,
  options?: { byName?: boolean; byVersion?: boolean; minDepth?: number; maxDepth?: number }
): PackageNode[] {
  const { byName = true, byVersion = false, minDepth = 0, maxDepth = Infinity } = options ?? {}
  const lowerQuery = query.toLowerCase().trim()
  if (!lowerQuery) return []

  const results: PackageNode[] = []

  for (const node of graph.flatMap.values()) {
    if (node.id === '__root__') continue
    if (node.depth < minDepth || node.depth > maxDepth) continue

    const nameMatch = byName && node.name.toLowerCase().includes(lowerQuery)
    const versionMatch = byVersion && node.version.toLowerCase().includes(lowerQuery)

    if (nameMatch || versionMatch) {
      results.push(node)
    }
  }

  return results
}

export function getNodePath(graph: DependencyGraph, targetId: string): PackageNode[] {
  const path: PackageNode[] = []
  let current = graph.flatMap.get(targetId)

  while (current) {
    path.unshift(current)
    if (!current.parentId) break
    current = graph.flatMap.get(current.parentId)
  }

  if (!path.length || path[0].id !== graph.root.id) {
    path.unshift(graph.root)
  }

  return path
}

export function getRiskyNodes(graph: DependencyGraph): PackageNode[] {
  const result: PackageNode[] = []
  for (const node of graph.flatMap.values()) {
    if (node.id === '__root__') continue
    if (node.risks.hasVulnerabilities || node.risks.isDeprecated || node.risks.licenseRisk === 'danger') {
      result.push(node)
    }
  }
  return result
}

export function getTotalSize(graph: DependencyGraph): {
  gzip: number
  unpacked: number
  count: number
} {
  let gzip = 0
  let unpacked = 0
  let count = 0

  for (const node of graph.flatMap.values()) {
    if (node.id === '__root__') continue
    if (node.risks.size) {
      gzip += node.risks.size.gzipSize
      unpacked += node.risks.size.unpackedSize
      count++
    }
  }

  return { gzip, unpacked, count }
}

export function filterByScope(
  graph: DependencyGraph,
  scopes: DependencyScope[]
): DependencyGraph {
  const filtered = new Map<string, PackageNode>()

  for (const [id, node] of graph.flatMap.entries()) {
    if (id === '__root__' || scopes.includes(node.scope)) {
      filtered.set(id, node)
    }
  }

  return {
    ...graph,
    flatMap: filtered
  }
}

export function filterByEcosystem(
  graph: DependencyGraph,
  ecosystems: Ecosystem[]
): DependencyGraph {
  const filtered = new Map<string, PackageNode>()

  for (const [id, node] of graph.flatMap.entries()) {
    if (id === '__root__' || ecosystems.includes(node.ecosystem)) {
      filtered.set(id, node)
    }
  }

  return {
    ...graph,
    flatMap: filtered
  }
}
