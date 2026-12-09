import Phaser from 'phaser'
import { devColor, type Specialty } from '../game/team'

const DEV_SPECIALTIES: Specialty[] = ['Frontend', 'Backend', 'Design', 'QA']

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene')
  }

  create(): void {
    // Texturas geradas por código — nenhum asset externo.
    for (const spec of DEV_SPECIALTIES) {
      const g = this.make.graphics({})
      // corpo (camiseta da cor da especialidade)
      g.fillStyle(devColor(spec), 1)
      g.fillRect(5, 15, 14, 15)
      // braços
      g.fillRect(2, 16, 3, 10)
      g.fillRect(19, 16, 3, 10)
      // cabeça
      g.fillStyle(0xf2c89b, 1)
      g.fillRect(7, 3, 10, 11)
      // cabelo
      g.fillStyle(0x2b2118, 1)
      g.fillRect(7, 3, 10, 4)
      // olhos
      g.fillStyle(0x23211d, 1)
      g.fillRect(9, 8, 2, 2)
      g.fillRect(13, 8, 2, 2)
      g.generateTexture(`dev-${spec}`, 24, 32)
      g.destroy()
    }

    // Mesa com monitor
    const d = this.make.graphics({})
    d.fillStyle(0x8a5a2b, 1)
    d.fillRect(0, 22, 84, 8) // tampo
    d.fillRect(6, 30, 6, 18) // perna
    d.fillRect(72, 30, 6, 18) // perna
    d.fillStyle(0x23211d, 1)
    d.fillRect(26, 2, 32, 20) // monitor
    d.fillStyle(0x7fb069, 1)
    d.fillRect(29, 5, 26, 14) // tela
    d.generateTexture('desk', 84, 48)
    d.destroy()

    this.scene.start('TitleScene')
  }
}
