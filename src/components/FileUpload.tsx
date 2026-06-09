import React, { useCallback } from 'react'
import type { UnifiedLockFile } from '../types'
import { parseLockFile } from '../parsers'

interface FileUploadProps {
  onParsed: (lockFile: UnifiedLockFile, fileName: string) => void
  onError: (error: Error) => void
  label?: string
  slot?: 'primary' | 'secondary'
}

export const FileUpload: React.FC<FileUploadProps> = ({
  onParsed,
  onError,
  label = '选择 lock 文件',
  slot = 'primary'
}) => {
  const handleFile = useCallback(async (file: File) => {
    try {
      const content = await file.text()
      const lockFile = parseLockFile(file.name, content)
      onParsed(lockFile, file.name)
    } catch (error) {
      onError(error instanceof Error ? error : new Error(String(error)))
    }
  }, [onParsed, onError])

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }, [handleFile])

  return (
    <div
      className={`file-upload file-upload--${slot}`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      <input
        type="file"
        className="file-upload__input"
        onChange={handleChange}
        accept=".json,.lock,.yaml,.yml,.txt"
      />
      <div className="file-upload__content">
        <div className="file-upload__icon">📁</div>
        <div className="file-upload__text">{label}</div>
        <div className="file-upload__hint">
          支持 package-lock.json / yarn.lock / pnpm-lock.yaml / poetry.lock / requirements.txt
        </div>
      </div>
    </div>
  )
}
