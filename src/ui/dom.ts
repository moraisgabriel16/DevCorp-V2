import { SPECIALTY_TAG_CLASS, type ContractDef, type Specialty } from '../game/contracts'
import { abandonPenalty, formatMoney } from '../game/economy'
import {
  activeContractDefs,
  availableContracts,
  dailyProduction,
  estimateDays,
  freeDesks,
  totalSalaries,
  type GameState,
} from '../game/state'
import { DESK_COST, HIRE_OPTIONS, START_DESKS } from '../game/team'

export type TabId = 'contracts' | 'team' | 'office' | 'log'

export interface UIHooks {
  onAccept: (id: string) => void
  onAbandon: (id: string) => void
  onHire: (specialty: Specialty) => void
  onBuyDesk: () => void
  onSpeed: (speed: 0 | 1 | 3) => void
  onExport: () => void
  onImport: (file: File) => void
  onRestart: () => void
  onOnboardingAction: (step: number) => void
  onOnboardingDismiss: () => void
}

const ONBOARDING_TEXT: Record<number, { title: string; body: string; cta: string }> = {
  1: {
    title: 'Passo 1 de 3 — Conheça a Dona Lúcia',
    body: 'Sua primeira cliente é a Dona Lúcia, da padaria do bairro. Ela precisa de um site e confia em você — mesmo a empresa sendo só uma garagem (por enquanto).',
    cta: 'Conhecer a Dona Lúcia',
  },
  2: {
    title: 'Passo 2 de 3 — Aceite o primeiro contrato',
    body: 'O contrato é o "Site da Padaria": Frontend, $650, prazo de 5 dias, 20 pontos de trabalho. Você pode aceitar agora ou escolher outro na aba Contratos.',
    cta: 'Aceitar o contrato da Padaria',
  },
  3: {
    title: 'Passo 3 de 3 — Acompanhe até a entrega',
    body: 'Contrate um dev Frontend, veja o progresso na aba Contratos e espere a entrega. Ao entregar no prazo você recebe $650 e ganha reputação.',
    cta: 'Entendi, vou acompanhar',
  },
}

export class DomUI {
  private hooks: UIHooks
  private tab: TabId = 'contracts'
  private filterForTeam = false
  private toastTimer: number | undefined

  constructor(hooks: UIHooks) {
    this.hooks = hooks
    const tabs = document.querySelectorAll<HTMLButtonElement>('#tabs button')
    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.tab = (btn.dataset.tab as TabId) ?? 'contracts'
        tabs.forEach((b) => b.classList.toggle('active', b === btn))
      })
    })
    const importInput = document.getElementById('import-file') as HTMLInputElement | null
    importInput?.addEventListener('change', () => {
      const file = importInput.files?.[0]
      if (file) this.hooks.onImport(file)
      importInput.value = ''
    })
  }

  show(): void {
    document.getElementById('ui')?.classList.remove('hidden')
  }

  hide(): void {
    document.getElementById('ui')?.classList.add('hidden')
  }

  setTab(tab: TabId): void {
    this.tab = tab
    document.querySelectorAll<HTMLButtonElement>('#tabs button').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tab)
    })
  }

  render(state: GameState): void {
    this.renderHud(state)
    const panel = document.getElementById('panel')
    if (!panel) return
    if (this.tab === 'contracts') panel.innerHTML = this.contractsHtml(state)
    else if (this.tab === 'team') panel.innerHTML = this.teamHtml(state)
    else if (this.tab === 'office') panel.innerHTML = this.officeHtml(state)
    else panel.innerHTML = this.logHtml(state)
    this.bindPanel(state, panel)
  }

  private renderHud(state: GameState): void {
    const hud = document.getElementById('hud')
    if (!hud) return
    hud.innerHTML = ''
    const chips: [string, string][] = [
      ['💰 Caixa', formatMoney(state.cash)],
      ['⭐ Reputação', String(state.reputation)],
      ['📅 Dia', String(state.day)],
      ['✅ Entregas', String(state.completed)],
    ]
    for (const [label, value] of chips) {
      const span = document.createElement('span')
      span.className = 'chip'
      span.innerHTML = `${label} <b>${value}</b>`
      hud.appendChild(span)
    }
    const spacer = document.createElement('span')
    spacer.className = 'spacer'
    hud.appendChild(spacer)
    const speeds: { label: string; value: 0 | 1 | 3; key: string }[] = [
      { label: '⏸', value: 0, key: 'Espaço' },
      { label: '1x', value: 1, key: '1' },
      { label: '3x', value: 3, key: '3' },
    ]
    for (const s of speeds) {
      const btn = document.createElement('button')
      btn.className = `speed${state.speed === s.value ? ' active' : ''}`
      btn.textContent = s.label
      btn.title = `Velocidade ${s.label} (tecla ${s.key})`
      btn.addEventListener('click', () => this.hooks.onSpeed(s.value))
      hud.appendChild(btn)
    }
    const exportBtn = document.createElement('button')
    exportBtn.className = 'speed'
    exportBtn.textContent = '💾 Exportar'
    exportBtn.addEventListener('click', () => this.hooks.onExport())
    hud.appendChild(exportBtn)
  }

  private contractCard(def: ContractDef, state: GameState): string {
    const est = estimateDays(state, def)
    const estText =
      est === null
        ? '⚠️ Sem dev de ' + def.specialty + ' — contrate antes ou depois de aceitar.'
        : `⏱ Estimativa: ~${est} dia${est === 1 ? '' : 's'} com sua equipe atual.`
    return `
      <div class="card">
        <h3>${def.title}</h3>
        <p class="meta">${def.client}</p>
        <p>${def.description}</p>
        <p><span class="tag ${SPECIALTY_TAG_CLASS[def.specialty]}">${def.specialty}</span>
        &nbsp;💰 ${formatMoney(def.value)} &nbsp;📅 ${def.deadlineDays} dias &nbsp;🔧 ${def.workPoints} pts</p>
        <p class="meta">${estText}</p>
        <button class="btn btn-primary btn-big" data-accept="${def.id}">Aceitar contrato</button>
      </div>`
  }

  private contractsHtml(state: GameState): string {
    const active = activeContractDefs(state)
    const available = availableContracts(state)
    const filtered = this.filterForTeam
      ? available.filter((c) => dailyProduction(state, c.specialty) > 0)
      : available
    const activeHtml = active
      .map(({ def, active: a }) => {
        const pct = Math.min(100, Math.round((a.progress / def.workPoints) * 100))
        const daysLeft = a.deadlineDay - state.day
        const late = daysLeft < 0
        return `
        <div class="card">
          <h3>🚧 ${def.title} — ${def.client}</h3>
          <div class="bar${late ? ' late' : ''}"><div style="width:${pct}%"></div></div>
          <p class="meta">${pct}% concluído (${Math.min(a.progress, def.workPoints)}/${def.workPoints} pts) •
          ${late ? `⚠️ Atrasado ${-daysLeft} dia(s)` : `Prazo: ${daysLeft} dia(s) restantes`} •
          Valor: ${formatMoney(def.value)}</p>
          <button class="btn btn-danger" data-abandon="${def.id}">Abandonar (multa ${formatMoney(abandonPenalty(def.value))})</button>
        </div>`
      })
      .join('')
    const listHtml =
      filtered.length === 0
        ? '<p class="meta">Nenhum contrato aqui. Desative o filtro ou conclua os atuais — novos clientes chegam com a reputação.</p>'
        : filtered.map((c) => this.contractCard(c, state)).join('')
    return `
      ${active.length > 0 ? `<h3 style="margin:4px 0 8px">Em andamento (${active.length})</h3>${activeHtml}` : ''}
      <div class="row" style="margin-bottom:8px">
        <label class="row" style="font-size:14px"><input type="checkbox" id="filter-team" ${this.filterForTeam ? 'checked' : ''} /> Para sua equipe</label>
      </div>
      <h3 style="margin:4px 0 8px">Contratos disponíveis (${filtered.length})</h3>
      ${listHtml}`
  }

  private teamHtml(state: GameState): string {
    const hireHtml = HIRE_OPTIONS.map((opt) => {
      const noDesk = freeDesks(state) <= 0
      const noCash = state.cash < opt.hireCost
      const disabled = noDesk || noCash
      const reason = noDesk ? 'Sem mesa livre — compre uma mesa.' : noCash ? 'Caixa insuficiente.' : ''
      return `
      <div class="card">
        <h3>${opt.specialty} <span class="tag ${SPECIALTY_TAG_CLASS[opt.specialty]}">${dailyProduction(state, opt.specialty) / 4} na equipe</span></h3>
        <p>${opt.blurb}</p>
        <p class="meta">Contratação: ${formatMoney(opt.hireCost)} • Salário: ${formatMoney(opt.salaryPerDay)}/dia • Produção: 4 pts/dia</p>
        ${reason ? `<p class="meta">⚠️ ${reason}</p>` : ''}
        <button class="btn btn-primary btn-big" data-hire="${opt.specialty}" ${disabled ? 'disabled' : ''}>Contratar ${opt.specialty}</button>
      </div>`
    }).join('')
    const devsHtml =
      state.devs.length === 0
        ? '<p class="meta">Nenhum dev ainda. Contrate o primeiro para começar a produzir!</p>'
        : state.devs
            .map(
              (d) => `
        <div class="card"><h3>${d.name} — ${d.specialty}</h3>
        <p class="meta">Mesa ${d.deskIndex + 1} • Salário ${formatMoney(d.salaryPerDay)}/dia • 4 pts/dia</p></div>`,
            )
            .join('')
    return `
      <p class="meta">Mesas: ${state.devs.length}/${state.desks} ocupadas • Salários totais: ${formatMoney(totalSalaries(state))}/dia</p>
      ${hireHtml}
      <h3 style="margin:8px 0">Sua equipe (${state.devs.length})</h3>
      ${devsHtml}`
  }

  private officeHtml(state: GameState): string {
    return `
      <div class="card">
        <h3>🏢 Escritório — a garagem</h3>
        <p>Mesas: ${state.desks} (${state.devs.length} ocupadas). Você começou com ${START_DESKS} mesas.</p>
        <p class="meta">Aluguel: $20/dia • Salários: ${formatMoney(totalSalaries(state))}/dia</p>
        <button class="btn btn-primary btn-big" data-buy-desk ${state.cash < DESK_COST ? 'disabled' : ''}>Comprar mesa — ${formatMoney(DESK_COST)}</button>
      </div>
      <div class="card">
        <h3>💾 Save</h3>
        <p class="meta">O jogo salva sozinho a cada dia e a cada ação importante, neste navegador.</p>
        <div class="row">
          <button class="btn btn-ghost" data-export>Exportar save (JSON)</button>
          <button class="btn btn-ghost" data-import>Importar save</button>
        </div>
      </div>
      <div class="card">
        <h3>🎯 Objetivo</h3>
        <p>Entregue contratos, ganhe reputação e dinheiro, contrate mais devs e cresça da garagem até o IPO.</p>
        <p class="meta">Atalhos: Espaço = pausa • 1 = velocidade 1x • 3 = velocidade 3x. Um dia de jogo dura ~5s em 1x.</p>
      </div>`
  }

  private logHtml(state: GameState): string {
    return state.log.map((line) => `<div class="card"><p style="margin:0">${line}</p></div>`).join('') || '<p class="meta">Nada ainda.</p>'
  }

  private bindPanel(state: GameState, panel: HTMLElement): void {
    panel.querySelectorAll<HTMLButtonElement>('[data-accept]').forEach((btn) => {
      btn.addEventListener('click', () => this.hooks.onAccept(btn.dataset.accept ?? ''))
    })
    panel.querySelectorAll<HTMLButtonElement>('[data-abandon]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (window.confirm('Abandonar este contrato? A multa será descontada do caixa.')) {
          this.hooks.onAbandon(btn.dataset.abandon ?? '')
        }
      })
    })
    panel.querySelectorAll<HTMLButtonElement>('[data-hire]').forEach((btn) => {
      btn.addEventListener('click', () => this.hooks.onHire(btn.dataset.hire as Specialty))
    })
    panel.querySelector<HTMLButtonElement>('[data-buy-desk]')?.addEventListener('click', () => this.hooks.onBuyDesk())
    panel.querySelector<HTMLButtonElement>('[data-export]')?.addEventListener('click', () => this.hooks.onExport())
    panel.querySelector<HTMLButtonElement>('[data-import]')?.addEventListener('click', () => {
      document.getElementById('import-file')?.click()
    })
    panel.querySelector<HTMLInputElement>('#filter-team')?.addEventListener('change', (e) => {
      this.filterForTeam = (e.target as HTMLInputElement).checked
      this.render(state)
    })
  }

  showToast(message: string): void {
    const old = document.querySelector('.toast')
    old?.remove()
    const el = document.createElement('div')
    el.className = 'toast'
    el.textContent = message
    document.getElementById('game')?.appendChild(el)
    window.clearTimeout(this.toastTimer)
    this.toastTimer = window.setTimeout(() => el.remove(), 4000)
  }

  showOnboarding(step: number): void {
    const box = document.getElementById('onboarding')
    const info = ONBOARDING_TEXT[step]
    if (!box || !info) return
    box.classList.remove('hidden')
    box.innerHTML = `
      <div class="steps">Guia inicial — ${step}/3</div>
      <h3>${info.title}</h3>
      <p>${info.body}</p>
      <div class="row">
        <button class="btn btn-primary" id="onb-next" style="flex:1">${info.cta}</button>
        <button class="btn btn-ghost" id="onb-skip">Pular guia</button>
      </div>`
    box.querySelector('#onb-next')?.addEventListener('click', () => this.hooks.onOnboardingAction(step))
    box.querySelector('#onb-skip')?.addEventListener('click', () => this.hooks.onOnboardingDismiss())
  }

  hideOnboarding(): void {
    document.getElementById('onboarding')?.classList.add('hidden')
  }

  showGameOver(reason: string, onRestart: () => void): void {
    const box = document.getElementById('gameover')
    if (!box) return
    box.classList.remove('hidden')
    box.innerHTML = `
      <h2>💸 Fim de jogo</h2>
      <p style="max-width:340px;line-height:1.5">${reason}</p>
      <button class="btn btn-primary btn-big" id="restart-btn" style="max-width:280px">🔄 Recomeçar do zero</button>`
    box.querySelector('#restart-btn')?.addEventListener('click', onRestart)
  }

  hideGameOver(): void {
    document.getElementById('gameover')?.classList.add('hidden')
  }
}
