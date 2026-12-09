import Phaser from 'phaser'
import { findContract } from '../game/contracts'
import { formatMoney } from '../game/economy'
import { exportSave, importSaveFile, loadGame, saveGame } from '../game/save'
import {
  abandonContract,
  acceptContract,
  advanceDay,
  buyDesk,
  hireDev,
  newGame,
  type GameState,
} from '../game/state'
import { DESK_COST, devColor, hireCostFor, type Specialty } from '../game/team'
import { DomUI } from '../ui/dom'

const DAY_MS = 5000 // 1 dia de jogo = ~5s em 1x

interface DevSprite {
  sprite: Phaser.GameObjects.Image
  bob?: Phaser.Tweens.Tween
  seated: boolean
}

export class OfficeScene extends Phaser.Scene {
  private state!: GameState
  private ui!: DomUI
  private dayAcc = 0
  private prevSpeed: 1 | 3 = 1
  private devSprites = new Map<string, DevSprite>()
  private deskPositions: { x: number; y: number }[] = []
  private statusText!: Phaser.GameObjects.Text
  private officeGroup!: Phaser.GameObjects.Container

  constructor() {
    super('OfficeScene')
  }

  init(data: { state?: GameState }): void {
    this.state = data.state ?? loadGame() ?? newGame()
  }

  create(): void {
    this.dayAcc = 0
    this.devSprites.clear()
    this.ui = new DomUI({
      onAccept: (id) => {
        if (acceptContract(this.state, id)) {
          saveGame(this.state)
          this.ui.render(this.state)
          this.ui.showToast('Contrato aceito! Contrate devs da especialidade para produzir.')
          this.refreshOnboarding()
        }
      },
      onAbandon: (id) => {
        abandonContract(this.state, id)
        saveGame(this.state)
        this.ui.render(this.state)
      },
      onHire: (spec: Specialty) => {
        const dev = hireDev(this.state, spec, hireCostFor(spec))
        if (dev) {
          saveGame(this.state)
          this.spawnDev(dev.id, spec)
          this.ui.render(this.state)
          this.ui.showToast(`${dev.name} entrou para a equipe!`)
        }
      },
      onBuyDesk: () => {
        if (buyDesk(this.state, DESK_COST)) {
          saveGame(this.state)
          this.buildOffice()
          this.ui.render(this.state)
        }
      },
      onSpeed: (speed) => {
        this.setSpeed(speed)
      },
      onExport: () => exportSave(this.state),
      onImport: (file) => {
        void importSaveFile(file).then((loaded) => {
          if (loaded) {
            this.state = loaded
            saveGame(this.state)
            this.rebuildAll()
            this.ui.showToast('Save importado!')
          } else {
            this.ui.showToast('Arquivo de save inválido.')
          }
        })
      },
      onRestart: () => {
        this.state = newGame()
        saveGame(this.state)
        this.rebuildAll()
      },
      onOnboardingAction: (step) => this.handleOnboardingAction(step),
      onOnboardingDismiss: () => {
        this.state.onboardingStep = 0
        saveGame(this.state)
        this.ui.hideOnboarding()
      },
    })
    this.ui.show()
    this.ui.hideGameOver()
    this.ui.render(this.state)

    // Teclado: Espaço = pausa, 1 = 1x, 3 = 3x
    this.input.keyboard?.on('keydown-SPACE', () => {
      if (this.state.speed === 0) this.setSpeed(this.prevSpeed)
      else {
        this.prevSpeed = this.state.speed
        this.setSpeed(0)
      }
    })
    this.input.keyboard?.on('keydown-ONE', () => this.setSpeed(1))
    this.input.keyboard?.on('keydown-THREE', () => this.setSpeed(3))

    this.buildOffice()
    for (const dev of this.state.devs) {
      this.spawnDev(dev.id, dev.specialty, true)
    }
    this.refreshOnboarding()
    if (this.state.gameOver) this.showGameOver()

    this.scale.on('resize', () => this.buildOffice())
  }

  private setSpeed(speed: 0 | 1 | 3): void {
    if (speed !== 0) this.prevSpeed = speed
    this.state.speed = speed
    this.ui.render(this.state)
  }

  private handleOnboardingAction(step: number): void {
    if (step === 1) {
      this.state.onboardingStep = 2
      this.ui.setTab('contracts')
    } else if (step === 2) {
      if (this.state.availableIds.includes('padaria-site')) {
        acceptContract(this.state, 'padaria-site')
        saveGame(this.state)
        this.ui.showToast('Contrato da Padaria aceito! Agora contrate um dev Frontend.')
      } else {
        this.state.onboardingStep = 3
      }
      this.ui.setTab('team')
    } else {
      this.state.onboardingStep = 0
      saveGame(this.state)
    }
    this.ui.render(this.state)
    this.refreshOnboarding()
  }

  private refreshOnboarding(): void {
    if (this.state.onboardingStep >= 1 && this.state.onboardingStep <= 3 && !this.state.gameOver) {
      this.ui.showOnboarding(this.state.onboardingStep)
    } else {
      this.ui.hideOnboarding()
    }
  }

  private showGameOver(): void {
    this.state.speed = 0
    this.ui.showGameOver(this.state.gameOverReason, () => {
      this.state = newGame()
      saveGame(this.state)
      this.rebuildAll()
    })
    this.ui.render(this.state)
  }

  private rebuildAll(): void {
    this.devSprites.forEach((d) => {
      d.bob?.stop()
      d.sprite.destroy()
    })
    this.devSprites.clear()
    this.ui.hideGameOver()
    this.buildOffice()
    for (const dev of this.state.devs) this.spawnDev(dev.id, dev.specialty, true)
    this.ui.render(this.state)
    this.refreshOnboarding()
  }

  /** (Re)desenha o escritório: piso, mesas e rótulo. */
  private buildOffice(): void {
    const w = this.scale.width
    const h = this.scale.height
    this.officeGroup?.destroy(true)
    this.officeGroup = this.add.container(0, 0)

    // piso da garagem
    const floor = this.add.rectangle(0, 0, w, h, 0x3a352c).setOrigin(0, 0)
    this.officeGroup.add(floor)
    // parede superior
    const wall = this.add.rectangle(0, 0, w, 54, 0x2e2b26).setOrigin(0, 0)
    this.officeGroup.add(wall)
    const title = this.add
      .text(12, 12, '🏠 Garagem da DevCorp', {
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f4efe4',
        fontFamily: 'system-ui, sans-serif',
      })
      .setOrigin(0, 0)
    this.officeGroup.add(title)
    const sub = this.add
      .text(w - 12, 14, `Mesas: ${this.state.devs.length}/${this.state.desks}`, {
        fontSize: '15px',
        color: '#d9a441',
        fontFamily: 'system-ui, sans-serif',
      })
      .setOrigin(1, 0)
    this.officeGroup.add(sub)

    // posições das mesas: grade 3 colunas x 3 linhas
    this.deskPositions = []
    const cols = 3
    const rows = 3
    const startY = 96
    const rowGap = Math.max(86, (h - startY - 70) / rows)
    const colGap = w / cols
    for (let i = 0; i < 9; i++) {
      const col = i % cols
      const row = Math.floor(i / cols)
      this.deskPositions.push({
        x: colGap * col + colGap / 2,
        y: startY + rowGap * row + rowGap / 2,
      })
    }
    // desenha as mesas que existem
    for (let i = 0; i < this.state.desks; i++) {
      const pos = this.deskPositions[i]
      if (!pos) continue
      const desk = this.add.image(pos.x, pos.y, 'desk')
      this.officeGroup.add(desk)
    }

    this.statusText = this.add
      .text(12, h - 30, '', {
        fontSize: '15px',
        color: '#e9e2cf',
        fontFamily: 'system-ui, sans-serif',
      })
      .setOrigin(0, 0.5)
    this.officeGroup.add(this.statusText)

    // recoloca devs já sentados nas mesas
    for (const dev of this.state.devs) {
      const entry = this.devSprites.get(dev.id)
      const pos = this.deskPositions[dev.deskIndex]
      if (entry && pos) entry.sprite.setPosition(pos.x, pos.y - 34)
    }
  }

  private spawnDev(devId: string, specialty: Specialty, instant = false): void {
    const dev = this.state.devs.find((d) => d.id === devId)
    if (!dev) return
    const pos = this.deskPositions[dev.deskIndex]
    if (!pos) return
    const doorX = this.scale.width / 2
    const doorY = this.scale.height - 12
    const sprite = this.add.image(instant ? pos.x : doorX, instant ? pos.y - 34 : doorY, `dev-${specialty}`)
    sprite.setScale(1.6)
    sprite.setTint(devColor(specialty))
    const entry: DevSprite = { sprite, seated: instant }
    this.devSprites.set(devId, entry)
    if (instant) {
      this.startBob(entry)
      return
    }
    this.tweens.add({
      targets: sprite,
      x: pos.x,
      y: pos.y - 34,
      duration: 900,
      ease: 'Linear',
      onComplete: () => {
        entry.seated = true
        this.startBob(entry)
      },
    })
  }

  /** Animação de "digitando": balanço vertical contínuo. */
  private startBob(entry: DevSprite): void {
    entry.bob?.stop()
    const baseY = entry.sprite.y
    entry.bob = this.tweens.add({
      targets: entry.sprite,
      y: baseY - 3,
      duration: 260,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    })
  }

  private floatingText(message: string, color: string): void {
    const t = this.add
      .text(this.scale.width / 2, 70, message, {
        fontSize: '20px',
        fontStyle: 'bold',
        color,
        backgroundColor: '#23211d',
        padding: { x: 12, y: 8 },
        fontFamily: 'system-ui, sans-serif',
      })
      .setOrigin(0.5)
      .setDepth(10)
    this.tweens.add({
      targets: t,
      y: 30,
      alpha: 0,
      duration: 2200,
      ease: 'Cubic.easeOut',
      onComplete: () => t.destroy(),
    })
  }

  update(_time: number, delta: number): void {
    if (!this.state || this.state.gameOver) return
    // status do contrato em andamento
    const first = this.state.active[0]
    if (first) {
      const def = findContract(first.contractId)
      if (def) {
        const pct = Math.min(100, Math.round((first.progress / def.workPoints) * 100))
        this.statusText?.setText(`🚧 ${def.title}: ${pct}% — ${Math.min(first.progress, def.workPoints)}/${def.workPoints} pts`)
      }
    } else {
      this.statusText?.setText('Sem contrato em andamento — abra a aba Contratos.')
    }
    if (this.state.speed === 0) return
    this.dayAcc += delta * this.state.speed
    if (this.dayAcc >= DAY_MS) {
      this.dayAcc -= DAY_MS
      const deliveries = advanceDay(this.state)
      saveGame(this.state)
      for (const d of deliveries) {
        const msg = `🎉 Entrega: ${d.title} — ${formatMoney(d.paid)}!`
        this.floatingText(msg, '#4caf7d')
        this.ui.showToast(
          `Entrega concluída: ${d.title} — ${formatMoney(d.paid)}${d.late ? ' (atraso: -10%)' : ''}${d.bugged ? ' (bug sem QA: -10%)' : ''}`,
        )
      }
      if (this.state.gameOver) {
        this.showGameOver()
      } else {
        this.ui.render(this.state)
        this.refreshOnboarding()
      }
    }
  }
}
