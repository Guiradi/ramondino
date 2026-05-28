import { notFound } from "next/navigation";
import Link from "next/link";
import { StatsCard } from "@/components/StatsCard";
import { PersonMonthlyChart } from "@/components/PersonMonthlyChart";
import { HeatmapCalendar } from "@/components/HeatmapCalendar";
import { WeekdayChart } from "@/components/WeekdayChart";
import { participantBySlug, participants } from "@/lib/data";
import { dayMapsForPerson } from "@/lib/calendar-data";
import {
  WEEKDAY_LABELS,
  bestMonthFor,
  eventsForPerson,
  favoriteWeekday,
  listYears,
  monthKeyLong,
  monthlySeriesForPerson,
  personStreak,
  topLifetime,
  weekdayDistribution,
} from "@/lib/analytics";

export function generateStaticParams() {
  return participants.map((p) => ({ slug: p.slug }));
}

export default function PersonPage({ params }: { params: { slug: string } }) {
  const person = participantBySlug(params.slug);
  if (!person) notFound();

  const series = monthlySeriesForPerson(person.canonical);
  const total = series.reduce((acc, s) => acc + s.count, 0);
  const events = eventsForPerson(person.canonical);
  const streak = personStreak(person.canonical);
  const fav = favoriteWeekday(person.canonical);
  const best = bestMonthFor(person.canonical);
  const yrs = listYears();
  const currentYear = yrs[yrs.length - 1];

  const lifetime = topLifetime(999);
  const rank = lifetime.findIndex(([n]) => n === person.canonical) + 1;
  const totalThisYear = events.filter((e) => e.date.startsWith(currentYear)).length;

  return (
    <>
      <section className="rounded-3xl bg-gradient-to-br from-brasil-azul via-blue-800 to-brasil-verde text-white shadow-podio px-6 md:px-10 py-8 md:py-10">
        <Link href="/" className="text-xs uppercase tracking-widest text-brasil-amarelo font-bold hover:underline">
          ← voltar pra geral
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-3 mt-2">
          <div>
            <h1 className="font-display text-6xl md:text-8xl leading-none">{person.canonical}</h1>
            <div className="mt-3 text-white/80 max-w-xl">
              {person.ghost ? (
                <>👻 Ainda não bateu ponto — fantasma do projeto.</>
              ) : (
                <>
                  Atualmente <strong>{rank}º</strong> no lifetime · {totalThisYear} treinos em {currentYear}
                  {person.whatsappNames.length > 0 && (
                    <span className="opacity-70"> · também conhecido como {person.whatsappNames.join(" / ")}</span>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="font-display text-7xl md:text-9xl text-brasil-amarelo drop-shadow-lg leading-none">
            {total}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard label="Treinos lifetime" value={total} emoji="💪" accent="verde" delay={0} />
        <StatsCard
          label={`Em ${currentYear}`}
          value={totalThisYear}
          caption={`parcial até hoje`}
          emoji="📈"
          accent="amarelo"
          delay={0.1}
        />
        <StatsCard
          label="Maior streak pessoal"
          value={streak.longest}
          caption={`dias seguidos`}
          emoji="⚡"
          accent="azul"
          delay={0.2}
        />
        <StatsCard
          label="Melhor mês"
          value={best?.count ?? 0}
          caption={best ? monthKeyLong(best.monthKey) : ""}
          emoji="🏆"
          accent="verde"
          delay={0.3}
        />
      </section>

      <PersonMonthlyChart data={series} />

      <section className="grid lg:grid-cols-2 gap-4">
        <HeatmapCalendar
          yearOptions={yrs}
          defaultYear={currentYear}
          dayMaps={dayMapsForPerson(person.canonical)}
          label={`treino do(a) ${person.canonical}`}
        />
        <WeekdayChart
          values={weekdayDistribution({ person: person.canonical })}
          caption={fav ? `favorito: ${WEEKDAY_LABELS[fav.idx]}` : ""}
        />
      </section>

      {person.ghost && (
        <section className="rounded-2xl border-2 border-dashed border-zinc-300 bg-white p-8 text-center">
          <div className="text-5xl mb-3">👻</div>
          <p className="text-zinc-500 max-w-md mx-auto">
            {person.canonical} consta na lista mas nunca bateu um ponto sequer. Cobra aí na próxima reunião.
          </p>
        </section>
      )}
    </>
  );
}
