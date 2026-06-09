import React from 'react'
import type { PackageNode } from '../types'
import { formatSize } from '../risk'

interface NodeDetailProps {
  node: PackageNode | null
  onClose?: () => void
}

export const NodeDetail: React.FC<NodeDetailProps> = ({ node, onClose }) => {
  if (!node) {
    return (
      <div className="node-detail node-detail--empty">
        <div className="node-detail__placeholder">选择一个包查看详情</div>
      </div>
    )
  }

  return (
    <div className="node-detail">
      <div className="node-detail__header">
        <div>
          <h3 className="node-detail__title">{node.name}</h3>
          <div className="node-detail__meta">
            <span className="node-detail__version">v{node.version}</span>
            <span className={`node-detail__scope-tag node-detail__scope-tag--${node.scope}`}>
              {node.scope}
            </span>
            <span className="node-detail__ecosystem">{node.ecosystem}</span>
            {node.isDirect && <span className="node-detail__direct">直接依赖</span>}
          </div>
        </div>
        {onClose && (
          <button className="node-detail__close" onClick={onClose}>×</button>
        )}
      </div>

      <div className="node-detail__section">
        <h4 className="node-detail__section-title">基本信息</h4>
        <div className="node-detail__info-grid">
          <div className="node-detail__info-item">
            <span className="node-detail__info-label">深度</span>
            <span className="node-detail__info-value">{node.depth}</span>
          </div>
          <div className="node-detail__info-item">
            <span className="node-detail__info-label">子依赖数</span>
            <span className="node-detail__info-value">{node.children.length}</span>
          </div>
          {node.risks.size && (
            <>
              <div className="node-detail__info-item">
                <span className="node-detail__info-label">Gzip 大小</span>
                <span className="node-detail__info-value">{formatSize(node.risks.size.gzipSize)}</span>
              </div>
              <div className="node-detail__info-item">
                <span className="node-detail__info-label">解压大小</span>
                <span className="node-detail__info-value">{formatSize(node.risks.size.unpackedSize)}</span>
              </div>
            </>
          )}
        </div>
      </div>

      {node.risks.license && (
        <div className="node-detail__section">
          <h4 className="node-detail__section-title">
            许可证
            {node.risks.licenseRisk === 'danger' && <span className="risk-tag risk-tag--danger">高风险</span>}
            {node.risks.licenseRisk === 'warning' && <span className="risk-tag risk-tag--warning">注意</span>}
            {node.risks.licenseRisk === 'safe' && <span className="risk-tag risk-tag--safe">安全</span>}
          </h4>
          <div className="node-detail__license">
            <span className="node-detail__license-type">{node.risks.license.type}</span>
            {node.risks.license.isCopyleft && <span className="license-badge">Copyleft</span>}
            {node.risks.license.isOSIApproved && <span className="license-badge license-badge--osi">OSI 认证</span>}
          </div>
        </div>
      )}

      {node.risks.isDeprecated && (
        <div className="node-detail__section node-detail__section--warning">
          <h4 className="node-detail__section-title">⚠️ 已废弃</h4>
          <p className="node-detail__deprecated-text">
            该包已被标记为废弃，建议尽快寻找替代方案
          </p>
        </div>
      )}

      {node.vulnerabilities.length > 0 && (
        <div className="node-detail__section node-detail__section--danger">
          <h4 className="node-detail__section-title">
            🔒 已知漏洞 ({node.vulnerabilities.length})
          </h4>
          <div className="node-detail__vuln-list">
            {node.vulnerabilities.map(v => (
              <div key={v.id} className="vuln-item">
                <div className="vuln-item__header">
                  <span
                    className="vuln-item__severity"
                    style={{ backgroundColor: v.severity === 'critical' ? '#dc2626' : v.severity === 'high' ? '#ea580c' : v.severity === 'medium' ? '#ca8a04' : '#16a34a' }}
                  >
                    {v.severity}
                  </span>
                  <span className="vuln-item__id">{v.id}</span>
                </div>
                <div className="vuln-item__title">{v.title}</div>
                <div className="vuln-item__desc">{v.description}</div>
                <div className="vuln-item__meta">
                  <span>影响: {v.affectedVersions}</span>
                  {v.fixedVersions && <span>修复: {v.fixedVersions}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {node.parentId && (
        <div className="node-detail__section">
          <h4 className="node-detail__section-title">父依赖</h4>
          <div className="node-detail__parent">{node.parentId}</div>
        </div>
      )}

      {node.children.length > 0 && (
        <div className="node-detail__section">
          <h4 className="node-detail__section-title">直接子依赖 ({node.children.length})</h4>
          <div className="node-detail__children-list">
            {node.children.slice(0, 30).map(child => (
              <div key={child.id} className="child-dep-item">
                <span className="child-dep-item__name">{child.name}</span>
                <span className="child-dep-item__version">@{child.version}</span>
              </div>
            ))}
            {node.children.length > 30 && (
              <div className="child-dep-item child-dep-item--more">
                还有 {node.children.length - 30} 个子依赖...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
