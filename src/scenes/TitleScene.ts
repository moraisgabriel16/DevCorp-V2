import Phaser from 'phaser'
import { clearSave, hasSave, loadGame, saveGame } from '../game/save'
import { newGame } from '../game/state'

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene')
  }

  create(): void {
    const w = this.scale.width
    const h = this.scale.height
    const cx = w / 2

    this.add.rectangle(0, 0, w, h, 0x23211d).setOrigin(0, 0)
    // faixa ocre
    this.add.rectangle(0, h * 0.32, w, 4, 0xd9a441).setOrigin(0, 0.5)
    this.add.rectangle(0, h * 0.68, w, 4, 0xd9a441).setOrigin(0, 0.5)

    this.add
      .text(cx, h * 0.2, 'DevCorp', {
        fontSize: '64px',
        fontStyle: 'bold',
        color: '#f4efe4',
        fontFamily: 'system-ui, sans-serif',
      })
      .setOrigin(0.5)
    this.add
      .text(cx, h * 0.2 + 52, 'V2', {
        fontSize: '32px',
        fontStyle: 'bold',
        color: '#d9a441',
        fontFamily: 'system-ui, sans-serif',
      })
      .setOrigin(0.5)
    this.add
      .text(cx, h * 0.42, 'Comece na garagem.\nCresça com cada entrega.', {
        fontSize: '20px',
        color: '#e9e2cf',
        align: 'center',
        lineSpacing: 8,
        fontFamily: 'system-ui, sans-serif',
      })
      .setOrigin(0.5)

    const saved = hasSave()
    const startY = h * 0.56
    this.makeButton(cx, startY, '▶  Começar', () => {
      if (saved) {
        // Começar do zero apaga o save anterior
        clearSave()
      }
      const state = newGame()
      saveGame(state)
      this.scene.start('OfficeScene', { state })
    })
    if (saved) {
      this.makeButton(cx, startY + 72, '💾  Continuar', () => {
        const state = loadGame()
        if (state) {
          state.gameOver = false
          this.scene.start('OfficeScene', { state })
        }
      })
    }
    this.add
      .text(cx, h * 0.86, 'Contratos • Equipe • Economia • IPO', {
        fontSize: '15px',
        color: '#8a8474',
        fontFamily: 'system-ui, sans-serif',
      })
      .setOrigin(0.5)

    this.scale.on('resize', () => this.scene.restart())
  }

  private makeButton(x: number, y: number, label: string, onClick: () => void): void {
    const bg = this.add.rectangle(x, y, 280, 56, 0xd9a441).setInteractive({ useHandCursor: true })
    bg.setStrokeStyle(2, 0xf4efe4)
    const text = this.add
      .text(x, y, label, {
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#23211d',
        fontFamily: 'system-ui, sans-serif',
      })
      .setOrigin(0.5)
    bg.on('pointerover', () => bg.setFillStyle(0xe8b95a))
    bg.on('pointerout', () => bg.setFillStyle(0xd9a441))
    bg.on('pointerdown', onClick)
    text.setInteractive({ useHandCursor: true })
    text.on('pointerdown', onClick)
  }
}
