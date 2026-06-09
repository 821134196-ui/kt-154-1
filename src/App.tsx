import React, { useState, useCallback, useRef, useMemo } from 'react'
import type { UnifiedLockFile, DependencyGraph, LockDiffResult, PackageNode } from './types'
import { buildDependencyGraph } from './graph'
import { diffLockFiles } from './diff'
import { exportGraph, exportDiff } from './export'
import {
  FileUpload,
  DependencyTree,
  NodeDetail,
  StatsPanel,
  DiffView
} from './components'

type ViewMode = 'single' | 'diff'

export const App: React.FC = () => {
  const [primaryLock, setPrimaryLock] = useState<UnifiedLockFile | null>(null)
  const [secondaryLock, setSecondaryLock] = useState<UnifiedLockFile | null>(null)
  const [primaryFileName, setPrimaryFileName] = useState('')
  const [secondaryFileName, setSecondaryFileName] = useState('')
  const [viewMode, setViewMode] = useState<ViewMode>('single')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedNode, setSelectedNode] = useState<PackageNode | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [includeDev, setIncludeDev] = useState(true)
  const [includeOptional, setIncludeOptional] = useState(true)
  const graphContainerRef = useRef<HTMLDivElement>(null)

  const primaryGraph: DependencyGraph | null = useMemo(() => {
    if (!primaryLock) return null
    return buildDependencyGraph(primaryLock, { includeDev, includeOptional })
  }, [primaryLock, includeDev, includeOptional])

  const secondaryGraph: DependencyGraph | null = useMemo(() => {
    if (!secondaryLock) return null
    return buildDependencyGraph(secondaryLock, { includeDev, includeOptional })
  }, [secondaryLock, includeDev, includeOptional])

  const diffResult: LockDiffResult | null = useMemo(() => {
    if (!primaryLock || !secondaryLock) return null
    return diffLockFiles(primaryLock, secondaryLock, { includeDev, includeOptional })
  }, [primaryLock, secondaryLock, includeDev, includeOptional])

  const handlePrimaryParsed = useCallback((lockFile: UnifiedLockFile, fileName: string) => {
    setPrimaryLock(lockFile)
    setPrimaryFileName(fileName)
    setError(null)
    setSelectedNode(null)
  }, [])

  const handleSecondaryParsed = useCallback((lockFile: UnifiedLockFile, fileName: string) => {
    setSecondaryLock(lockFile)
    setSecondaryFileName(fileName)
    setError(null)
  }, [])

  const handleError = useCallback((err: Error) => {
    setError(err.message)
  }, [])

  const handleExport = useCallback(async (format: 'csv' | 'markdown' | 'png') => {
    if (!primaryGraph) return
    try {
      await exportGraph(primaryGraph, { format }, graphContainerRef.current ?? undefined)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [primaryGraph])

  const handleDiffExport = useCallback(async (format: 'csv' | 'markdown') => {
    if (!diffResult) return
    try {
      await exportDiff(diffResult, format)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [diffResult])

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header__title">
          <h1>🔗 依赖关系可视化分析器</h1>
          <p className="app-header__subtitle">
            纯前端 lock 文件解析 · 多生态支持 · 风险检测 · 对比分析
          </p>
        </div>
        <div className="app-header__mode">
          <button
            className={`mode-btn ${viewMode === 'single' ? 'mode-btn--active' : ''}`}
            onClick={() => setViewMode('single')}
          >
            📦 单文件分析
          </button>
          <button
            className={`mode-btn ${viewMode === 'diff' ? 'mode-btn--active' : ''}`}
            onClick={() => setViewMode('diff')}
          >
            🔀 对比分析
          </button>
        </div>
      </header>

      {error && (
        <div className="app-error" onClick={() => setError(null)}>
          ⚠️ {error} (点击关闭)
        </div>
      )}

      <div className="app-toolbar">
        <div className="toolbar-group">
          <label className="toolbar-label">
            <input
              type="checkbox"
              checked={includeDev}
              onChange={e => setIncludeDev(e.target.checked)}
            />
            包含开发依赖
          </label>
          <label className="toolbar-label">
            <input
              type="checkbox"
              checked={includeOptional}
              onChange={e => setIncludeOptional(e.target.checked)}
            />
            包含可选依赖
          </label>
        </div>
        {viewMode === 'single' && primaryGraph && (
          <div className="toolbar-group">
            <input
              type="text"
              className="toolbar-search"
              placeholder="🔍 搜索包名..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
            <button className="export-btn" onClick={() => handleExport('csv')}>📥 CSV</button>
            <button className="export-btn" onClick={() => handleExport('markdown')}>📄 Markdown</button>
            <button className="export-btn" onClick={() => handleExport('png')}>🖼️ PNG</button>
          </div>
        )}
        {viewMode === 'diff' && diffResult && (
          <div className="toolbar-group">
            <button className="export-btn" onClick={() => handleDiffExport('csv')}>📥 对比 CSV</button>
            <button className="export-btn" onClick={() => handleDiffExport('markdown')}>📄 对比 Markdown</button>
          </div>
        )}
      </div>

      <div className="app-body">
        {viewMode === 'single' && (
          <>
            {!primaryLock && (
              <div className="empty-state">
                <FileUpload
                  onParsed={handlePrimaryParsed}
                  onError={handleError}
                  label="拖拽或点击上传 lock 文件"
                  slot="primary"
                />
                <div className="empty-state__features">
                  <div className="feature">
                    <div className="feature__icon">📦</div>
                    <div className="feature__title">多生态解析</div>
                    <div className="feature__desc">支持 npm / yarn / pnpm / poetry / pip 等主流包管理</div>
                  </div>
                  <div className="feature">
                    <div className="feature__icon">🔍</div>
                    <div className="feature__title">风险检测</div>
                    <div className="feature__desc">漏洞扫描、废弃包提示、许可证风险评估</div>
                  </div>
                  <div className="feature">
                    <div className="feature__icon">📊</div>
                    <div className="feature__title">体积分析</div>
                    <div className="feature__desc">包体积占比统计、重复依赖检测</div>
                  </div>
                  <div className="feature">
                    <div className="feature__icon">🔀</div>
                    <div className="feature__title">对比 Diff</div>
                    <div className="feature__desc">两个 lock 文件差异、版本升级影响面分析</div>
                  </div>
                </div>
              </div>
            )}

            {primaryLock && primaryGraph && (
              <div className="main-layout">
                <div className="main-layout__left" ref={graphContainerRef}>
                  <div className="panel-header">
                    <h3>🌳 依赖树 ({primaryFileName})</h3>
                    <span className="badge badge--ecosystem">{primaryLock.ecosystem}</span>
                  </div>
                  <DependencyTree
                    graph={primaryGraph}
                    searchQuery={searchQuery}
                    onSelectNode={setSelectedNode}
                  />
                </div>
                <div className="main-layout__right">
                  <NodeDetail
                    node={selectedNode}
                    onClose={() => setSelectedNode(null)}
                  />
                  <StatsPanel graph={primaryGraph} />
                </div>
              </div>
            )}
          </>
        )}

        {viewMode === 'diff' && (
          <div className="diff-layout">
            <div className="diff-upload">
              <div className="diff-upload__col">
                <h4>📄 文件 A</h4>
                {primaryLock ? (
                  <div className="diff-upload__file">
                    <span className="diff-upload__name">{primaryFileName}</span>
                    <span className="diff-upload__info">
                      {primaryLock.ecosystem} · {primaryLock.packages.size} 个包
                    </span>
                    <button
                      className="diff-upload__reset"
                      onClick={() => { setPrimaryLock(null); setPrimaryFileName('') }}
                    >
                      重新选择
                    </button>
                  </div>
                ) : (
                  <FileUpload
                    onParsed={handlePrimaryParsed}
                    onError={handleError}
                    label="文件 A"
                    slot="secondary"
                  />
                )}
              </div>
              <div className="diff-upload__col">
                <h4>📄 文件 B</h4>
                {secondaryLock ? (
                  <div className="diff-upload__file">
                    <span className="diff-upload__name">{secondaryFileName}</span>
                    <span className="diff-upload__info">
                      {secondaryLock.ecosystem} · {secondaryLock.packages.size} 个包
                    </span>
                    <button
                      className="diff-upload__reset"
                      onClick={() => { setSecondaryLock(null); setSecondaryFileName('') }}
                    >
                      重新选择
                    </button>
                  </div>
                ) : (
                  <FileUpload
                    onParsed={handleSecondaryParsed}
                    onError={handleError}
                    label="文件 B"
                    slot="secondary"
                  />
                )}
              </div>
            </div>

            {diffResult && <DiffView diff={diffResult} />}

            {!diffResult && primaryLock && secondaryLock === null && (
              <div className="empty-state empty-state--small">
                请上传文件 B 开始对比分析
              </div>
            )}
          </div>
        )}
      </div>

      <footer className="app-footer">
        <p>
          依赖关系可视化分析器 · 纯前端实现 · 数据均在本地处理，不会上传到任何服务器
        </p>
      </footer>
    </div>
  )
}
