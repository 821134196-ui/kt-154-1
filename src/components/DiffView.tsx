import React, { useMemo, useState } from 'react'
import type { LockDiffResult, DiffChange } from '../types'
import { filterChanges, groupChangesByType, getVersionChangeType, formatChangeSummary } from '../diff'

interface DiffViewProps {
  diff: LockDiffResult
}

export const DiffView: React.FC<DiffViewProps> = ({ diff }) => {
  const [search, setSearch] = useState('')
  const [showTypes, setShowTypes] = useState<Set<'added' | 'removed' | 'modified'>>(
    new Set(['added', 'removed', 'modified'])
  )

  const filteredChanges = useMemo(() => {
    return filterChanges(diff.changes, {
      types: [...showTypes],
      search: search || undefined
    })
  }, [diff.changes, showTypes, search])

  const grouped = useMemo(() => groupChangesByType(filteredChanges), [filteredChanges])

  const toggleType = (type: 'added' | 'removed' | 'modified') => {
    setShowTypes(prev => {
      const next = new Set(prev)
      if (next.has(type)) next.delete(type)
      else next.add(type)
      return next
    })
  }

  return (
    <div className="diff-view">
      <div className="diff-view__header">
        <h3>🔀 依赖对比</h3>
        <div className="diff-view__summary">{formatChangeSummary(diff)}</div>
      </div>

      <div className="diff-view__controls">
        <input
          type="text"
          className="diff-view__search"
          placeholder="搜索包名..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="diff-view__filters">
          <button
            className={`filter-btn ${showTypes.has('added') ? 'filter-btn--active' : ''} filter-btn--added`}
            onClick={() => toggleType('added')}
          >
            +{diff.addedCount} 新增
          </button>
          <button
            className={`filter-btn ${showTypes.has('removed') ? 'filter-btn--active' : ''} filter-btn--removed`}
            onClick={() => toggleType('removed')}
          >
            -{diff.removedCount} 移除
          </button>
          <button
            className={`filter-btn ${showTypes.has('modified') ? 'filter-btn--active' : ''} filter-btn--modified`}
            onClick={() => toggleType('modified')}
          >
            ~{diff.modifiedCount} 修改
          </button>
        </div>
      </div>

      {diff.upgradeImpact.length > 0 && (
        <div className="diff-view__impact">
          <h4>🎯 升级影响面 ({diff.upgradeImpact.length})</h4>
          <div className="impact-list">
            {diff.upgradeImpact.slice(0, 20).map(name => (
              <span key={name} className="impact-tag">{name}</span>
            ))}
            {diff.upgradeImpact.length > 20 && (
              <span className="impact-tag impact-tag--more">
                +{diff.upgradeImpact.length - 20} 更多
              </span>
            )}
          </div>
        </div>
      )}

      <div className="diff-view__changes">
        {grouped.added.length > 0 && (
          <DiffChangeSection
            title="➕ 新增依赖"
            changes={grouped.added}
            className="diff-section--added"
          />
        )}
        {grouped.removed.length > 0 && (
          <DiffChangeSection
            title="➖ 移除依赖"
            changes={grouped.removed}
            className="diff-section--removed"
          />
        )}
        {grouped.modified.length > 0 && (
          <DiffChangeSection
            title="🔄 修改依赖"
            changes={grouped.modified}
            className="diff-section--modified"
          />
        )}
        {filteredChanges.length === 0 && (
          <div className="diff-view__empty">没有匹配的变更</div>
        )}
      </div>
    </div>
  )
}

interface DiffChangeSectionProps {
  title: string
  changes: DiffChange[]
  className?: string
}

const DiffChangeSection: React.FC<DiffChangeSectionProps> = ({ title, changes, className }) => {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className={`diff-section ${className ?? ''}`}>
      <div className="diff-section__header" onClick={() => setCollapsed(!collapsed)}>
        <span className="diff-section__toggle">{collapsed ? '▶' : '▼'}</span>
        <h4 className="diff-section__title">{title} ({changes.length})</h4>
      </div>
      {!collapsed && (
        <div className="diff-section__list">
          {changes.map(change => (
            <DiffChangeRow key={`${change.type}-${change.name}`} change={change} />
          ))}
        </div>
      )}
    </div>
  )
}

const DiffChangeRow: React.FC<{ change: DiffChange }> = ({ change }) => {
  const changeType = change.oldVersion && change.newVersion
    ? getVersionChangeType(change.oldVersion, change.newVersion)
    : null

  return (
    <div className="diff-row">
      <span className={`diff-row__sign diff-row__sign--${change.type}`}>
        {change.type === 'added' ? '+' : change.type === 'removed' ? '−' : '~'}
      </span>
      <span className="diff-row__name">{change.name}</span>
      <span className="diff-row__versions">
        {change.oldVersion && <span className="diff-row__version diff-row__version--old">{change.oldVersion}</span>}
        {change.type === 'modified' && <span className="diff-row__arrow">→</span>}
        {change.newVersion && (
          <span className={`diff-row__version diff-row__version--new diff-row__version--${changeType ?? 'unknown'}`}>
            {change.newVersion}
            {changeType && changeType !== 'unknown' && (
              <span className={`diff-row__type diff-row__type--${changeType}`}>{changeType}</span>
            )}
          </span>
        )}
      </span>
      <span className={`diff-row__impact diff-row__impact--${change.impact}`}>
        {change.impact}
      </span>
      {change.scopeChange && <span className="diff-row__scope-change">scope 变更</span>}
    </div>
  )
}
