export * from './csv'
export * from './markdown'
export * from './png'

import type { DependencyGraph, LockDiffResult } from '../types'
import { graphToCSV, lockFileToCSV, downloadCSV } from './csv'
import { graphToMarkdown, diffToMarkdown, downloadMarkdown } from './markdown'
import { exportElementAsPNG } from './png'

export type ExportFormat = 'csv' | 'markdown' | 'png'

export interface ExportConfig {
  format: ExportFormat
  fileName?: string
}

export async function exportGraph(
  graph: DependencyGraph,
  config: ExportConfig,
  element?: HTMLElement
): Promise<void> {
  const { format, fileName } = config

  switch (format) {
    case 'csv': {
      const csv = graphToCSV(graph)
      downloadCSV(csv, fileName ?? 'dependencies.csv')
      break
    }
    case 'markdown': {
      const md = graphToMarkdown(graph)
      downloadMarkdown(md, fileName ?? 'dependency-report.md')
      break
    }
    case 'png': {
      if (!element) {
        throw new Error('PNG 导出需要提供 DOM 元素')
      }
      await exportElementAsPNG(element, { fileName: fileName ?? 'dependency-graph.png' })
      break
    }
    default:
      throw new Error(`不支持的导出格式: ${format}`)
  }
}

export async function exportDiff(
  diff: LockDiffResult,
  format: 'csv' | 'markdown',
  fileName?: string
): Promise<void> {
  switch (format) {
    case 'markdown': {
      const md = diffToMarkdown(diff)
      downloadMarkdown(md, fileName ?? 'dependency-diff.md')
      break
    }
    case 'csv': {
      const lines = [
        'type,name,oldVersion,newVersion,impact',
        ...diff.changes.map(c =>
          [c.type, c.name, c.oldVersion ?? '', c.newVersion ?? '', c.impact]
            .map(v => `"${String(v).replace(/"/g, '""')}"`)
            .join(',')
        )
      ]
      downloadCSV(lines.join('\n'), fileName ?? 'dependency-diff.csv')
      break
    }
    default:
      throw new Error(`不支持的导出格式: ${format}`)
  }
}
