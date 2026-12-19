// Full screen for the games: the board (the 3D view and everything drawn over it)
// fills the whole screen. Must be called from a click or key press. Esc leaves.
type FullscreenElement = HTMLElement & { webkitRequestFullscreen?: () => void }

export function enterFullscreen(el: HTMLElement | null | undefined) {
  if (!el || document.fullscreenElement) return
  const e = el as FullscreenElement
  if (e.requestFullscreen) e.requestFullscreen().catch(() => {})
  else e.webkitRequestFullscreen?.() // older Safari
}

export function exitFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
}
