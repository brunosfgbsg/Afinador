# Afinador

Web app (PWA) para afinar baixo e guitarra, com metrónomo. Funciona no Mac, iPad e iPhone, com o microfone embutido ou um interface áudio (ex.: Behringer UMC22).

**Abrir a app:** https://brunosfgbsg.github.io/Afinador/

## Instalar
- **iPhone / iPad (Safari):** botão Partilhar → "Adicionar ao ecrã principal".
- **Mac (Safari):** Ficheiro → "Adicionar à Dock". No Chrome: ícone de instalar na barra de endereço.

## Atualizações
Definições (roda dentada) → **Procurar atualizações**. A app compara a versão instalada com a última release deste repositório e, se houver uma nova, atualiza e recarrega.

## Versões
Formato `vX.Y.Z`, cada dígito de 0 a 9. Ao passar de 9, volta a 0 e incrementa o da esquerda: `v0.0.9 → v0.1.0`, `v0.9.9 → v1.0.0`.

Para lançar uma versão:
1. `node tools/bump.mjs` (atualiza `js/version.js` e `sw.js`)
2. Commit e push para `main`

A GitHub Action `Release` cria a tag e a release automaticamente quando `js/version.js` muda.

## Desenvolvimento
Sem dependências nem build. Para testar localmente: `npx serve .` (ou qualquer servidor estático) e abrir `http://localhost:3000`. O microfone exige HTTPS ou `localhost`.

Testes: `node tools/test.mjs` e `node tools/test-pitch.mjs`
