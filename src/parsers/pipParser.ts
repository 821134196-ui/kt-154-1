import { BaseLockParser } from './base'
import type { Ecosystem, UnifiedLockFile } from '../types'

interface PipEntry {
  name: string
  version: string
  extras?: string[]
  markers?: string
}

export class PipRequirementsParser extends BaseLockParser {
  readonly ecosystem: Ecosystem = 'pip'

  readonly match = (fileName: string, content: string): boolean => {
    const lowerName = fileName.toLowerCase()
    if (lowerName === 'requirements.txt' || lowerName.endsWith('-requirements.txt')) return true
    if (lowerName.includes('requirements') && lowerName.endsWith('.txt')) return true

    const lines = content.split('\n').filter(l => l.trim() && !l.trim().startsWith('#'))
    const pipPattern = /^[a-zA-Z0-9_.\-]+\s*[=<>!~]+\s*\d/
    return lines.filter(l => pipPattern.test(l.trim())).length > 3
  }

  parse(content: string, fileName: string): UnifiedLockFile {
    const result = this.createEmptyLockFile('pip')
    result.rootProject = { name: fileName.replace('.txt', '') }

    const entries = this.parseRequirements(content)

    for (const entry of entries) {
      const deps = this.inferDependencies(entry.name)

      const dep = this.createDependency({
        name: entry.name,
        version: entry.version,
        ecosystem: 'pip',
        scope: 'production',
        dependencies: deps
      })

      result.packages.set(dep.id, dep)
    }

    result.rootDependencies = [...result.packages.keys()]
    return result
  }

  private parseRequirements(content: string): PipEntry[] {
    const result: PipEntry[] = []
    const lines = content.split('\n')

    for (const rawLine of lines) {
      let line = rawLine.trim()
      if (!line || line.startsWith('#')) continue
      if (line.startsWith('-r ') || line.startsWith('-c ')) continue
      if (line.startsWith('-e ')) {
        line = line.slice(3).trim()
      }

      line = line.split(' #')[0].trim()
      if (!line) continue

      const extrasMatch = line.match(/^([a-zA-Z0-9_.\-]+)\[([^\]]+)\](.*)$/)
      let name: string
      let extras: string[] | undefined
      let rest: string

      if (extrasMatch) {
        name = extrasMatch[1]
        extras = extrasMatch[2].split(',').map(e => e.trim())
        rest = extrasMatch[3]
      } else {
        const firstSpec = line.search(/[=<>!~]/)
        if (firstSpec > 0) {
          name = line.slice(0, firstSpec).trim()
          rest = line.slice(firstSpec)
        } else {
          name = line
          rest = ''
        }
      }

      let version = ''
      const versionMatch = rest.match(/[=!~]=\s*([0-9][^;\s,]*)/)
      if (versionMatch) {
        version = versionMatch[1]
      } else {
        const simpleMatch = rest.match(/([0-9][a-zA-Z0-9.\-+]*)/)
        if (simpleMatch) version = simpleMatch[1]
      }

      if (name) {
        result.push({
          name: name.toLowerCase(),
          version: version || 'latest',
          extras,
          markers: rest.includes(';') ? rest.split(';')[1].trim() : undefined
        })
      }
    }

    return result
  }

  private inferDependencies(_name: string): string[] {
    return []
  }
}
