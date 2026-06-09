import type { LockParser, UnifiedDependency, UnifiedLockFile, Ecosystem, DependencyScope } from '../types'

export abstract class BaseLockParser implements LockParser {
  abstract readonly ecosystem: Ecosystem
  abstract readonly match: (fileName: string, content: string) => boolean
  abstract parse(content: string, fileName: string): UnifiedLockFile

  protected makeId(name: string, version: string): string {
    return `${name}@${version}`
  }

  protected createDependency(opts: {
    name: string
    version: string
    ecosystem: Ecosystem
    scope?: DependencyScope
    resolved?: string
    integrity?: string
    dependencies?: string[]
    devDependencies?: string[]
    optionalDependencies?: string[]
    peerDependencies?: string[]
  }): UnifiedDependency {
    return {
      id: this.makeId(opts.name, opts.version),
      name: opts.name,
      version: opts.version,
      ecosystem: opts.ecosystem,
      scope: opts.scope ?? 'production',
      resolved: opts.resolved,
      integrity: opts.integrity,
      dependencies: opts.dependencies ?? [],
      devDependencies: opts.devDependencies ?? [],
      optionalDependencies: opts.optionalDependencies ?? [],
      peerDependencies: opts.peerDependencies ?? []
    }
  }

  protected createEmptyLockFile(ecosystem: Ecosystem): UnifiedLockFile {
    return {
      ecosystem,
      packages: new Map(),
      rootDependencies: [],
      rootDevDependencies: []
    }
  }
}

export interface ParserRegistry {
  register(parser: LockParser): void
  findParser(fileName: string, content: string): LockParser | null
  listParsers(): LockParser[]
}

export class DefaultParserRegistry implements ParserRegistry {
  private parsers: LockParser[] = []

  register(parser: LockParser): void {
    this.parsers.push(parser)
  }

  findParser(fileName: string, content: string): LockParser | null {
    for (const parser of this.parsers) {
      if (parser.match(fileName, content)) {
        return parser
      }
    }
    return null
  }

  listParsers(): LockParser[] {
    return [...this.parsers]
  }
}
