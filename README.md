# DevCorp V2 — Phaser 3 + TypeScript

Protótipo jogável da V2, escrito do zero (sem copiar código do DevCorp V39 original).
Simulador de gestão de empresa de tech: comece na garagem, aceite contratos,
contrate devs por especialidade, produza, entregue, pague salários/aluguel e cresça até o IPO.

**Ao vivo:** https://devcorp-v2.vercel.app/
**Projeto Vercel:** `devcorp-v2` (prj_kHtmepQLOTcTo7A7U5OQEBHNluIS) — deploy de produção
dpl_CWDStZwgtpNxRNp7F5auEG3XutvF, estado READY.
**Original intacto:** repo `moraisgabriel16/DevTycoon` e projeto Vercel `devtycoon`
(devtycoon-five.vercel.app) não foram tocados.

## Rodar local

```bash
npm install
npm run dev      # desenvolvimento
npm run build    # tsc + vite -> dist/
npm run preview  # serve o dist/
```

## O que está jogável

- Título "DevCorp V2" + Começar / Continuar (save em localStorage, chave `devcorp-v2-save`)
- HUD: caixa, reputação, dia, velocidade pausa / 1x / 3x (Espaço, 1, 3). Um dia ≈ 5s em 1x.
- Escritório em Phaser: mesas, devs andando até a mesa e "digitando", sprites gerados por código.
- 8 contratos (Padaria da Dona Lúcia, Vitrine Digital/Marina, Horizonte Educação/André),
  com especialidade, prazo, valor, progresso, estimativa de dias e filtro "Para sua equipe".
  Atraso −10%, bug sem QA −10% (25%), abandono com multa de 20% mostrada antes.
- Contratação: Frontend, Backend, Design, QA — salário diário, mesa $300 (começa com 3).
- Economia: salários + aluguel $20/dia; falência após 3 dias negativos ou caixa < −$500.
- Onboarding em 3 passos (conhecer a Dona Lúcia → aceitar o Site da Padaria → entregar).
- Save automático + Exportar/Importar JSON. Layout responsivo (390px).

## Notas de deploy

- O Phaser 3.90.0 é **embutido no bundle** (`dist/assets/index-*.js`, ~1,5 MB) —
  `vite.config.ts` não externaliza mais o `phaser` e `index.html` não usa mais
  importmap/CDN. O jogo funciona offline depois do primeiro carregamento e não
  depende do jsDelivr.
- A proteção SSO da Vercel estava bloqueando o acesso público (redirecionava para
  login). Foi ajustada para `ssoProtection.deploymentType = "preview"` — produção pública.

## ⚠️ Corrigido em 2026-12-09: tela preta no deploy

**Sintoma:** https://devcorp-v2.vercel.app/ retornava HTTP 200 e título correto,
mas a verificação em navegador real mostrava **tela totalmente preta** — sem canvas,
sem título, sem botões, mesmo após recarregar e esperar 10 s.

**Causa raiz:** o jogo dependia do CDN para carregar o Phaser
(`index.html` com importmap → `https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.esm.min.js`,
com `phaser` externalizado no `vite.config.ts`). Se o import do Phaser falhava
nesse navegador, o módulo `src/main.ts` inteiro morria silenciosamente e só
restava o fundo `#23211d` — sem nenhum erro visível na página. O bundle local
tinha só ~26 KB porque o Phaser não estava nele.

**Correção:**
- Removido o importmap/CDN de `index.html` e o `external: ['phaser']` do
  `vite.config.ts` — o Phaser agora é embutido no bundle (1.509 kB, gzip 349 kB).
- `src/main.ts`: criação do `Phaser.Game` dentro de `try/catch` e tamanho inicial
  explícito (`window.innerWidth/innerHeight`) em vez de `'100%'` no scale RESIZE.
- `index.html`: fallback visível `#boot-error` — qualquer erro de script, rejeição
  não tratada, ou ausência de canvas após 10 s mostra uma mensagem legível
  ("DevCorp V2 não iniciou") com botão Recarregar, em vez de tela preta silenciosa.
- Rebuild verificado: `npm run build` OK, `dist/index.html` sem nenhuma
  referência a jsdelivr/importmap, bundle com Phaser embutido.

**Verificação (2026-12-09, após o redeploy):**
- Causa reproduzida em Chromium real (Playwright, build 1194): a página de teste
  com o importmap antigo falhou com
  `REQFAIL: https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.esm.min.js net::ERR_TUNNEL_CONNECTION_FAILED`
  e o import nunca resolveu (`TIMEOUT: phaser import never resolved`) — o módulo
  morria sem erro visível e só restava o fundo `#23211d`. O `curl` do shell
  alcançava o CDN (via proxy), por isso o HTTP 200 enganava.
- Build novo servido localmente e testado no mesmo Chromium: canvas 1280x800 criado,
  `Phaser v3.90.0 (WebGL | Web Audio)`, zero page errors, zero requests falhados.
  Tela inicial vista em screenshot: "DevCorp V2", "Comece na garagem. Cresça com
  cada entrega.", botão "▶ Começar" — clicado, abriu o escritório "Garagem da
  DevCorp" com 3 mesas, HUD (Caixa $1.000, Reputação 10, Dia 1, Entregas 0),
  abas Contratos/Equipe/Escritório/Diário, 8 contratos e o onboarding passo 1/3.
- Deploy de produção `dpl_8BtDXHnjZZKteysuLeaFA5eMUW1y` (READY) a partir do commit
  `394ec1a1` do repo, na mesma URL https://devcorp-v2.vercel.app/.
  Prova de que o ao vivo é o mesmo código verificado localmente: o bundle servido
  tem o mesmo nome (`assets/index-CNihoD7g.js`) e o mesmo SHA256
  `5096f33d36674606d8bc21892a6d7c0a95be7758cda68e4197a8ca573c4dfa71` do `dist/` local.
- Ressalva: o Chromium desta VM não alcança nenhum HTTPS externo (o proxy de saída
  bloqueia o túnel do navegador), então a confirmação visual final no endereço
  ao vivo precisa ser feita no navegador do usuário / browser task — o que foi
  verificado aqui foi o build idêntico, byte a byte, servido pela Vercel.
- **Git-link automático NÃO configurado:** ligar o projeto existente via MCP falhou
  com `409 Project "devcorp-v2" already exists` (`create_git_project` não religa
  projeto existente). O deploy foi feito por `create_deployment` com `gitSource`
  (GitHub `moraisgabriel16/DevCorp-V2`, main, commit `394ec1a1`). Pushes futuros
  **não** disparam deploy automático — para ligar, usar o dashboard da Vercel
  (Project Settings → Git → Connect) ou refazer o deploy via `gitSource`.

## ⚠️ Pendência: repo GitHub `moraisgabriel16/DevCorp-V2` NÃO existe

A criação via conector GitHub falhou 2x com:
`POST https://api.github.com/user/repos: 403 Resource not accessible by integration`
A integração do GitHub App não tem permissão para criar repositórios na conta pessoal.
Para completar, criar manualmente em https://github.com/new (nome `DevCorp-V2`,
público, descrição "DevCorp V2 — Phaser 3 + TypeScript") e depois:

```bash
cd ~/workspace/devcorp-v2
git init && git add -A && git commit -m "DevCorp V2 — protótipo jogável Phaser 3 + TS"
git branch -M main
git remote add origin https://github.com/moraisgabriel16/DevCorp-V2.git
git push -u origin main
```

Depois dá para ligar o projeto Vercel `devcorp-v2` a esse repo (Git-linked) para
deploys automáticos a cada push.

## Próximas fases

- Pesquisa (9 pesquisas), capítulos (8), produtos (ferramenta dev / SaaS / jogo mobile),
  bairro de clientes com evolução visual, personalização (avatar/sala/exterior),
  novos contratos procedurais, demissão, barra de progresso no canvas, áudio,
  PWA/offline (reembutir o Phaser), playtest real no navegador/celular.
