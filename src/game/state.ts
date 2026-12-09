import { CONTRACTS, POINTS_PER_DEV_PER_DAY, findContract, type ContractDef } from './contracts'
import { createDev, type Dev, type Specialty } from './team'
import {
  BUG_CHANCE_NO_QA,
  BANKRUPTCY_LIMIT,
  MAX_NEGATIVE_DAYS,
  RENT_PER_DAY,
  abandonPenalty,
  deliveryValue,
} from './economy'

export type Speed = 0 | 1 | 3

export interface ActiveContract {
  contractId: string
  progress: number
  /** dia do jogo em que o contrato foi aceito */
  acceptedDay: number
  deadlineDay: number
}

export interface DeliveryEvent {
  contractId: string
  title: string
  client: string
  paid: number
  late: boolean
  bugged: boolean
}

export interface GameState {
  cash: number
  reputation: number
  day: number
  speed: Speed
  desks: number
  devs: Dev[]
  availableIds: string[]
  active: ActiveContract[]
  completed: number
  negativeDays: number
  gameOver: boolean
  gameOverReason: string
  onboardingStep: number // 0 = concluído/dispensado, 1..3 = passo atual
  log: string[]
}

export const START_CASH = 1000

export function newGame(): GameState {
  return {
    cash: START_CASH,
    reputation: 10,
    day: 1,
    speed: 1,
    desks: 3,
    devs: [],
    availableIds: CONTRACTS.map((c) => c.id),
    active: [],
    completed: 0,
    negativeDays: 0,
    gameOver: false,
    gameOverReason: '',
    onboardingStep: 1,
    log: ['Dia 1 — Você abriu a DevCorp na garagem. A Dona Lúcia precisa de um site!'],
  }
}

export function pushLog(state: GameState, message: string): void {
  state.log.unshift(`Dia ${state.day} — ${message}`)
  if (state.log.length > 40) state.log.length = 40
}

export function devsBySpecialty(state: GameState, specialty: Specialty): Dev[] {
  return state.devs.filter((d) => d.specialty === specialty)
}

export function freeDesks(state: GameState): number {
  return state.desks - state.devs.length
}

/** Produção diária (pontos) da equipe numa especialidade. */
export function dailyProduction(state: GameState, specialty: Specialty): number {
  return devsBySpecialty(state, specialty).length * POINTS_PER_DEV_PER_DAY
}

/** Estimativa de dias para concluir um contrato com a equipe atual. null = sem dev da especialidade. */
export function estimateDays(state: GameState, def: ContractDef): number | null {
  const prod = dailyProduction(state, def.specialty)
  if (prod <= 0) return null
  return Math.ceil(def.workPoints / prod)
}

export function totalSalaries(state: GameState): number {
  return state.devs.reduce((sum, d) => sum + d.salaryPerDay, 0)
}

export function canAccept(state: GameState, def: ContractDef): boolean {
  return state.availableIds.includes(def.id) && !state.gameOver
}

export function acceptContract(state: GameState, contractId: string): boolean {
  const def = findContract(contractId)
  if (!def || !canAccept(state, def)) return false
  state.availableIds = state.availableIds.filter((id) => id !== contractId)
  state.active.push({
    contractId,
    progress: 0,
    acceptedDay: state.day,
    deadlineDay: state.day + def.deadlineDays,
  })
  pushLog(state, `Contrato aceito: "${def.title}" (${def.client}). Prazo: ${def.deadlineDays} dias.`)
  if (state.onboardingStep === 2 && contractId === 'padaria-site') {
    state.onboardingStep = 3
  }
  return true
}

export function abandonContract(state: GameState, contractId: string): number {
  const idx = state.active.findIndex((a) => a.contractId === contractId)
  if (idx < 0) return 0
  const def = findContract(contractId)
  const penalty = def ? abandonPenalty(def.value) : 0
  state.active.splice(idx, 1)
  state.cash -= penalty
  if (def) {
    state.availableIds.push(def.id)
    pushLog(state, `Contrato "${def.title}" abandonado. Multa de $${penalty}.`)
  }
  return penalty
}

export function hireDev(state: GameState, specialty: Specialty, hireCost: number): Dev | null {
  if (state.gameOver) return null
  if (freeDesks(state) <= 0) return null
  if (state.cash < hireCost) return null
  const usedNames = new Set(state.devs.map((d) => d.name))
  const deskIndex = state.devs.length
  const dev = createDev(specialty, deskIndex, usedNames)
  state.cash -= hireCost
  state.devs.push(dev)
  pushLog(state, `${dev.name} (${specialty}) contratado(a) por $${hireCost}. Salário $${dev.salaryPerDay}/dia.`)
  return dev
}

export function buyDesk(state: GameState, cost: number): boolean {
  if (state.gameOver || state.cash < cost) return false
  state.cash -= cost
  state.desks += 1
  pushLog(state, `Nova mesa comprada por $${cost}. Total de mesas: ${state.desks}.`)
  return true
}

/** Avança um dia de jogo. Retorna as entregas concluídas nesse dia. */
export function advanceDay(state: GameState): DeliveryEvent[] {
  if (state.gameOver) return []
  state.day += 1
  const deliveries: DeliveryEvent[] = []
  const hasQA = devsBySpecialty(state, 'QA').length > 0

  // Produção: cada contrato em andamento avança com os devs da especialidade.
  for (const active of [...state.active]) {
    const def = findContract(active.contractId)
    if (!def) continue
    active.progress += dailyProduction(state, def.specialty)
    if (active.progress >= def.workPoints) {
      const late = state.day > active.deadlineDay
      const bugged = !hasQA && Math.random() < BUG_CHANCE_NO_QA
      const { paid } = deliveryValue(def.value, late, bugged)
      state.cash += paid
      state.completed += 1
      state.reputation += late ? -1 : 2
      if (state.reputation < 0) state.reputation = 0
      state.active = state.active.filter((a) => a.contractId !== active.contractId)
      deliveries.push({ contractId: def.id, title: def.title, client: def.client, paid, late, bugged })
      pushLog(
        state,
        `Entrega: "${def.title}" — recebido $${paid}${late ? ' (atraso: -10%)' : ''}${bugged ? ' (bug sem QA: -10%)' : ''}.`,
      )
      if (state.onboardingStep === 3) state.onboardingStep = 0
    }
  }

  // Custos do dia: salários + aluguel.
  const costs = totalSalaries(state) + RENT_PER_DAY
  state.cash -= costs
  if (costs > 0) pushLog(state, `Custos do dia: salários $${totalSalaries(state)} + aluguel $${RENT_PER_DAY}.`)

  // Falência.
  if (state.cash < 0) {
    state.negativeDays += 1
  } else {
    state.negativeDays = 0
  }
  if (state.negativeDays >= MAX_NEGATIVE_DAYS || state.cash < BANKRUPTCY_LIMIT) {
    state.gameOver = true
    state.gameOverReason =
      state.cash < BANKRUPTCY_LIMIT
        ? `O caixa chegou a $${state.cash}. A DevCorp faliu.`
        : 'O caixa ficou negativo por 3 dias seguidos. A DevCorp faliu.'
    pushLog(state, 'FALÊNCIA — fim de jogo.')
  }
  return deliveries
}

export function availableContracts(state: GameState): ContractDef[] {
  return state.availableIds
    .map((id) => findContract(id))
    .filter((c): c is ContractDef => c !== undefined)
}

export function activeContractDefs(state: GameState): { def: ContractDef; active: ActiveContract }[] {
  return state.active
    .map((a) => {
      const def = findContract(a.contractId)
      return def ? { def, active: a } : null
    })
    .filter((x): x is { def: ContractDef; active: ActiveContract } => x !== null)
}
