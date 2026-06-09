import { DefaultParserRegistry, type ParserRegistry } from './base'
import { NpmLockParser } from './npmParser'
import { YarnLockParser } from './yarnParser'
import { PnpmLockParser } from './pnpmParser'
import { PoetryLockParser } from './poetryParser'
import { PipRequirementsParser } from './pipParser'
import type { LockParser, UnifiedLockFile } from '../types'

export * from './base'
export * from './npmParser'
export * from './yarnParser'
export * from './pnpmParser'
export * from './poetryParser'
export * from './pipParser'

export function createDefaultParserRegistry(): ParserRegistry {
  const registry = new DefaultParserRegistry()
  registry.register(new NpmLockParser())
  registry.register(new YarnLockParser())
  registry.register(new PnpmLockParser())
  registry.register(new PoetryLockParser())
  registry.register(new PipRequirementsParser())
  return registry
}

export function parseLockFile(
  fileName: string,
  content: string,
  registry: ParserRegistry = createDefaultParserRegistry()
): UnifiedLockFile {
  const parser = registry.findParser(fileName, content)
  if (!parser) {
    throw new Error(
      `无法识别的 lock 文件格式: ${fileName}。支持的格式: package-lock.json, yarn.lock, pnpm-lock.yaml, poetry.lock, requirements.txt`
    )
  }
  return parser.parse(content, fileName)
}

export function listSupportedFormats(
  registry: ParserRegistry = createDefaultParserRegistry()
): Array<{ ecosystem: string; parser: LockParser }> {
  return registry.listParsers().map(p => ({ ecosystem: p.ecosystem, parser: p }))
}
