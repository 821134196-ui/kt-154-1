import React, { useMemo } from 'react'
import type { DependencyGraph } from '../types'
import { getTotalSize, getRiskyNodes } from '../graph'
import { formatSize, calculateSizeDistribution } from '../risk'

interface StatsPanelProps {
  graph: DependencyGraph
}

export const StatsPanel: React.FC<StatsPanelProps> = ({ graph }) => {
  const stats = useMemo(() => {
    const total = graph.flatMap.size - 1
    const direct = graph.root.children.length
    const sizes = getTotalSize(graph)
    const risky = getRiskyNodes(graph)
    const vulnCount = [...graph.flatMap.values()].filter(n => n.risks.hasVulnerabilities).length
    const deprecatedCount = [...graph.flatMap.values()].filter(n => n.risks.isDeprecated).length

    const sizePackages = [...graph.flatMap.values()]
      .filter(n => n.id !== '__root__' && n.risks.size)
      .map(n => ({ name: n.name, gzipSize: n.risks.size!.gzipSize }))
    const distribution = calculateSizeDistribution(sizePackages).slice(0, 10)

    const scopeCount = {
      production: 0,
      development: 0,
      optional: 0,
      peer: 0
    }
    for (const node of graph.flatMap.values()) {
      if (node.id === '__root__') continue
      scopeCount[node.scope]++
    }

    return {
      total,
      direct,
      transitive: total - direct,
      sizes,
      riskyCount: risky.length,
      vulnCount,
      deprecatedCount,
      distribution,
      scopeCount,
      cyclesCount: graph.cycles.length,
      duplicatesCount: graph.duplicates.length
    }
  }, [graph])

  return (
    <div className="stats-panel">
      <h3 className="stats-panel__title">📊 统计概览</h3>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card__value">{stats.total}</div>
          <div className="stat-card__label">总依赖数</div>
        </div>
        <div className="stat-card stat-card--primary">
          <div className="stat-card__value">{stats.direct}</div>
          <div className="stat-card__label">直接依赖</div>
        </div>
        <div className="stat-card stat-card--secondary">
          <div className="stat-card__value">{stats.transitive}</div>
          <div className="stat-card__label">传递依赖</div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card stat-card--danger">
          <div className="stat-card__value">{stats.riskyCount}</div>
          <div className="stat-card__label">风险包</div>
        </div>
        <div className="stat-card stat-card--warning">
          <div className="stat-card__value">{stats.vulnCount}</div>
          <div className="stat-card__label">有漏洞</div>
        </div>
        <div className="stat-card stat-card--warning">
          <div className="stat-card__value">{stats.deprecatedCount}</div>
          <div className="stat-card__label">已废弃</div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card__value">{stats.cyclesCount}</div>
          <div className="stat-card__label">循环依赖</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__value">{stats.duplicatesCount}</div>
          <div className="stat-card__label">重复依赖</div>
        </div>
        <div className="stat-card stat-card--size">
          <div className="stat-card__value">{formatSize(stats.sizes.gzip)}</div>
          <div className="stat-card__label">总 Gzip 体积</div>
        </div>
      </div>

      <div className="stats-section">
        <h4 className="stats-section__title">按 scope 分布</h4>
        <div className="scope-bar">
          {(['production', 'development', 'optional', 'peer'] as const).map(scope => {
            const count = stats.scopeCount[scope]
            const percent = stats.total > 0 ? (count / stats.total) * 100 : 0
            return (
              <div
                key={scope}
                className={`scope-bar__item scope-bar__item--${scope}`}
                style={{ width: `${percent}%` }}
                title={`${scope}: ${count} (${percent.toFixed(1)}%)`}
              />
            )
          })}
        </div>
        <div className="scope-legend">
          {(['production', 'development', 'optional', 'peer'] as const).map(scope => (
            <span key={scope} className={`scope-legend__item scope-legend__item--${scope}`}>
              {scope} ({stats.scopeCount[scope]})
            </span>
          ))}
        </div>
      </div>

      {stats.distribution.length > 0 && (
        <div className="stats-section">
          <h4 className="stats-section__title">体积 Top 10</h4>
          <div className="size-distribution">
            {stats.distribution.map((pkg, idx) => (
              <div key={pkg.name} className="size-dist-item">
                <div className="size-dist-item__rank">{idx + 1}</div>
                <div className="size-dist-item__info">
                  <div className="size-dist-item__name">{pkg.name}</div>
                  <div className="size-dist-item__bar">
                    <div
                      className="size-dist-item__fill"
                      style={{ width: `${pkg.percentage}%` }}
                    />
                  </div>
                </div>
                <div className="size-dist-item__size">
                  {formatSize(pkg.gzipSize)}
                  <span className="size-dist-item__pct">{pkg.percentage.toFixed(1)}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {graph.duplicates.length > 0 && (
        <div className="stats-section">
          <h4 className="stats-section__title">重复依赖 ({graph.duplicates.length})</h4>
          <div className="duplicates-list">
            {graph.duplicates.slice(0, 8).map(d => (
              <div key={d.name} className="duplicate-item">
                <span className="duplicate-item__name">{d.name}</span>
                <span className="duplicate-item__count">{d.count} 个版本</span>
                <div className="duplicate-item__versions">
                  {d.versions.map(v => (
                    <span key={v} className="duplicate-item__version">{v}</span>
                  ))}
                </div>
              </div>
            ))}
            {graph.duplicates.length > 8 && (
              <div className="duplicate-item duplicate-item--more">
                还有 {graph.duplicates.length - 8} 个重复依赖...
              </div>
            )}
          </div>
        </div>
      )}

      {graph.cycles.length > 0 && (
        <div className="stats-section stats-section--danger">
          <h4 className="stats-section__title">⚠️ 循环依赖 ({graph.cycles.length})</h4>
          <div className="cycles-list">
            {graph.cycles.slice(0, 5).map((cycle, idx) => (
              <div key={idx} className="cycle-item">
                <span className="cycle-item__label">循环 {idx + 1}:</span>
                <span className="cycle-item__path">{cycle.join(' → ')}</span>
              </div>
            ))}
            {graph.cycles.length > 5 && (
              <div className="cycle-item cycle-item--more">
                还有 {graph.cycles.length - 5} 个循环依赖...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
