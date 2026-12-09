import type { Specialty } from './contracts'

export type { Specialty } from './contracts'

export interface Dev {
  id: string
  name: string
  specialty: Specialty
  /** salário por dia de jogo */
  salaryPerDay: number
  deskIndex: number
}

export interface HireOption {
  specialty: Specialty
  hireCost: number
  salaryPerDay: number
  blurb: string
}

export const HIRE_OPTIONS: HireOption[] = [
  { specialty: 'Frontend', hireCost: 150, salaryPerDay: 45, blurb: 'Faz telas, sites e apps que o cliente vê.' },
  { specialty: 'Backend', hireCost: 180, salaryPerDay: 55, blurb: 'Servidores, banco de dados e pagamentos.' },
  { specialty: 'Design', hireCost: 120, salaryPerDay: 35, blurb: 'Telas bonitas, identidade e experiência.' },
  { specialty: 'QA', hireCost: 100, salaryPerDay: 30, blurb: 'Testa tudo. Sem QA, bugs custam 10% da entrega.' },
]

const NAMES: Record<Specialty, string[]> = {
  Frontend: ['Ana', 'Bruno', 'Caio', 'Lara', 'Rafa'],
  Backend: ['Diego', 'Elisa', 'Felipe', 'Marina', 'Otávio'],
  Design: ['Beatriz', 'Clara', 'Gui', 'Helena', 'Igor'],
  QA: ['Julia', 'Karen', 'Lucas', 'Nina', 'Paulo'],
}

const DEV_COLORS: Record<Specialty, number> = {
  Frontend: 0xd9a441,
  Backend: 0x4a7d5c,
  Design: 0xa66a9e,
  QA: 0x5b7fa6,
}

export function devColor(specialty: Specialty): number {
  return DEV_COLORS[specialty]
}

let devCounter = 0

export function createDev(specialty: Specialty, deskIndex: number, usedNames: Set<string>): Dev {
  const pool = NAMES[specialty]
  const name = pool.find((n) => !usedNames.has(n)) ?? `${specialty} ${devCounter + 1}`
  usedNames.add(name)
  devCounter += 1
  const option = HIRE_OPTIONS.find((o) => o.specialty === specialty)
  return {
    id: `dev-${Date.now()}-${devCounter}`,
    name,
    specialty,
    salaryPerDay: option?.salaryPerDay ?? 40,
    deskIndex,
  }
}

export function hireCostFor(specialty: Specialty): number {
  return HIRE_OPTIONS.find((o) => o.specialty === specialty)?.hireCost ?? 150
}

export const DESK_COST = 300
export const START_DESKS = 3
