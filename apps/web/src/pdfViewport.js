// Bound backing-store allocation on mobile Safari while preserving CSS zoom.
export function pdfCanvasSize(width, height, devicePixelRatio = 1) {
  if (![width, height].every(value => Number.isFinite(value) && value > 0)) throw new Error('Invalid PDF viewport')
  const pixelBudget = 4 * 1024 * 1024
  const ratio = Math.min(Math.max(1, Number(devicePixelRatio) || 1), 3, Math.sqrt(pixelBudget / (width * height)), 4096 / width, 4096 / height)
  return { width: Math.max(1, Math.floor(width * ratio)), height: Math.max(1, Math.floor(height * ratio)), ratio }
}
