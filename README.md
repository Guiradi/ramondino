# 🇧🇷 Projeto Ramon Dino — Tracker de Academia

Dashboard que transforma o histórico de mensagens do grupo de WhatsApp **"Projeto RAMON DINO"** (onde a galera marca presença na academia desde janeiro de 2025) em dados estruturados — quem treinou em que dia — e os exibe num dashboard verde-amarelo cheio de gráficos, rankings e estatísticas.

## ✨ Como funciona

O grupo registra treinos atualizando um scoreboard mensal acumulado em texto. O formato evoluiu ao longo do tempo (manual → bot **Meta AI**), com divergências entre publicadores, posts retroativos e atualizações erradas. Um parser em TypeScript:

1. Tokeniza o `.txt` exportado do WhatsApp em mensagens
2. Classifica cada mensagem como `system / text / scoreboard_manual / scoreboard_metaai`
3. Normaliza apelidos (Dedos → Hektor, Placa → Takata, Mon Coeur → Hílary, …)
4. Reconcilia divergências pegando o **máximo monotônico** por (mês, pessoa)
5. Identifica e separa posts retroativos
6. Distribui eventos individuais entre snapshots para evitar picos artificiais
7. Gera 7 JSONs em `dashboard/data/` consumidos pelo Next.js

O dashboard usa **Next.js 14 + Recharts + Framer Motion + Tailwind**, sem backend — tudo estático.

## 📊 O que o dashboard mostra

- **Visão geral (`/`)**: KPIs animados (total do ano, hoje, maior streak), pódio do mês atual, ranking completo, ranking anual, evolução mensal por pessoa, calendário heatmap, dias da semana, Hall da Fama (3 colunas: ano anterior, ano atual, lifetime), galera do projeto com links para perfis.
- **Perfil individual (`/pessoa/[slug]`)**: KPIs pessoais, linha do tempo mensal, calendário heatmap pessoal, dias da semana com favorito.

## 🚀 Rodando localmente

```bash
cd dashboard
npm install
npm run dev
```

Abre em <http://localhost:3000>.

## 🔄 Atualizando os dados

Veja o guia completo em **[docs/UPDATING.md](./docs/UPDATING.md)**. Resumo:

1. Exporte a conversa do grupo no WhatsApp **sem mídia**
2. Substitua `dashboard/source/chat.txt` pela versão nova
3. Rode `npm run parse` dentro de `dashboard/`
4. Comite `dashboard/source/chat.txt` + `dashboard/data/` e faça `git push`
5. Vercel detecta o push e faz o deploy automático em ~1 minuto

O parser tem cache SHA-256 — se o `.txt` não mudou, pula o reparse.

## 🧠 Como o parser funciona

Detalhes técnicos, decisões de design e gotchas em **[docs/SOBRE_O_PARSER.md](./docs/SOBRE_O_PARSER.md)**.

## 🧱 Arquitetura

```
ramondino/
├── dashboard/
│   ├── source/chat.txt                   # export do WhatsApp (entrada)
│   ├── data/*.json                       # saída do parser (commitada)
│   ├── scripts/
│   │   ├── parse-chat.ts                 # orquestrador
│   │   └── lib/{tokenize,classify,normalize,reconcile,expand-events}.ts
│   └── src/
│       ├── app/                          # páginas Next (App Router)
│       ├── components/                   # StatsCard, Leaderboard, HeatmapCalendar, …
│       └── lib/{data,analytics,calendar-data}.ts
└── README.md
```

## 🏗️ Stack

- Next.js 14 (App Router) · React 18 · TypeScript
- Tailwind CSS · Framer Motion · Recharts · canvas-confetti · date-fns
- `tsx` para rodar o parser sem build separado

## 📦 Deploy

Hospedado na **Vercel** em <https://ramondino.vercel.app>. Push pra `main` dispara build automático. Root directory na Vercel: `dashboard/`.

## 📚 Docs

- [docs/UPDATING.md](./docs/UPDATING.md) — exportar do WhatsApp e atualizar os dados
- [docs/SOBRE_O_PARSER.md](./docs/SOBRE_O_PARSER.md) — como o parser funciona, gotchas e decisões de design
