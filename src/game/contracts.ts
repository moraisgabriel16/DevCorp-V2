export type Specialty = 'Frontend' | 'Backend' | 'Design' | 'QA'

export interface ContractDef {
  id: string
  client: string
  title: string
  specialty: Specialty
  /** prazo em dias de jogo a partir da aceitação */
  deadlineDays: number
  value: number
  workPoints: number
  description: string
}

export const CONTRACTS: ContractDef[] = [
  {
    id: 'padaria-site',
    client: 'Padaria da Dona Lúcia',
    title: 'Site da Padaria',
    specialty: 'Frontend',
    deadlineDays: 5,
    value: 650,
    workPoints: 20,
    description:
      'A Dona Lúcia quer um site simples para mostrar os pães, os horários e o endereço da padaria. Seu primeiro cliente — capriche!',
  },
  {
    id: 'padaria-cardapio',
    client: 'Padaria da Dona Lúcia',
    title: 'Cardápio Digital',
    specialty: 'Design',
    deadlineDays: 4,
    value: 480,
    workPoints: 16,
    description: 'Um cardápio bonito e legível para o balcão e para o WhatsApp da padaria.',
  },
  {
    id: 'padaria-qa',
    client: 'Padaria da Dona Lúcia',
    title: 'Revisão e Testes do Site',
    specialty: 'QA',
    deadlineDays: 3,
    value: 380,
    workPoints: 12,
    description: 'Testar o site da padaria em vários celulares e corrigir o que quebrar.',
  },
  {
    id: 'vitrine-loja',
    client: 'Vitrine Digital (Marina)',
    title: 'Loja Online',
    specialty: 'Backend',
    deadlineDays: 7,
    value: 1200,
    workPoints: 35,
    description: 'Loja online com catálogo, carrinho e pagamento para a Vitrine Digital da Marina.',
  },
  {
    id: 'vitrine-app',
    client: 'Vitrine Digital (Marina)',
    title: 'App de Vitrine',
    specialty: 'Frontend',
    deadlineDays: 6,
    value: 950,
    workPoints: 28,
    description: 'Aplicativo de vitrine para os clientes navegarem pelos produtos da loja.',
  },
  {
    id: 'horizonte-plataforma',
    client: 'Horizonte Educação (André)',
    title: 'Plataforma de Cursos',
    specialty: 'Backend',
    deadlineDays: 10,
    value: 2100,
    workPoints: 55,
    description: 'Plataforma completa de cursos online: alunos, aulas em vídeo e certificados.',
  },
  {
    id: 'horizonte-quiz',
    client: 'Horizonte Educação (André)',
    title: 'Quiz Interativo',
    specialty: 'Frontend',
    deadlineDays: 4,
    value: 520,
    workPoints: 18,
    description: 'Quiz interativo para os alunos testarem o que aprenderam nas aulas.',
  },
  {
    id: 'horizonte-identidade',
    client: 'Horizonte Educação (André)',
    title: 'Identidade Visual',
    specialty: 'Design',
    deadlineDays: 5,
    value: 700,
    workPoints: 22,
    description: 'Nova identidade visual para a Horizonte Educação: logo, cores e materiais.',
  },
]

export function findContract(id: string): ContractDef | undefined {
  return CONTRACTS.find((c) => c.id === id)
}

/** Pontos de trabalho que um dev produz por dia de jogo. */
export const POINTS_PER_DEV_PER_DAY = 4

export const SPECIALTY_TAG_CLASS: Record<Specialty, string> = {
  Frontend: '',
  Backend: 'backend',
  Design: 'design',
  QA: 'qa',
}
