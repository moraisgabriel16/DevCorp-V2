import { newGame, type GameState } from './state'

export const SAVE_KEY = 'devcorp-v2-save'

export function saveGame(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state))
  } catch {
    // armazenamento indisponível: o jogo continua sem salvar
  }
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<GameState>
    const fresh = newGame()
    const merged: GameState = { ...fresh, ...parsed }
    if (!Array.isArray(merged.devs)) merged.devs = []
    if (!Array.isArray(merged.active)) merged.active = []
    if (!Array.isArray(merged.availableIds)) merged.availableIds = fresh.availableIds
    if (!Array.isArray(merged.log)) merged.log = []
    return merged
  } catch {
    return null
  }
}

export function hasSave(): boolean {
  try {
    return localStorage.getItem(SAVE_KEY) !== null
  } catch {
    return false
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY)
  } catch {
    // ignore
  }
}

export function exportSave(state: GameState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `devcorp-v2-save-dia-${state.day}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function importSaveFile(file: File): Promise<GameState | null> {
  return file
    .text()
    .then((text) => {
      const parsed = JSON.parse(text) as Partial<GameState>
      const fresh = newGame()
      if (typeof parsed.cash !== 'number' || !Array.isArray(parsed.devs)) return null
      return { ...fresh, ...parsed } as GameState
    })
    .catch(() => null)
}
