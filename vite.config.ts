import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    // Phaser é EMBUTIDO no bundle (~1,5 MB) — sem dependência de CDN.
    // A versão com Phaser externo via importmap/jsDelivr deixava a tela
    // totalmente preta quando o CDN não carregava no navegador.
  },
})
