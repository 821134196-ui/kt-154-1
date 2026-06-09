import type { PackageNode, UnifiedLockFile } from '../types'

export function detectCycles(lockFile: UnifiedLockFile): string[][] {
  const cycles: string[][] = []
  const visited = new Set<string>()
  const recStack: string[] = []

  function dfs(nodeId: string): void {
    if (recStack.includes(nodeId)) {
      const cycleStart = recStack.indexOf(nodeId)
      const cycle = [...recStack.slice(cycleStart), nodeId]
      cycles.push(cycle)
      return
    }

    if (visited.has(nodeId)) return

    visited.add(nodeId)
    recStack.push(nodeId)

    const pkg = lockFile.packages.get(nodeId)
    if (pkg) {
      const neighbors = [...pkg.dependencies, ...pkg.optionalDependencies]
      for (const neighbor of neighbors) {
        dfs(neighbor)
      }
    }

    recStack.pop()
  }

  for (const id of lockFile.rootDependencies) {
    dfs(id)
  }
  for (const id of lockFile.rootDevDependencies) {
    dfs(id)
  }

  return deduplicateCycles(cycles)
}

function deduplicateCycles(cycles: string[][]): string[][] {
  const seen = new Set<string>()
  const result: string[][] = []

  for (const cycle of cycles) {
    const key = normalizeCycle(cycle)
    if (!seen.has(key)) {
      seen.add(key)
      result.push(cycle)
    }
  }

  return result
}

function normalizeCycle(cycle: string[]): string {
  if (cycle.length <= 1) return cycle.join('|')

  const nodes = cycle.slice(0, -1)
  const minIndex = nodes.indexOf([...nodes].sort()[0])
  const rotated = [...nodes.slice(minIndex), ...nodes.slice(0, minIndex)]
  return rotated.join('|')
}

export function isNodeInCycle(node: PackageNode, cycles: string[][]): boolean {
  return cycles.some(cycle => cycle.includes(node.id))
}

export function getCycleForNode(nodeId: string, cycles: string[][]): string[] | null {
  for (const cycle of cycles) {
    if (cycle.includes(nodeId)) {
      return cycle
    }
  }
  return null
}

export function formatCyclePath(cycle: string[]): string {
  return cycle.join(' → ')
}

export function getCycleSeverity(cycle: string[]): 'low' | 'medium' | 'high' {
  if (cycle.length <= 3) return 'high'
  if (cycle.length <= 6) return 'medium'
  return 'low'
}
