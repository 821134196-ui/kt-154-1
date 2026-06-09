export interface PNGExportOptions {
  backgroundColor?: string
  scale?: number
  fileName?: string
}

export async function exportElementAsPNG(
  element: HTMLElement,
  options: PNGExportOptions = {}
): Promise<void> {
  const {
    backgroundColor = '#ffffff',
    scale = 2,
    fileName = 'dependency-graph.png'
  } = options

  try {
    const canvas = await renderElementToCanvas(element, backgroundColor, scale)
    downloadCanvasAsPNG(canvas, fileName)
  } catch (error) {
    console.error('PNG 导出失败:', error)
    throw error
  }
}

async function renderElementToCanvas(
  element: HTMLElement,
  backgroundColor: string,
  scale: number
): Promise<HTMLCanvasElement> {
  if (typeof window === 'undefined') {
    throw new Error('PNG 导出需要在浏览器环境中运行')
  }

  const html2canvas = await importHtml2Canvas()
  return html2canvas(element, {
    backgroundColor,
    scale,
    useCORS: true,
    logging: false
  })
}

async function importHtml2Canvas(): Promise<any> {
  try {
    const module = await import('html2canvas')
    return module.default ?? module
  } catch {
    return fallbackRenderToCanvas
  }
}

async function fallbackRenderToCanvas(
  element: HTMLElement,
  options: { backgroundColor?: string; scale?: number }
): Promise<HTMLCanvasElement> {
  const { backgroundColor = '#ffffff', scale = 1 } = options
  const rect = element.getBoundingClientRect()
  const width = Math.ceil(rect.width * scale)
  const height = Math.ceil(rect.height * scale)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = backgroundColor
  ctx.fillRect(0, 0, width, height)

  ctx.scale(scale, scale)

  const text = extractTextFromElement(element)
  ctx.fillStyle = '#333333'
  ctx.font = '14px monospace'
  ctx.textBaseline = 'top'

  let y = 10
  const lines = text.split('\n')
  for (const line of lines.slice(0, Math.floor(height / 20))) {
    ctx.fillText(line.slice(0, 80), 10, y)
    y += 20
  }

  return canvas
}

function extractTextFromElement(element: HTMLElement): string {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  const texts: string[] = []
  let node: Node | null

  while ((node = walker.nextNode())) {
    const text = (node.textContent ?? '').trim()
    if (text) texts.push(text)
  }

  return texts.join('\n')
}

function downloadCanvasAsPNG(canvas: HTMLCanvasElement, fileName: string): void {
  canvas.toBlob((blob) => {
    if (!blob) {
      throw new Error('Canvas 转 Blob 失败')
    }
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }, 'image/png')
}

export function canvasToDataURL(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/png')
}

export async function elementToDataURL(
  element: HTMLElement,
  options: { backgroundColor?: string; scale?: number } = {}
): Promise<string> {
  const canvas = await renderElementToCanvas(
    element,
    options.backgroundColor ?? '#ffffff',
    options.scale ?? 1
  )
  return canvasToDataURL(canvas)
}
