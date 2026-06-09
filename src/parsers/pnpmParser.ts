import { BaseLockParser } from './base'
import type { Ecosystem, UnifiedLockFile } from '../types'

interface PnpmLockData {
  lockfileVersion: string | number
  importers?: Record<string, PnpmImporter>
  packages?: Record<string, PnpmPackageEntry>
  dependencies?: Record<string, { version: string }>
  devDependencies?: Record<string, { version: string }>
}

interface PnpmImporter {
  dependencies?: Record<string, { version: string }>
  devDependencies?: Record<string, { version: string }>
  optionalDependencies?: Record<string, { version: string }>
}

interface PnpmPackageEntry {
  resolution?: { integrity?: string; tarball?: string }
  dependencies?: Record<string, string>
  optionalDependencies?: Record<string, string>
  peerDependencies?: Record<string, string>
  dev?: boolean
  optional?: boolean
  hasBin?: boolean
}

export class PnpmLockParser extends BaseLockParser {
  readonly ecosystem: Ecosystem = 'pnpm'

  readonly match = (fileName: string, content: string): boolean => {
    if (fileName.toLowerCase() === 'pnpm-lock.yaml') return true
    return content.includes('lockfileVersion') && content.includes('packages:') && /^\s*importers:/m.test(content)
  }

  parse(content: string, fileName: string): UnifiedLockFile {
    const result = this.createEmptyLockFile('pnpm')
    result.rootProject = { name: fileName.replace('.yaml', '').replace('.yml', '') }

    const data = this.parseYaml(content)
    result.lockFileVersion = data.lockfileVersion

    const importers = data.importers ?? { '.': {} }
    const rootImporter = importers['.'] ?? {}

    const rootDeps = { ...(rootImporter.dependencies ?? data.dependencies ?? {}) }
    const rootDevDeps = { ...(rootImporter.devDependencies ?? data.devDependencies ?? {}) }

    result.rootDependencies = Object.entries(rootDeps).map(([name, spec]) =>
      this.resolvePnpmId(name, typeof spec === 'string' ? spec : spec.version)
    )
    result.rootDevDependencies = Object.entries(rootDevDeps).map(([name, spec]) =>
      this.resolvePnpmId(name, typeof spec === 'string' ? spec : spec.version)
    )

    const packages = data.packages ?? {}
    for (const [pkgKey, entry] of Object.entries(packages)) {
      const { name, version } = this.parsePnpmKey(pkgKey)

      const deps = Object.entries(entry.dependencies ?? {}).map(([n, v]) =>
        this.resolvePnpmId(n, v)
      )

      const dep = this.createDependency({
        name,
        version,
        ecosystem: 'pnpm',
        scope: entry.dev ? 'development' : entry.optional ? 'optional' : 'production',
        resolved: entry.resolution?.tarball,
        integrity: entry.resolution?.integrity,
        dependencies: deps,
        optionalDependencies: Object.entries(entry.optionalDependencies ?? {}).map(([n, v]) =>
          this.resolvePnpmId(n, v)
        ),
        peerDependencies: Object.keys(entry.peerDependencies ?? {})
      })

      result.packages.set(dep.id, dep)
    }

    return result
  }

  private parseYaml(content: string): PnpmLockData {
    const result: PnpmLockData = { lockfileVersion: '', packages: {}, importers: {} }
    const lines = content.split('\n')
    let i = 0

    while (i < lines.length) {
      const line = lines[i]

      if (/^lockfileVersion:\s*['"]?([^'"]+)/.test(line)) {
        result.lockfileVersion = line.match(/^lockfileVersion:\s*['"]?([^'"]+)/)![1]
        i++
        continue
      }

      if (/^importers:\s*$/.test(line)) {
        i++
        result.importers = this.parseImporters(lines, i).importers
        i = this.parseImporters(lines, i).index
        continue
      }

      if (/^packages:\s*$/.test(line)) {
        i++
        const parsed = this.parsePackages(lines, i)
        result.packages = parsed.packages
        i = parsed.index
        continue
      }

      if (/^dependencies:\s*$/.test(line) || /^devDependencies:\s*$/.test(line)) {
        const isDev = line.startsWith('dev')
        i++
        const parsed = this.parseSimpleDeps(lines, i)
        if (isDev) {
          result.devDependencies = parsed.deps
        } else {
          result.dependencies = parsed.deps
        }
        i = parsed.index
        continue
      }

      i++
    }

    return result
  }

  private parseImporters(lines: string[], startIndex: number): { importers: Record<string, PnpmImporter>; index: number } {
    const importers: Record<string, PnpmImporter> = {}
    let i = startIndex
    let currentImporter: string | null = null
    let currentSection: string | null = null

    while (i < lines.length) {
      const line = lines[i]

      if (/^\s{2}[^\s]/.test(line)) {
        const name = line.trim().replace(/:\s*$/, '').replace(/^['"]|['"]$/g, '')
        if (name === 'dependencies' || name === 'devDependencies' || name === 'optionalDependencies') {
          currentSection = name
          if (currentImporter) {
            importers[currentImporter][currentSection as keyof PnpmImporter] = {}
          }
        } else {
          currentImporter = name
          importers[currentImporter] = {}
          currentSection = null
        }
        i++
        continue
      }

      if (/^\s{4}[^\s]/.test(line) && currentImporter && currentSection) {
        const match = line.trim().match(/^(.+?):\s*(.+)$/)
        if (match) {
          const [, name, version] = match
          const section = currentSection as keyof PnpmImporter
          if (!importers[currentImporter][section]) {
            importers[currentImporter][section] = {} as Record<string, { version: string }>
          }
          ;(importers[currentImporter][section] as Record<string, { version: string }>)[name.replace(/^['"]|['"]$/g, '')] = {
            version: version.replace(/^['"]|['"]$/g, '')
          }
        }
        i++
        continue
      }

      if (/^\S/.test(line) && line.trim() !== '') {
        break
      }

      i++
    }

    return { importers, index: i }
  }

  private parsePackages(lines: string[], startIndex: number): { packages: Record<string, PnpmPackageEntry>; index: number } {
    const packages: Record<string, PnpmPackageEntry> = {}
    let i = startIndex
    let currentKey: string | null = null
    let currentSection: string | null = null

    while (i < lines.length) {
      const line = lines[i]

      if (/^\s{2}\S/.test(line)) {
        const key = line.trim().replace(/:\s*$/, '').replace(/^['"]|['"]$/g, '')
        currentKey = key
        packages[currentKey] = {}
        currentSection = null
        i++
        continue
      }

      if (/^\s{4}\S/.test(line) && currentKey) {
        const match = line.trim().match(/^(.+?):\s*(.*)$/)
        if (match) {
          const [, key, value] = match
          const cleanKey = key.replace(/^['"]|['"]$/g, '')
          const cleanValue = value.replace(/^['"]|['"]$/g, '')

          if (cleanKey === 'resolution') {
            packages[currentKey].resolution = {}
            currentSection = 'resolution'
          } else if (cleanKey === 'dependencies') {
            packages[currentKey].dependencies = {}
            currentSection = 'dependencies'
          } else if (cleanKey === 'optionalDependencies') {
            packages[currentKey].optionalDependencies = {}
            currentSection = 'optionalDependencies'
          } else if (cleanKey === 'peerDependencies') {
            packages[currentKey].peerDependencies = {}
            currentSection = 'peerDependencies'
          } else if (cleanKey === 'dev') {
            packages[currentKey].dev = cleanValue === 'true'
          } else if (cleanKey === 'optional') {
            packages[currentKey].optional = cleanValue === 'true'
          } else if (currentSection === 'resolution') {
            packages[currentKey].resolution![cleanKey] = cleanValue
          }
        }
        i++
        continue
      }

      if (/^\s{6}\S/.test(line) && currentKey && currentSection && currentSection !== 'resolution') {
        const match = line.trim().match(/^(.+?):\s*(.*)$/)
        if (match) {
          const [, name, version] = match
          const section = currentSection as keyof PnpmPackageEntry
          const deps = packages[currentKey][section] as Record<string, string>
          if (deps) {
            deps[name.replace(/^['"]|['"]$/g, '')] = version.replace(/^['"]|['"]$/g, '')
          }
        }
        i++
        continue
      }

      if (/^\S/.test(line) && line.trim() !== '') {
        break
      }

      i++
    }

    return { packages, index: i }
  }

  private parseSimpleDeps(lines: string[], startIndex: number): { deps: Record<string, { version: string }>; index: number } {
    const deps: Record<string, { version: string }> = {}
    let i = startIndex

    while (i < lines.length) {
      const line = lines[i]
      if (/^\s{2}\S/.test(line)) {
        const match = line.trim().match(/^(.+?):\s*(.*)$/)
        if (match) {
          deps[match[1].replace(/^['"]|['"]$/g, '')] = { version: match[2].replace(/^['"]|['"]$/g, '') }
        }
        i++
      } else if (/^\S/.test(line) && line.trim() !== '') {
        break
      } else {
        i++
      }
    }

    return { deps, index: i }
  }

  private resolvePnpmId(name: string, pnpmVersion: string): string {
    const versionPart = pnpmVersion.includes('(')
      ? pnpmVersion.split('(')[0]
      : pnpmVersion
    const version = versionPart.replace(/^[^\d]*/, '')
    return this.makeId(name, version || pnpmVersion)
  }

  private parsePnpmKey(key: string): { name: string; version: string } {
    const clean = key.replace(/^\/+/, '')
    const atIndex = clean.lastIndexOf('@')
    if (atIndex > 0) {
      const name = clean.slice(0, atIndex)
      const version = clean.slice(atIndex + 1).split('(')[0]
      return { name, version }
    }
    return { name: clean, version: '' }
  }
}
