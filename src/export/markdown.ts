import type { DependencyGraph, PackageNode, LockDiffResult } from '../types'
import { getTotalSize } from '../graph'
import { formatSize } from '../risk'
import { formatChangeSummary } from '../diff'

export interface MarkdownOptions {
  includeRiskReport?: boolean
  includeSizeAnalysis?: boolean
  includeDuplicates?: boolean
  includeCycles?: boolean
  projectName?: string
}

export function graphToMarkdown(
  graph: DependencyGraph,
  options: MarkdownOptions = {}
): string {
  const {
    includeRiskReport = true,
    includeSizeAnalysis = true,
    includeDuplicates = true,
    includeCycles = true,
    projectName = '项目'
  } = options

  const parts: string[] = []

  parts.push(`# ${projectName} 依赖分析报告\n`)
  parts.push(`> 生成时间: ${new Date().toLocaleString()}\n`)

  const totalCount = graph.flatMap.size - 1
  const directCount = graph.root.children.length
  parts.push(`## 📊 概览\n`)
  parts.push(`| 指标 | 数值 |`)
  parts.push(`|------|------|`)
  parts.push(`| 总依赖数 | ${totalCount} |`)
  parts.push(`| 直接依赖数 | ${directCount} |`)
  parts.push(`| 传递依赖数 | ${totalCount - directCount} |`)
  parts.push(`| 循环依赖数 | ${graph.cycles.length} |`)
  parts.push(`| 重复依赖数 | ${graph.duplicates.length} |`)
  parts.push('')

  if (includeSizeAnalysis) {
    const sizes = getTotalSize(graph)
    parts.push(`## 📦 体积分析\n`)
    parts.push(`| 指标 | 数值 |`)
    parts.push(`|------|------|`)
    parts.push(`| 统计包数 | ${sizes.count} |`)
    parts.push(`| Gzip 总体积 | ${formatSize(sizes.gzip)} |`)
    parts.push(`| 解压总体积 | ${formatSize(sizes.unpacked)} |`)
    parts.push('')

    const topSize = getTopSizePackages(graph, 10)
    if (topSize.length > 0) {
      parts.push(`### 体积 Top 10\n`)
      parts.push(`| 排名 | 包名 | 版本 | Gzip 大小 |`)
      parts.push(`|------|------|------|----------|`)
      topSize.forEach((p, i) => {
        parts.push(`| ${i + 1} | ${p.name} | ${p.version} | ${formatSize(p.risks.size!.gzipSize)} |`)
      })
      parts.push('')
    }
  }

  if (includeRiskReport) {
    const risky = getRiskPackages(graph)
    parts.push(`## ⚠️ 风险报告\n`)
    parts.push(`| 风险类型 | 数量 |`)
    parts.push(`|----------|------|`)
    parts.push(`| 有漏洞包 | ${risky.vulnerable.length} |`)
    parts.push(`| 废弃包 | ${risky.deprecated.length} |`)
    parts.push(`| 高风险许可证 | ${risky.licenseDanger.length} |`)
    parts.push(`| 警告许可证 | ${risky.licenseWarning.length} |`)
    parts.push('')

    if (risky.vulnerable.length > 0) {
      parts.push(`### 已知漏洞\n`)
      parts.push(`| 包名 | 版本 | 最大严重程度 | 漏洞数 |`)
      parts.push(`|------|------|--------------|--------|`)
      risky.vulnerable.forEach(p => {
        parts.push(`| ${p.name} | ${p.version} | ${p.risks.vulnMaxSeverity ?? 'N/A'} | ${p.risks.vulnCount} |`)
      })
      parts.push('')
    }

    if (risky.deprecated.length > 0) {
      parts.push(`### 已废弃包\n`)
      parts.push(`| 包名 | 版本 |`)
      parts.push(`|------|------|`)
      risky.deprecated.forEach(p => {
        parts.push(`| ${p.name} | ${p.version} |`)
      })
      parts.push('')
    }
  }

  if (includeDuplicates && graph.duplicates.length > 0) {
    parts.push(`## 🔁 重复依赖\n`)
    parts.push(`| 包名 | 版本数 | 版本列表 |`)
    parts.push(`|------|--------|----------|`)
    graph.duplicates.slice(0, 20).forEach(d => {
      parts.push(`| ${d.name} | ${d.count} | ${d.versions.join(', ')} |`)
    })
    if (graph.duplicates.length > 20) {
      parts.push(`| ... 其余 ${graph.duplicates.length - 20} 个重复依赖 |`)
    }
    parts.push('')
  }

  if (includeCycles && graph.cycles.length > 0) {
    parts.push(`## 🔄 循环依赖\n`)
    graph.cycles.slice(0, 10).forEach((cycle, i) => {
      parts.push(`### 循环 ${i + 1}\n`)
      parts.push('```')
      parts.push(cycle.join(' → '))
      parts.push('```\n')
    })
    if (graph.cycles.length > 10) {
      parts.push(`> 还有 ${graph.cycles.length - 10} 个循环依赖未显示\n`)
    }
  }

  return parts.join('\n')
}

export function diffToMarkdown(
  diff: LockDiffResult,
  options: MarkdownOptions = {}
): string {
  const parts: string[] = []
  const projectName = options.projectName ?? '项目'

  parts.push(`# ${projectName} 依赖变更报告\n`)
  parts.push(`> 生成时间: ${new Date().toLocaleString()}\n`)
  parts.push(`## 📝 变更概览\n`)
  parts.push(formatChangeSummary(diff))
  parts.push('')

  parts.push(`| 类型 | 数量 |`)
  parts.push(`|------|------|`)
  parts.push(`| 新增 | ${diff.addedCount} |`)
  parts.push(`| 移除 | ${diff.removedCount} |`)
  parts.push(`| 修改 | ${diff.modifiedCount} |`)
  parts.push('')

  if (diff.upgradeImpact.length > 0) {
    parts.push(`## 🎯 升级影响面\n`)
    parts.push(`以下 ${diff.upgradeImpact.length} 个包可能受到版本升级影响:\n`)
    diff.upgradeImpact.slice(0, 30).forEach(name => {
      parts.push(`- ${name}`)
    })
    if (diff.upgradeImpact.length > 30) {
      parts.push(`- ... 其余 ${diff.upgradeImpact.length - 30} 个包`)
    }
    parts.push('')
  }

  const added = diff.changes.filter(c => c.type === 'added')
  const removed = diff.changes.filter(c => c.type === 'removed')
  const modified = diff.changes.filter(c => c.type === 'modified')

  if (added.length > 0) {
    parts.push(`## ➕ 新增依赖\n`)
    parts.push(`| 包名 | 版本 | 影响类型 |`)
    parts.push(`|------|------|----------|`)
    added.forEach(c => {
      parts.push(`| ${c.name} | ${c.newVersion ?? ''} | ${c.impact} |`)
    })
    parts.push('')
  }

  if (removed.length > 0) {
    parts.push(`## ➖ 移除依赖\n`)
    parts.push(`| 包名 | 版本 | 影响类型 |`)
    parts.push(`|------|------|----------|`)
    removed.forEach(c => {
      parts.push(`| ${c.name} | ${c.oldVersion ?? ''} | ${c.impact} |`)
    })
    parts.push('')
  }

  if (modified.length > 0) {
    parts.push(`## 🔄 修改依赖\n`)
    parts.push(`| 包名 | 旧版本 | 新版本 | 影响类型 |`)
    parts.push(`|------|--------|--------|----------|`)
    modified.forEach(c => {
      parts.push(`| ${c.name} | ${c.oldVersion ?? ''} | ${c.newVersion ?? ''} | ${c.impact} |`)
    })
    parts.push('')
  }

  return parts.join('\n')
}

function getTopSizePackages(graph: DependencyGraph, n: number): PackageNode[] {
  return [...graph.flatMap.values()]
    .filter(p => p.id !== '__root__' && p.risks.size)
    .sort((a, b) => (b.risks.size?.gzipSize ?? 0) - (a.risks.size?.gzipSize ?? 0))
    .slice(0, n)
}

function getRiskPackages(graph: DependencyGraph): {
  vulnerable: PackageNode[]
  deprecated: PackageNode[]
  licenseDanger: PackageNode[]
  licenseWarning: PackageNode[]
} {
  const vulnerable: PackageNode[] = []
  const deprecated: PackageNode[] = []
  const licenseDanger: PackageNode[] = []
  const licenseWarning: PackageNode[] = []

  for (const node of graph.flatMap.values()) {
    if (node.id === '__root__') continue
    if (node.risks.hasVulnerabilities) vulnerable.push(node)
    if (node.risks.isDeprecated) deprecated.push(node)
    if (node.risks.licenseRisk === 'danger') licenseDanger.push(node)
    else if (node.risks.licenseRisk === 'warning') licenseWarning.push(node)
  }

  return { vulnerable, deprecated, licenseDanger, licenseWarning }
}

export function downloadMarkdown(
  content: string,
  fileName: string = 'report.md'
): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
