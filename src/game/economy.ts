export const RENT_PER_DAY = 20
export const LATE_PENALTY_RATE = 0.1
export const BUG_PENALTY_RATE = 0.1
export const BUG_CHANCE_NO_QA = 0.25
export const MAX_NEGATIVE_DAYS = 3
export const BANKRUPTCY_LIMIT = -500

export function formatMoney(value: number): string {
  const sign = value < 0 ? '-' : ''
  return `${sign}$${Math.abs(Math.round(value)).toLocaleString('pt-BR')}`
}

/** Valor recebido na entrega, já com descontos de atraso e de bug. */
export function deliveryValue(
  baseValue: number,
  late: boolean,
  bugged: boolean,
): { paid: number; late: boolean; bugged: boolean } {
  let paid = baseValue
  if (late) paid *= 1 - LATE_PENALTY_RATE
  if (bugged) paid *= 1 - BUG_PENALTY_RATE
  return { paid: Math.round(paid), late, bugged }
}

/** Multa por abandonar um contrato em andamento: 20% do valor. */
export function abandonPenalty(baseValue: number): number {
  return Math.round(baseValue * 0.2)
}
