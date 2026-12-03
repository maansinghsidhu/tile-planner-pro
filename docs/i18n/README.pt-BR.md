# Planejador de Pisos Pro

> **Idiomas:** [English](../../README.md) | [Español](README.es.md) | **Português (Brasil)** | [Français](README.fr.md) | [Deutsch](README.de.md) | [Italiano](README.it.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | [Türkçe](README.tr.md) | [العربية](README.ar.md)

Uma calculadora de revestimentos que pagina peça por peça em vez de apenas dividir a área.

- Aplicação web: https://tile-planner.web.app
- Android: pacote `app.tileplanner.pro`

## O que faz

- **Paginação real, não divisão simples.** O motor posiciona cada peça, identifica recortes nas paredes, reaproveita sobras úteis e calcula o rejunte exato.
- **Seis padrões.** Alinhado, amarração 1/2, deslocado 1/3, deslocado 1/4, espinha de peixe e diagonal.
- **Materiais completos.** Argamassa colante conforme a desempenadeira, rejunte, placas cimentícias, autonivelante, impermeabilização e perfis de acabamento.
- **Treze texturas procedurais** desenhadas em canvas (mármore, calcário, ardósia, madeira, tijolinho, mosaico, hexagonal, granilite, cimento queimado, xadrez e liso) ou foto do seu próprio piso.
- **Planta 2D, vista 3D da porta e folha de paginação PDF** com lista de recortes e CSV de compras.
- **Contador de juntas pela câmera no aparelho** (grátis e 100% offline), além de IA e nuvem opcionais na edição Play.
- **Tabela de preços com fonte e data**, editável com os valores da sua obra.

## Compilação e testes

```bash
npm install
npm test            # testes unitários (vitest)
npm run typecheck   # tsc
npm run lint        # ESLint
npm run build       # build web em dist/
```
