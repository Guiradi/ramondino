import Link from "next/link";
import { StatsCard } from "@/components/StatsCard";
import { PodiumCards } from "@/components/PodiumCards";
import { Leaderboard } from "@/components/Leaderboard";
import { MonthlyChart } from "@/components/MonthlyChart";
import { HeatmapCalendar } from "@/components/HeatmapCalendar";
import { WeekdayChart } from "@/components/WeekdayChart";
import { HallOfFame } from "@/components/HallOfFame";
import { ConfettiOnMount } from "@/components/ConfettiOnMount";
import { participants } from "@/lib/data";
import { dayMapsForAllYears } from "@/lib/calendar-data";
import {
  currentMonthKey,
  grandTotalByYear,
  groupStreak,
  listActivePersons,
  listYears,
  monthKeyLong,
  rankingForMonth,
  todaysEvents,
  topByYear,
  topLifetime,
  weekdayDistribution,
  totalForYear,
} from "@/lib/analytics";

export default function HomePage() {
  const mk = currentMonthKey();
  const ranking = rankingForMonth(mk);
  const podium = ranking.slice(0, 3);
  const fullRanking = ranking.map(([name, count]) => ({ name, count }));

  const yrs = listYears();
  const currentYear = yrs[yrs.length - 1];
  const previousYear = yrs[yrs.length - 2];

  const totals = grandTotalByYear();
  const today = todaysEvents();
  const streak = groupStreak();
  const persons = listActivePersons();

  const top2025 = previousYear ? topByYear(previousYear, 5) : [];
  const topThisYear = topByYear(currentYear, 5);
  const lifetime = topLifetime(5);

  return (
    <>
      <ConfettiOnMount />

      <section className="rounded-3xl bg-gradient-to-br from-brasil-verde via-emerald-600 to-brasil-azul text-white shadow-podio px-6 md:px-10 py-8 md:py-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-[0.3em] text-brasil-amarelo font-bold">
              🇧🇷 Tracker de academia · projeto Ramon Dino
            </div>
            <h1 className="font-display text-5xl md:text-7xl leading-none mt-2">
              {monthKeyLong(mk)} <span className="text-brasil-amarelo">🦍</span>
            </h1>
            <p className="text-white/80 mt-3 max-w-xl">
              17 monstros, {totals[currentYear] ?? 0} treinos no ano, suor verde-amarelo.
              {today.length > 0 && (
                <>
                  {" "}
                  Hoje já bateram ponto: <strong>{today.map((e) => e.person).join(", ")}</strong> 🔥
                </>
              )}
            </p>
          </div>
          <div className="font-display text-7xl md:text-8xl text-brasil-amarelo drop-shadow-lg">
            +{totals[currentYear] ?? 0}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          label={`Total ${previousYear}`}
          value={previousYear ? (totalForYear(previousYear)) : 0}
          caption="Treinos contabilizados em 2025"
          emoji="🏆"
          accent="amarelo"
          delay={0.0}
        />
        <StatsCard
          label={`Total ${currentYear} parcial`}
          value={totalForYear(currentYear)}
          caption="Acumulado até hoje"
          emoji="💪"
          accent="verde"
          delay={0.1}
        />
        <StatsCard
          label="Treinos hoje"
          value={today.length}
          caption={today.length ? today.map((e) => e.person).join(", ") : "Movam-se, frangos!"}
          emoji="🔥"
          accent="azul"
          delay={0.2}
        />
        <StatsCard
          label="Maior streak do grupo"
          value={streak.longest}
          caption={
            streak.longestRange
              ? `${formatBr(streak.longestRange[0])} → ${formatBr(streak.longestRange[1])}`
              : ""
          }
          emoji="⚡"
          accent="verde"
          delay={0.3}
        />
      </section>

      <section>
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="font-display text-3xl md:text-4xl text-brasil-azul">
            🏅 Pódio · {monthKeyLong(mk)}
          </h2>
          <span className="text-xs text-zinc-500 uppercase tracking-widest">top 3 do mês</span>
        </div>
        <PodiumCards entries={podium} />
      </section>

      <section id="ranking" className="grid lg:grid-cols-2 gap-4">
        <Leaderboard
          entries={fullRanking}
          title={`Ranking · ${monthKeyLong(mk)}`}
          caption={`${fullRanking.length} pessoas`}
        />
        <Leaderboard
          entries={topByYear(currentYear, 20).map(([name, count]) => ({ name, count }))}
          title={`Geral ${currentYear}`}
          caption={`acumulado do ano`}
        />
      </section>

      <MonthlyChart persons={persons} />

      <section className="grid lg:grid-cols-2 gap-4">
        <HeatmapCalendar
          yearOptions={yrs}
          defaultYear={currentYear}
          dayMaps={dayMapsForAllYears()}
          label="pessoas treinaram"
        />
        <WeekdayChart values={weekdayDistribution()} caption="lifetime" />
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-3xl md:text-4xl text-brasil-azul">🏛️ Hall da Fama</h2>
          <span className="text-xs text-zinc-500 uppercase tracking-widest">top 5</span>
        </div>
        <HallOfFame
          columns={[
            { title: `Ano ${previousYear ?? "—"}`, entries: top2025, accent: "amarelo" },
            { title: `Ano ${currentYear} parcial`, entries: topThisYear, accent: "verde" },
            { title: `Lifetime`, entries: lifetime, accent: "azul" },
          ]}
        />
      </section>

      <section id="galera">
        <h2 className="font-display text-3xl md:text-4xl text-brasil-azul mb-4">
          💪 Galera do projeto
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {participants.map((p) => {
            const lifetimeCount = topLifetime(999).find(([n]) => n === p.canonical)?.[1] ?? 0;
            return (
              <Link
                key={p.canonical}
                href={`/pessoa/${p.slug}`}
                className="group rounded-2xl bg-white shadow-gym p-4 hover:shadow-podio hover:-translate-y-1 transition-all border-2 border-transparent hover:border-brasil-verde"
              >
                <div className="font-display text-2xl text-brasil-azul truncate">{p.canonical}</div>
                <div className="text-xs uppercase tracking-widest text-zinc-500 mt-1">treinos lifetime</div>
                <div className="font-display text-4xl text-brasil-verde mt-1">{lifetimeCount}</div>
                {p.ghost && (
                  <div className="text-[10px] uppercase tracking-wider text-zinc-400 mt-2">👻 fantasma</div>
                )}
              </Link>
            );
          })}
        </div>
      </section>

    </>
  );
}

function formatBr(ymd: string): string {
  const [y, m, d] = ymd.split("-");
  return `${d}/${m}/${y.slice(2)}`;
}
