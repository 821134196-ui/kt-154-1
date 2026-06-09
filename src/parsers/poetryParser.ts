import { BaseLockParser } from './base'
import type { Ecosystem, UnifiedLockFile } from '../types'

interface PoetryPackage {
  name: string
  version: string
  description?: string
  category?: string
  optional?: boolean
  'python-versions'?: string
  dependencies?: Record<string, unknown>
  extras?: Record<string, unknown>
}

interface PoetryLockData {
  package: PoetryPackage[]
  metadata?: Record<string, unknown>
}

export class PoetryLockParser extends BaseLockParser {
  readonly ecosystem: Ecosystem = 'poetry'

  readonly match = (fileName: string, content: string): boolean => {
    if (fileName.toLowerCase() === 'poetry.lock') return true
    return content.includes('[[package]]') && content.includes('name = ') && content.includes('version = ')
  }

  parse(content: string, fileName: string): UnifiedLockFile {
    const result = this.createEmptyLockFile('poetry')
    result.rootProject = { name: fileName.replace('.lock', '') }

    const packages = this.parseTomlPackages(content)

    for (const pkg of packages) {
      const deps = this.collectDependencies(pkg.dependencies ?? {})

      const dep = this.createDependency({
        name: pkg.name,
        version: pkg.version,
        ecosystem: 'poetry',
        scope: pkg.category === 'dev' ? 'development' : pkg.optional ? 'optional' : 'production',
        dependencies: deps
      })

      result.packages.set(dep.id, dep)
    }

    result.rootDependencies = [...result.packages.values()]
      .filter(p => p.scope === 'production')
      .map(p => p.id)
    result.rootDevDependencies = [...result.packages.values()]
      .filter(p => p.scope === 'development')
      .map(p => p.id)

    return result
  }

  private parseTomlPackages(content: string): PoetryPackage[] {
    const packages: PoetryPackage[] = []
    const blocks = content.split('[[package]]')

    for (let i = 1; i < blocks.length; i++) {
      const block = blocks[i]
      const nextIndex = blocks[i + 1] !== undefined
        ? content.indexOf('[[package]]', content.indexOf(blocks[i]))
        : content.length
      const currentBlock = i < blocks.length - 1
        ? content.substring(content.indexOf(blocks[i]), content.indexOf(blocks[i + 1])).replace('[[package]]', '')
        : block

      const pkg: PoetryPackage = {
        name: '',
        version: '',
        dependencies: {}
      }

      const lines = currentBlock.split('\n')
      let inDependencies = false
      let currentDepName = ''

      for (const line of lines) {
        const trimmed = line.trim()

        if (trimmed.startsWith('[package.dependencies]')) {
          inDependencies = true
          pkg.dependencies = {}
          continue
        }

        if (trimmed.startsWith('[package.') && trimmed !== '[package.dependencies]') {
          inDependencies = false
          continue
        }

        if (trimmed.startsWith('name = ')) {
          pkg.name = this.parseTomlString(trimmed.slice(7))
          continue
        }

        if (trimmed.startsWith('version = ')) {
          pkg.version = this.parseTomlString(trimmed.slice(10))
          continue
        }

        if (trimmed.startsWith('description = ')) {
          pkg.description = this.parseTomlString(trimmed.slice(14))
          continue
        }

        if (trimmed.startsWith('category = ')) {
          pkg.category = this.parseTomlString(trimmed.slice(11))
          continue
        }

        if (trimmed.startsWith('optional = ')) {
          pkg.optional = trimmed.slice(11) === 'true'
          continue
        }

        if (inDependencies && trimmed && !trimmed.startsWith('#')) {
          const depMatch = trimmed.match(/^([^\s=]+)\s*=\s*(.+)$/)
          if (depMatch) {
            const [, depName, depValue] = depMatch
            currentDepName = depName.trim()
            if (!pkg.dependencies) pkg.dependencies = {}
            pkg.dependencies[currentDepName] = depValue.trim()
          }
        }
      }

      if (pkg.name && pkg.version) {
        packages.push(pkg)
      }
    }

    return packages
  }

  private parseTomlString(raw: string): string {
    const trimmed = raw.trim()
    if ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
        (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
      return trimmed.slice(1, -1)
    }
    return trimmed
  }

  private collectDependencies(deps: Record<string, unknown>): string[] {
    const result: string[] = []

    for (const [name, value] of Object.entries(deps)) {
      let version = ''

      if (typeof value === 'string') {
        version = this.parseTomlString(value).replace(/^[\^~>=<]/, '').split(/\s|,|\|/)[0]
      } else if (typeof value === 'object' && value !== null) {
        const v = value as Record<string, unknown>
        if (v.version) {
          version = this.parseTomlString(String(v.version)).replace(/^[\^~>=<]/, '').split(/\s|,|\|/)[0]
        }
      }

      result.push(this.makeId(name, version))
    }

    return result
  }
}
