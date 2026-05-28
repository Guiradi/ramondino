# Sobre o parser

Esse documento explica como o parser funciona e os trade-offs que foram feitos, para que mudanças futuras sejam informadas.

## Por que isso é difícil

O grupo do WhatsApp registra treinos atualizando um scoreboard mensal acumulado em texto. À primeira vista parece simples: pegar o último scoreboard do mês e pronto. Mas a realidade é cheia de armadilhas:

- **4 formatos diferentes** apareceram ao longo do tempo:
  1. **Manual original** (jan/2025 a dez/2025): `Pontuacao janeiro\n- Takata 2\n- Lily 1\n...`
  2. **Bullet sem número** (transição em dez/2025): `*Treinos Outubro*\n- Takata\n- Hektor`
  3. **Meta AI ranking** (a partir de 28/01/2026): bot responde com `1. Takata - 21 pontos\n2. Hektor - 16 pontos`
  4. **Híbrido** (raro, 27/05/2026): manual misturado com ranking numerado
- **Divergências entre publicadores**: 3 pessoas podem postar o scoreboard no mesmo dia com números diferentes
- **Posts retroativos**: Hílary postou em 22/12/2025 os scoreboards de jan a ago/2025 (consolidação histórica)
- **Mensagens do Meta AI com múltiplos blocos**: o bot frequentemente responde com `*Treinos Dezembro*` seguido de `*Acumulado*` ou `E o acumulado:` — dois rankings na mesma mensagem que parecem ambos com o mês atual
- **Correções e zerar pontos**: `@Meta AI zerar pontos do pedro`, etc.
- **Apelidos múltiplos**: Hektor é "Dedos", Takata é "Placa", Hílary é "Mon Coeur 💘", Caio é "Cain Loyolla"
- **Zero-width chars**: bullets como `- ⁠Lily` têm um U+2060 invisível entre o `-` e o nome

## Estratégia

### 1. Tokenização (`scripts/lib/tokenize.ts`)

Cada mensagem começa com `M/D/YY, HH:MM - `. Linhas que não começam com esse padrão são **continuação** da mensagem anterior. Antes de qualquer regex, removemos zero-width chars (`U+200B-200F`, `U+2060`, `U+FEFF`, `U+202A-202E`).

Sender é **opcional** — mensagens system do WhatsApp (`Champs created group`, `Hílary added you`) não têm `Sender:`. Detectamos pela presença ou ausência de `: ` nos primeiros 80 chars após o timestamp.

### 2. Classificação (`scripts/lib/classify.ts`)

Cada mensagem é classificada em `system / text / scoreboard_manual / scoreboard_metaai`.

**O bug mais importante que tivemos**: a primeira versão do parser pegava TODOS os bullets `- Nome N` de uma mensagem como entries do scoreboard. Mas o Meta AI gera mensagens como:

```
*Treinos Dezembro*
- Hektor 14
- Takata 14
- Amanda 14

_Comando para adicionar treino: @meta <nome da pessoa>_

E o acumulado:
- Hektor 40
- Takata 40
- Amanda 40
```

O segundo bloco (`*Acumulado*` ou texto livre seguido de bullets) inflava os totais. A solução foi:

> **Só coleta bullets do PRIMEIRO bloco contíguo após um header `Pontuacao/Treinos <mês>`.** O bloco encerra na primeira linha em branco OU em qualquer linha que não seja um bullet válido (`_Comando..._`, `E o acumulado:`, `*Acumulado*`).

Ver `collectManualEntries` em `classify.ts`.

### 3. Normalização (`scripts/lib/normalize.ts`)

Lookup table canônica de nomes. Função `resolveCanonical` strippa acentos (NFD), pontuação e baixa para lowercase antes de fazer match. Aceita também substring no início/fim (`"dinamarques bombonato"` resolve pra `"Bombonato"`).

### 4. Reconciliação (`scripts/lib/reconcile.ts`)

Para cada (`monthKey`, `pessoa`), constrói uma série temporal e aplica **máximo monotônico**: só aceita um count se for `>=` ao máximo anterior. Garante que divergências entre publicadores são resolvidas (alguém postar 4 depois de outro ter postado 5 não derruba o total).

**Posts retroativos** (label aponta para mês ≥2 meses no passado) entram só no `finalCounts` (validação do total) mas não no `timeline` (que alimenta inferência de datas). Garante que a Hílary consolidando histórico em dez/2025 não cria eventos falsos em dezembro.

### 5. Expansão de eventos (`scripts/lib/expand-events.ts`)

Para cada salto na série de contagens (ex.: 3 → 5 entre dois snapshots, com 5 dias entre eles), gera 2 eventos **distribuídos uniformemente no intervalo**. Sem isso, dias de scoreboard teriam picos artificiais de "10 treinos no dia X" enquanto a pessoa na verdade treinou ao longo da semana toda.

Marca `dateInferred: true` quando o evento foi distribuído (não bate exatamente com a data de um snapshot).

## Os 7 arquivos de saída

| Arquivo | Conteúdo |
|---------|----------|
| `events.json` | Lista plana de eventos individuais `{date, weekday, person, monthKey, dateInferred, sourceSnapshotId}` |
| `snapshots.json` | Cada scoreboard cru extraído (auditoria) |
| `monthly_totals.json` | `{monthKey, totals: {pessoa: count}, total}` por mês |
| `daily_log.json` | `{date, people: [], count}` por dia |
| `participants.json` | Nomes canônicos + aliases + flag `ghost` |
| `reconciliation.json` | Log de conflitos quando o max monotônico sobrescreveu valores menores |
| `meta.json` | Metadados (hash SHA-256, contagens, warnings, versão do parser) |

## Cache

`meta.json.sourceHash` armazena o SHA-256 do `.txt` da última execução. Se o conteúdo não mudou, o parser pula tudo em ~10ms. Acelera dev consideravelmente.

## Validação de sanidade

Em 28/05/2026, o último ranking conhecido do grupo era:

```
1. Takata    - 22 pontos
2. Hektor    - 17 pontos
3. Amanda    - 14 pontos
4. D'Avila   - 13 pontos
5. Bombonato - 13 pontos
6. Guilherme - 11 pontos
7. Marina    - 8 pontos
8. Caio      - 8 pontos
9. Pedro     - 8 pontos
10. Hílary   - 2 pontos
11. Julia    - 1 ponto
```

O parser bate exato com esses números em maio/2026 — sanity check fundamental.

Totais por ano:
- **2025** (12 meses completos): 1783 eventos
- **2026** (5 meses parciais): 809 eventos
- **Total lifetime**: 2592 eventos

## Decisões que NÃO tomamos (e por quê)

- **Não tentamos parsear o "+1 = N" do híbrido recente**. O ranking numerado embaixo já é o estado final — extrair o `+1 = N` separadamente daria mensagem de dupla contagem.
- **Não tentamos identificar treinos por foto** (timestamps de imagens, OCR, etc.). Os scoreboards já contêm a info; foto vira mídia descartada.
- **Não tentamos inferir o dia exato dentro do salto de contagem**. Se a pessoa pulou de 3 → 5 entre 5/10 e 5/15, a gente espalha uniformemente — não dá pra saber se ela treinou 12 e 14, ou 11 e 15. A flag `dateInferred` honesta isso.
- **Não tentamos pessoa por pessoa um "horário típico de treino"**. Seria sobre-engenharia para nada útil.

## Como evoluir

Se o grupo mudar o formato de pontuação no futuro (a Meta AI atualiza, ou eles voltam pra manual, ou adotam outro bot), o ponto de extensão é `classify.ts`. Adicionar uma nova função `collectXEntries` e plugar no `classify()`. Os outros estágios (reconcile, expand-events) são agnósticos ao formato de entrada — só consomem snapshots normalizados.
