import { BaseLockParser } from './base'
import type { Ecosystem, UnifiedLockFile, UnifiedDependency } from '../types'

interface NpmLockV2 {
  lockfileVersion: number
  name?: string
  version?: string
  packages: Record<string, NpmPackageEntry>
  dependencies?: Record<string, NpmDepEntry>
}

interface NpmLockV1 {
  lockfileVersion: number
  name?: string
  version?: string
  dependencies: Record<string, NpmDepEntry>
}

interface NpmPackageEntry {
  version: string
  resolved?: string
  integrity?: string
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
  optionalDependencies?: Record<string, string>
  peerDependencies?: Record<string, string>
  dev?: boolean
  optional?: boolean
  peer?: boolean
  link?: boolean
}

interface NpmDepEntry {
  version: string
  resolved?: string
  integrity?: string
  dependencies?: Record<string, NpmDepEntry>
  requires?: Record<string, string>
  dev?: boolean
  optional?: boolean
}

export class NpmLockParser extends BaseLockParser {
  readonly ecosystem: Ecosystem = 'npm'

  readonly match = (fileName: string, content: string): boolean => {
    if (fileName.toLowerCase() === 'package-lock.json') return true
    try {
      const json = JSON.parse(content)
      return 'lockfileVersion' in json && 'packages' in json
    } catch {
      return false
    }
  }

  parse(content: string, fileName: string): UnifiedLockFile {
    const json = JSON.parse(content)
    const result = this.createEmptyLockFile('npm')
    result.lockFileVersion = json.lockfileVersion
    result.rootProject = {
      name: json.name ?? (fileName.replace('.json', '')),
      version: json.version
    }

    if (json.lockfileVersion >= 2) {
      this.parseV2(json as NpmLockV2, result)
    } else {
      this.parseV1(json as NpmLockV1, result)
    }

    return result
  }

  private parseV2(json: NpmLockV2, result: UnifiedLockFile): void {
    for (const [pkgPath, entry] of Object.entries(json.packages)) {
      if (pkgPath === '') {
        const rootDeps = entry.dependencies ?? {}
        const rootDevDeps = entry.devDependencies ?? {}
        result.rootDependencies = Object.entries(rootDeps).map(([name, ver]) =>
          this.resolveVersionFromPackages(name, ver, json.packages)
        )
        result.rootDevDependencies = Object.entries(rootDevDeps).map(([name, ver]) =>
          this.resolveVersionFromPackages(name, ver, json.packages)
        )
        continue
      }

      const name = pkgPath.startsWith('node_modules/')
        ? pkgPath.slice('node_modules/'.length)
        : pkgPath

      const deps = this.collectDeps(entry.dependencies, json.packages)

      const dep = this.createDependency({
        name,
        version: entry.version,
        ecosystem: 'npm',
        scope: entry.dev ? 'development' : entry.optional ? 'optional' : entry.peer ? 'peer' : 'production',
        resolved: entry.resolved,
        integrity: entry.integrity,
        dependencies: deps,
        optionalDependencies: this.collectDeps(entry.optionalDependencies, json.packages)
      })

      result.packages.set(dep.id, dep)
    }
  }

  private parseV1(json: NpmLockV1, result: UnifiedLockFile): void {
    const deps = json.dependencies ?? {}
    for (const [name, entry] of Object.entries(deps)) {
      this.walkV1Deps(name, entry, result, null, true)
    }
  }

  private walkV1Deps(
    name: string,
    entry: NpmDepEntry,
    result: UnifiedLockFile,
    parentId: string | null,
    isRoot: boolean
  ): string {
    const dep = this.createDependency({
      name,
      version: entry.version,
      ecosystem: 'npm',
      scope: entry.dev ? 'development' : entry.optional ? 'optional' : 'production',
      resolved: entry.resolved,
      integrity: entry.integrity
    })

    if (isRoot) {
      if (entry.dev) {
        result.rootDevDependencies.push(dep.id)
      } else {
        result.rootDependencies.push(dep.id)
      }
    }

    if (!result.packages.has(dep.id)) {
      const childIds: string[] = []
      const nestedDeps = entry.dependencies ?? {}
      for (const [childName, childEntry] of Object.entries(nestedDeps)) {
        const childId = this.walkV1Deps(childName, childEntry, result, dep.id, false)
        childIds.push(childId)
      }

      const requires = entry.requires ?? {}
      for (const [reqName] of Object.entries(requires)) {
        if (!childIds.some(id => id.startsWith(`${reqName}@`))) {
          childIds.push(`${reqName}@unknown`)
        }
      }

      dep.dependencies = childIds
      result.packages.set(dep.id, dep)
    }

    return dep.id
  }

  private collectDeps(
    deps: Record<string, string> | undefined,
    packages: Record<string, NpmPackageEntry>
  ): string[] {
    if (!deps) return []
    return Object.entries(deps).map(([name, ver]) =>
      this.resolveVersionFromPackages(name, ver, packages)
    )
  }

  private resolveVersionFromPackages(
    name: string,
    versionSpec: string,
    packages: Record<string, NpmPackageEntry>
  ): string {
    const directKey = `node_modules/${name}`
    if (packages[directKey]) {
      return this.makeId(name, packages[directKey].version)
    }
    for (const [key, entry] of Object.entries(packages)) {
      if (key.endsWith(`/node_modules/${name}`)) {
        return this.makeId(name, entry.version)
      }
    }
    return this.makeId(name, versionSpec.replace(/^[\^~=]/, ''))
  }
}
