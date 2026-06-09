import { BaseLockParser } from './base'
import type { Ecosystem, UnifiedLockFile } from '../types'

interface YarnEntry {
  version: string
  resolved?: string
  integrity?: string
  dependencies?: Record<string, string>
  optionalDependencies?: Record<string, string>
}

export class YarnLockParser extends BaseLockParser {
  readonly ecosystem: Ecosystem = 'yarn'

  readonly match = (fileName: string, content: string): boolean => {
    if (fileName.toLowerCase() === 'yarn.lock') return true
    return content.includes('yarn lockfile') || /^# yarn v\d/m.test(content)
  }

  parse(content: string, fileName: string): UnifiedLockFile {
    const result = this.createEmptyLockFile('yarn')
    result.rootProject = { name: fileName.replace('.lock', '') }
    result.lockFileVersion = this.detectVersion(content)

    const entries = this.parseEntries(content)

    for (const [specs, entry] of entries) {
      const primaryName = specs[0].split('@').slice(0, -1).join('@')

      const deps = Object.entries(entry.dependencies ?? {}).map(([name, ver]) => {
        const found = [...entries.keys()].flat().find(s => {
          const parts = s.split('@')
          const n = parts.slice(0, -1).join('@')
          const v = parts[parts.length - 1]
          return n === name && this.satisfiesSimple(v, ver)
        })
        if (found) {
          const p = found.split('@')
          const resolvedName = p.slice(0, -1).join('@')
          const foundEntry = entries.get(
            [...entries.keys()].find(k => k.includes(found))!
          )
          return this.makeId(resolvedName, foundEntry?.version ?? ver)
        }
        return this.makeId(name, ver.replace(/^[\^~]/, ''))
      })

      const dep = this.createDependency({
        name: primaryName,
        version: entry.version,
        ecosystem: 'yarn',
        scope: 'production',
        resolved: entry.resolved,
        integrity: entry.integrity,
        dependencies: deps,
        optionalDependencies: Object.keys(entry.optionalDependencies ?? {})
      })

      result.packages.set(dep.id, dep)
    }

    result.rootDependencies = [...result.packages.keys()]
    return result
  }

  private detectVersion(content: string): number {
    if (content.includes('__metadata')) return 3
    if (content.startsWith('# yarn lockfile v1')) return 1
    return 1
  }

  private parseEntries(content: string): Map<string[], YarnEntry> {
    const result = new Map<string[], YarnEntry>()
    const lines = content.split('\n')
    let i = 0

    while (i < lines.length) {
      const line = lines[i]

      if (/^__metadata:/.test(line)) {
        while (i < lines.length && /^\s/.test(lines[i] || ' ')) i++
        continue
      }

      if (/^\s*$/.test(line) || /^\s*#/.test(line)) {
        i++
        continue
      }

      if (/^[^\s]/.test(line)) {
        const specs: string[] = []
        const specLine = line.endsWith(':') ? line.slice(0, -1) : line

        for (const part of specLine.split(',')) {
          const trimmed = part.trim().replace(/^"/, '').replace(/"$/, '')
          if (trimmed) specs.push(trimmed)
        }

        i++
        const entry: YarnEntry = { version: '', dependencies: {}, optionalDependencies: {} }
        let currentKey: keyof YarnEntry | null = null

        while (i < lines.length && /^\s/.test(lines[i])) {
          const current = lines[i]
          const match = current.match(/^\s{2}"?([^":]+)"?:\s*"?(.*?)"?$/)

          if (match) {
            const [, key, value] = match
            if (key === 'version') {
              entry.version = value
            } else if (key === 'resolved') {
              entry.resolved = value
            } else if (key === 'integrity') {
              entry.integrity = value
            } else if (key === 'dependencies' || key === 'optionalDependencies') {
              currentKey = key
              entry[currentKey] = {}
            } else if (currentKey && (key.includes('@') || /^[a-z]/.test(key))) {
              const depMap = entry[currentKey] as Record<string, string>
              depMap[key] = value
            }
          } else {
            const nested = current.match(/^\s{4}"?([^":]+)"?:\s*"?(.*?)"?$/)
            if (nested && currentKey) {
              const depMap = entry[currentKey] as Record<string, string>
              depMap[nested[1]] = nested[2]
            }
          }
          i++
        }

        if (entry.version) {
          result.set(specs, entry)
        }
      } else {
        i++
      }
    }

    return result
  }

  private satisfiesSimple(version: string, spec: string): boolean {
    if (spec === version) return true
    const cleanSpec = spec.replace(/^[\^~]/, '')
    return version.startsWith(cleanSpec.split('.').slice(0, 2).join('.'))
  }
}
