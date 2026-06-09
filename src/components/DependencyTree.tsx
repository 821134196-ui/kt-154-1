import React, { useState, useCallback, useMemo } from 'react'
import type { PackageNode, DependencyGraph } from '../types'
import { searchNodes } from '../graph'

interface DependencyTreeProps {
  graph: DependencyGraph
  searchQuery?: string
  onSelectNode?: (node: PackageNode) => void
  highlightIds?: Set<string>
  cycleIds?: Set<string>
}

interface TreeNodeProps {
  node: PackageNode
  level: number
  searchQuery?: string
  onSelectNode?: (node: PackageNode) => void
  highlightIds?: Set<string>
  cycleIds?: Set<string>
}

const getSeverityColor = (severity?: string): string => {
  switch (severity) {
    case 'critical': return '#dc2626'
    case 'high': return '#ea580c'
    case 'medium': return '#ca8a04'
    case 'low': return '#16a34a'
    default: return '#6b7280'
  }
}

const getRiskBadge = (node: PackageNode): React.ReactNode => {
  const badges: React.ReactNode[] = []

  if (node.risks.isDeprecated) {
    badges.push(<span key="dep" className="risk-badge risk-badge--deprecated" title="已废弃">⚠️</span>)
  }

  if (node.risks.hasVulnerabilities) {
    const color = getSeverityColor(node.risks.vulnMaxSeverity)
    badges.push(
      <span
        key="vuln"
        className="risk-badge risk-badge--vuln"
        style={{ backgroundColor: color }}
        title={`${node.risks.vulnCount} 个漏洞，最高严重级别: ${node.risks.vulnMaxSeverity}`}
      >
        {node.risks.vulnCount}
      </span>
    )
  }

  if (node.risks.licenseRisk === 'danger') {
    badges.push(<span key="lic-d" className="risk-badge risk-badge--license-danger" title="高风险许可证">🔴</span>)
  } else if (node.risks.licenseRisk === 'warning') {
    badges.push(<span key="lic-w" className="risk-badge risk-badge--license-warning" title="警告级许可证">🟡</span>)
  }

  return badges
}

const TreeNode: React.FC<TreeNodeProps> = ({
  node,
  level,
  searchQuery,
  onSelectNode,
  highlightIds,
  cycleIds
}) => {
  const [expanded, setExpanded] = useState(level < 2)

  const isHighlighted = highlightIds?.has(node.id)
  const isInCycle = cycleIds?.has(node.id)
  const matchesSearch = searchQuery
    ? node.name.toLowerCase().includes(searchQuery.toLowerCase())
    : true

  const hasChildren = node.children.length > 0

  const handleClick = useCallback(() => {
    onSelectNode?.(node)
  }, [node, onSelectNode])

  const toggleExpand = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    setExpanded(prev => !prev)
  }, [])

  const className = [
    'tree-node',
    isHighlighted ? 'tree-node--highlighted' : '',
    isInCycle ? 'tree-node--cycle' : '',
    matchesSearch ? '' : 'tree-node--dimmed',
    node.dedupedTo ? 'tree-node--deduped' : ''
  ].filter(Boolean).join(' ')

  return (
    <div className="tree-item">
      <div
        className={className}
        style={{ paddingLeft: `${level * 20 + 8}px` }}
        onClick={handleClick}
      >
        {hasChildren ? (
          <button className="tree-node__toggle" onClick={toggleExpand}>
            {expanded ? '▼' : '▶'}
          </button>
        ) : (
          <span className="tree-node__toggle tree-node__toggle--empty" />
        )}
        <span className="tree-node__name">{node.name}</span>
        <span className="tree-node__version">@{node.version}</span>
        <span className={`tree-node__scope tree-node__scope--${node.scope}`}>{node.scope}</span>
        {node.dedupedTo && <span className="tree-node__deduped"> (已复用)</span>}
        <div className="tree-node__badges">{getRiskBadge(node)}</div>
      </div>
      {expanded && hasChildren && (
        <div className="tree-children">
          {node.children.map((child, idx) => (
            <TreeNode
              key={`${child.id}-${idx}`}
              node={child}
              level={level + 1}
              searchQuery={searchQuery}
              onSelectNode={onSelectNode}
              highlightIds={highlightIds}
              cycleIds={cycleIds}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export const DependencyTree: React.FC<DependencyTreeProps> = ({
  graph,
  searchQuery,
  onSelectNode,
  highlightIds,
  cycleIds
}) => {
  const cycleNodeIds = useMemo(() => {
    if (!cycleIds) {
      const set = new Set<string>()
      for (const cycle of graph.cycles) {
        cycle.forEach(id => set.add(id))
      }
      return set
    }
    return cycleIds
  }, [cycleIds, graph.cycles])

  const searchResults = useMemo(() => {
    if (!searchQuery?.trim()) return null
    return searchNodes(graph, searchQuery)
  }, [graph, searchQuery])

  const searchHighlightIds = useMemo(() => {
    if (!searchResults) return highlightIds
    const set = new Set(highlightIds ?? [])
    searchResults.forEach(n => set.add(n.id))
    return set
  }, [searchResults, highlightIds])

  return (
    <div className="dependency-tree">
      {searchResults && (
        <div className="dependency-tree__search-info">
          找到 {searchResults.length} 个匹配的包
        </div>
      )}
      {graph.root.children.map((node, idx) => (
        <TreeNode
          key={`${node.id}-${idx}`}
          node={node}
          level={0}
          searchQuery={searchQuery}
          onSelectNode={onSelectNode}
          highlightIds={searchHighlightIds}
          cycleIds={cycleNodeIds}
        />
      ))}
    </div>
  )
}
