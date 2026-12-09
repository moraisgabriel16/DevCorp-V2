import Phaser from 'phaser'
import { BootScene } from './scenes/BootScene'
import { OfficeScene } from './scenes/OfficeScene'
import { TitleScene } from './scenes/TitleScene'

declare global {
  interface Window {
    __showBootError?: (msg: string) => void
  }
}

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#23211d',
  scale: {
    mode: Phaser.Scale.RESIZE,
    parent: 'game',
    width: window.innerWidth,
    height: window.innerHeight,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, TitleScene, OfficeScene],
}

try {
  const game = new Phaser.Game(config)
  // Confirmação extra: se o canvas não existir após o boot, avisa na página.
  setTimeout(() => {
    if (!document.querySelector('#game canvas')) {
      window.__showBootError?.(
        'Phaser iniciou, mas nenhum canvas foi criado (WebGL/Canvas indisponível neste navegador?).',
      )
    }
  }, 8000)
  void game
} catch (err) {
  const message = err instanceof Error ? err.message : String(err)
  console.error('Falha ao iniciar o Phaser:', err)
  window.__showBootError?.('Falha ao iniciar o Phaser: ' + message)
}
