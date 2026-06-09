import type { DependencyGraph, PackageNode, UnifiedLockFile } from '../types'

export interface CSVOptions {
  includeHeaders?: boolean
  delimiter?: string
  columns?: Array<keyof PackageNode | 'risks.deprecated' | 'risks.vulnerabilities' | 'risks.license' | 'risks.size.gzip' | string>
}

const DEFAULT_COLUMNS = [
  'name',
  'version',
  'ecosystem',
  'scope',
  'depth',
  'isDirect',
  'risks.deprecated',
  'risks.vulnerabilities',
  'risks.vulnMaxSeverity',
  'risks.license',
  'risks.licenseRisk',
  'risks.size.gzip',
  'parentId'
]

export function graphToCSV(
  graph: DependencyGraph,
  options: CSVOptions = {}
): string {
  const {
    includeHeaders = true,
    delimiter = ',',
    columns = DEFAULT_COLUMNS
  } = options

  const nodes = [...graph.flatMap.values()].filter(n => n.id !== '__root__')

  const lines: string[] = []

  if (includeHeaders) {
    lines.push(columns.map(escapeCSV).join(delimiter))
  }

  for (const node of nodes) {
    const row = columns.map(col => getColumnValue(node, col))
    lines.push(row.map(escapeCSV).join(delimiter))
  }

  return lines.join('\n')
}

export function lockFileToCSV(
  lockFile: UnifiedLockFile,
  options: CSVOptions = {}
): string {
  const {
    includeHeaders = true,
    delimiter = ','
  } = options

  const columns = [
    'name',
    'version',
    'ecosystem',
    'scope',
    'resolved',
    'dependencyCount'
  ]

  const lines: string[] = []

  if (includeHeaders) {
    lines.push(columns.map(escapeCSV).join(delimiter))
  }

  for (const pkg of lockFile.packages.values()) {
    const row = [
      pkg.name,
      pkg.version,
      pkg.ecosystem,
      pkg.scope,
      pkg.resolved ?? '',
      String(pkg.dependencies.length + pkg.optionalDependencies.length)
    ]
    lines.push(row.map(escapeCSV).join(delimiter))
  }

  return lines.join('\n')
}

function getColumnValue(node: PackageNode, column: string): string {
  switch (column) {
    case 'name': return node.name
    case 'version': return node.version
    case 'ecosystem': return node.ecosystem
    case 'scope': return node.scope
    case 'depth': return String(node.depth)
    case 'isDirect': return node.isDirect ? 'true' : 'false'
    case 'parentId': return node.parentId ?? ''
    case 'risks.deprecated': return node.risks.isDeprecated ? 'true' : 'false'
    case 'risks.vulnerabilities': return String(node.risks.vulnCount)
    case 'risks.vulnMaxSeverity': return node.risks.vulnMaxSeverity ?? ''
    case 'risks.license': return node.risks.license?.type ?? ''
    case 'risks.licenseRisk': return node.risks.licenseRisk ?? ''
    case 'risks.size.gzip': return node.risks.size ? String(node.risks.size.gzipSize) : ''
    default: return ''
  }
}

function escapeCSV(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

export function downloadCSV(
  content: string,
  fileName: string = 'dependencies.csv'
): void {
  const BOM = '\uFEFF'
  const blob = new Blob([BOM + content], { type: 'text/csv;charset=utf-8;' })
  triggerDownload(blob, fileName)
}

function triggerDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
