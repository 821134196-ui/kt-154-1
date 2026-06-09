export type Ecosystem = 'npm' | 'yarn' | 'pnpm' | 'poetry' | 'pip'

export type DependencyScope = 'production' | 'development' | 'optional' | 'peer'

export interface PackageIdentifier {
  name: string
  version: string
}

export interface UnifiedDependency {
  id: string
  name: string
  version: string
  ecosystem: Ecosystem
  scope: DependencyScope
  resolved?: string
  integrity?: string
  dependencies: string[]
  devDependencies: string[]
  optionalDependencies: string[]
  peerDependencies: string[]
}

export interface UnifiedLockFile {
  ecosystem: Ecosystem
  lockFileVersion?: string | number
  rootProject?: {
    name: string
    version?: string
  }
  packages: Map<string, UnifiedDependency>
  rootDependencies: string[]
  rootDevDependencies: string[]
  metadata?: Record<string, unknown>
}

export type ParserMatchFn = (fileName: string, content: string) => boolean

export interface LockParser {
  readonly ecosystem: Ecosystem
  readonly match: ParserMatchFn
  parse(content: string, fileName: string): UnifiedLockFile
}

export interface VulnerabilityInfo {
  id: string
  title: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  description: string
  affectedVersions: string
  fixedVersions?: string
  url?: string
}

export interface LicenseInfo {
  type: string
  url?: string
  isOSIApproved?: boolean
  isCopyleft?: boolean
  isProprietary?: boolean
}

export interface PackageSizeInfo {
  name: string
  version: string
  gzipSize: number
  unpackedSize: number
  dependencyCount?: number
}

export interface RiskFlags {
  isDeprecated: boolean
  hasVulnerabilities: boolean
  vulnCount: number
  vulnMaxSeverity?: 'low' | 'medium' | 'high' | 'critical'
  license?: LicenseInfo
  licenseRisk?: 'safe' | 'warning' | 'danger'
  size?: PackageSizeInfo
}

export interface PackageNode {
  id: string
  name: string
  version: string
  ecosystem: Ecosystem
  scope: DependencyScope
  depth: number
  parentId?: string
  children: PackageNode[]
  dedupedTo?: string
  isDirect: boolean
  risks: RiskFlags
  vulnerabilities: VulnerabilityInfo[]
}

export interface DependencyGraph {
  root: PackageNode
  flatMap: Map<string, PackageNode>
  cycles: string[][]
  duplicates: Array<{
    name: string
    versions: string[]
    count: number
  }>
}

export interface DiffChange {
  type: 'added' | 'removed' | 'modified'
  name: string
  oldVersion?: string
  newVersion?: string
  impact: 'direct' | 'transitive'
  scopeChange?: boolean
}

export interface LockDiffResult {
  packageA: UnifiedLockFile
  packageB: UnifiedLockFile
  changes: DiffChange[]
  addedCount: number
  removedCount: number
  modifiedCount: number
  upgradeImpact: string[]
}
