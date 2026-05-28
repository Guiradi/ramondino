# Atualizando os dados do tracker

Quando o grupo continuar registrando treinos no WhatsApp e você quiser atualizar o dashboard, siga esses passos.

## 1. Exportar o chat do WhatsApp

No celular:

1. Abra o grupo **"Projeto RAMON DINO"** no WhatsApp
2. Toque no nome do grupo no topo → role até o final
3. Toque em **"Exportar conversa"**
4. Escolha **"SEM MÍDIA"** (queremos só o `.txt`)
5. Compartilhe o arquivo para o seu email/Drive/Telegram e baixe no PC

O export gera um `.txt` no formato `WhatsApp Chat with Projeto RAMON DINO.txt` (ou similar), contendo todas as mensagens desde o início do grupo no formato:

```
M/D/YY, HH:MM - Nome do remetente: conteúdo
```

> ⚠️ Use o export do **mesmo telefone** sempre que possível. Telefones diferentes podem ter formatos ligeiramente diferentes (timestamps em D/M ao invés de M/D, idioma do app, etc.) e o parser foi calibrado pro formato inglês US (`M/D/YY`).

## 2. Substituir o arquivo no projeto

Coloque o `.txt` em:

```
dashboard/source/chat.txt
```

Sobrescrevendo o anterior. (Renomeie ou ajuste o conteúdo conforme necessário — o parser sempre lê esse caminho.)

## 3. Rodar o parser

```bash
cd dashboard
npm run parse
```

O parser:

- Detecta automaticamente se o conteúdo mudou (via hash SHA-256). Se o `.txt` é idêntico ao último parse, **pula** a regeneração — só rebuild quando há mudança real.
- Tokeniza as mensagens, classifica scoreboards, normaliza apelidos (Dedos→Hektor, Placa→Takata, Mon Coeur→Hílary, etc.)
- Reconcilia divergências por **máximo monotônico** por (mês, pessoa)
- Filtra posts retroativos (Hílary postou histórico em dez/2025) e blocos `*Acumulado*` do Meta AI
- Distribui eventos individuais entre snapshots — evita picos artificiais em dias de scoreboard
- Atualiza os 7 JSONs em `dashboard/data/`:
  - `events.json` — cada treino individual com data inferida
  - `snapshots.json` — pontuações brutas extraídas (auditoria)
  - `monthly_totals.json` — totais por (mês, pessoa)
  - `daily_log.json` — quem treinou em cada dia
  - `participants.json` — nomes canônicos + aliases
  - `reconciliation.json` — log de conflitos resolvidos
  - `meta.json` — metadados do parse (hash, contagens, warnings)

Saída esperada:

```
[parse-chat] lendo C:\...\dashboard\source\chat.txt
[parse-chat] tokenizando...
[parse-chat] 8888 mensagens identificadas
[parse-chat] classificando e construindo snapshots...
[parse-chat] 2290 snapshots de pontuação extraídos
[parse-chat] reconciliando...
[parse-chat] expandindo eventos...
[parse-chat] 2592 eventos de treino gerados
[parse-chat] OK!
```

## 4. Validar localmente (opcional mas recomendado)

```bash
npm run dev
```

Abre <http://localhost:3000>. Confira:

- O total geral aumentou condizente com novos treinos
- Pessoas com nomes novos (ou apelidos novos) aparecem — se não, talvez precise adicionar o alias em `dashboard/scripts/lib/normalize.ts`
- Maio/2026 antes batia exato com **Takata 22, Hektor 17, Amanda 14, Bombonato 13, D'Avila 13, Guilherme 11, Marina 8, Caio 8, Pedro 8, Hílary 2, Julia 1**. Use isso como sanity check pra confirmar que nada quebrou retroativamente.

## 5. Comitar e fazer push

```bash
cd ..   # volta pra raiz do repo
git add dashboard/source/chat.txt dashboard/data/
git commit -m "Atualiza dados do tracker até <data>"
git push
```

A Vercel detecta o push em `main` e dispara um build automático — em ~1 minuto, **<https://ramondino.vercel.app>** estará atualizado.

## Adicionando uma pessoa nova

Se entrar gente nova no grupo:

1. Procure no `.txt` como o nome aparece no scoreboard (ex.: `- Joao 3`)
2. Edite `dashboard/scripts/lib/normalize.ts` e adicione no objeto `CANONICAL_NAMES`:
   ```ts
   Joao: ["joao", "joão", "joaozinho"],
   ```
3. Se o nome canônico tem caracter especial (acento, apóstrofo), adicione um override em `SLUG_OVERRIDE`:
   ```ts
   "João": "joao",
   ```
4. Rode `npm run parse` de novo

## Troubleshooting

| Sintoma | Causa provável | Solução |
|---------|----------------|---------|
| Totais inflados (alguém com 40+ num único mês) | Bloco `*Acumulado*` do Meta AI vazando, ou novo formato de scoreboard apareceu | Inspecionar `dashboard/data/snapshots.json` no mês problemático; ajustar `collectManualEntries` em `dashboard/scripts/lib/classify.ts` |
| Pessoa ativa marcada como "ghost" | Apelido não está mapeado | Adicionar alias em `CANONICAL_NAMES` |
| Mês inteiro com 0 treinos | Label de mês com typo/formato novo (ex.: "PontuaCAO janeiro" em maiúsculas) | Verificar `MANUAL_HEADER_RE` em `classify.ts` |
| Parser não acha o arquivo | Caminho errado | Confirmar que está em `dashboard/source/chat.txt` (e não `chat.TXT` ou similar) |
| Build na Vercel falha | Provavelmente erro de tipo TS | Rodar `npm run build` localmente — mensagens mais detalhadas |

## Estrutura técnica do parser

Documentação completa em [SOBRE_O_PARSER.md](./SOBRE_O_PARSER.md).
