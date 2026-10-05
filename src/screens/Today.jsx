/* Сегодня — только то, что требует действия. Всё считается из данных. */
import React, { useState } from "react";
import CONFIG from "../config";
import { useStore, useMoney } from "../store";
import { Card, PageHeader, SectionTitle, Badge, Progress, NumInput, BoneIcon, field, useFlash } from "../ui";
import { today, toDay, startOfWeek, addDays, daysFromToday, dueLabel, fmtDay, fmtToday } from "../lib/dates";
import {
  isPublished, isPaid, nextStatus, stepFor, statusPatch, weekFacts, sumByCurrency,
  fmtMoney, newContent, pillarsWith,
} from "../lib/domain";

export default function Today({ go }) {
  const { data, content: contentApi, projects: projectsApi, setObjectField } = useStore();
  const { content, projects, tgPosts, outreach, weeklyTargets, pillarOverrides } = data;
  const pillars = pillarsWith(pillarOverrides);
  const money = useMoney();

  /* Клиенты: просрочено или срок в ближайшие 3 дня */
  const urgent = projects
    .filter((p) => !isPaid(p) && !p.archived && p.deadline && p.status !== "Сдано")
    .map((p) => ({ p, days: daysFromToday(p.deadline) }))
    .filter((x) => x.days !== null && x.days <= 3)
    .sort((a, b) => a.days - b.days);

  /* Сдано, но деньги не пришли */
  const awaiting = projects.filter((p) => !isPaid(p) && !p.archived && p.status === "Сдано");

  /* Контент: просрочено + ближайшие 7 дней + начатое без даты */
  const planned = content
    .filter((c) => !isPublished(c) && c.date)
    .map((c) => ({ c, days: daysFromToday(c.date) }))
    .filter((x) => x.days !== null && x.days <= 6)
    .sort((a, b) => a.days - b.days);
  const undated = content.filter((c) => !isPublished(c) && !c.date && c.status !== "Идея");
  const ideas = content.filter((c) => c.status === "Идея" && !c.date);

  /* Неделя */
  const weekStart = startOfWeek();
  const facts = weekFacts({ content, tgPosts, outreach }, weekStart, addDays(weekStart, 6));

  const nothingBurning = urgent.length === 0 && awaiting.length === 0 && planned.length === 0 && undated.length === 0;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Сегодня"
        subtitle={fmtToday()}
        action={<BoneIcon size={34} />}
      />

      <QuickIdea onAdd={(title) => contentApi.add(newContent({ title }))} />

      {/* Клиенты */}
      {(urgent.length > 0 || awaiting.length > 0) && (
        <>
          <SectionTitle right={<button onClick={() => go("clients")} className="text-[13px] text-accent2">Все →</button>}>
            Клиенты
          </SectionTitle>
          <Card className="divide-y divide-white/[0.05]">
            {urgent.map(({ p, days }) => (
              <Row
                key={p.id}
                title={p.client || "Без имени"}
                sub={p.videoTitle || p.service}
                meta={<span className={days < 0 ? "text-bad" : days === 0 ? "text-warn" : "text-sub"}>{dueLabel(days)}</span>}
                action={{ label: "Сдал", onClick: () => projectsApi.update(p.id, { status: "Сдано" }) }}
              />
            ))}
            {awaiting.map((p) => (
              <Row
                key={p.id}
                title={p.client || "Без имени"}
                sub={`ждёт оплаты · ${fmtMoney(p.payment, p.currency)}`}
                meta={<span className="text-warn">напомнить</span>}
                action={{
                  label: "Оплачено",
                  tone: "ok",
                  onClick: () => projectsApi.update(p.id, { paid: true, status: "Оплачено", paidDate: today() }),
                }}
              />
            ))}
          </Card>
          {awaiting.length > 1 && (
            <p className="text-[12px] text-mute px-1 -mt-2">Всего ждёшь: {money.fmt(sumByCurrency(awaiting))}</p>
          )}
        </>
      )}

      {/* Контент */}
      {(planned.length > 0 || undated.length > 0) && (
        <>
          <SectionTitle right={<button onClick={() => go("content")} className="text-[13px] text-accent2">План →</button>}>
            Контент
          </SectionTitle>
          <Card className="divide-y divide-white/[0.05]">
            {[...planned.map((x) => x.c), ...undated].map((c) => {
              const days = c.date ? daysFromToday(c.date) : null;
              const next = nextStatus(c.status);
              const pillar = pillars.find((p) => p.id === c.pillarId);
              return (
                <Row
                  key={c.id}
                  dot={pillar?.color}
                  title={c.title || "Без названия"}
                  sub={stepFor(c.status)}
                  meta={
                    <span className="flex items-center gap-1.5">
                      <Badge color="#B892F2">{c.status}</Badge>
                      {c.date && (
                        <span className={days < 0 ? "text-bad" : days === 0 ? "text-warn" : "text-mute"}>
                          {days < 0 ? dueLabel(days) : days <= 1 ? dueLabel(days) : fmtDay(c.date)}
                        </span>
                      )}
                    </span>
                  }
                  action={next && {
                    label: next === "Опубликовано" ? "Вышло" : `→ ${next}`,
                    tone: next === "Опубликовано" ? "ok" : "accent",
                    onClick: () => contentApi.update(c.id, statusPatch(c, next)),
                  }}
                />
              );
            })}
          </Card>
        </>
      )}

      {nothingBurning && (
        <Card className="p-5 bg-gradient-to-br from-accent/15 to-card border-accent/30">
          <div className="text-[17px] font-semibold text-ink">Ничего не горит</div>
          <p className="text-[14px] text-sub mt-1 leading-relaxed">
            {ideas.length > 0
              ? `Идей в запасе: ${ideas.length}. Возьми одну и поставь дату — она появится здесь.`
              : "Запиши идею выше — потом поставишь ей дату."}
          </p>
          {ideas.length > 0 && (
            <div className="flex flex-col gap-2 mt-3">
              {ideas.slice(0, 3).map((c) => (
                <div key={c.id} className="flex items-center gap-2">
                  <span className="text-[14px] text-ink flex-1 min-w-0 truncate">{c.title}</span>
                  <button
                    onClick={() => contentApi.update(c.id, { date: toTomorrow(), status: "Сценарий" })}
                    className="text-[12px] px-2.5 py-1.5 rounded-lg bg-white/[0.06] text-accent2 flex-shrink-0"
                  >
                    на завтра
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Недельный ритм */}
      <SectionTitle right={<span className="text-[12px] text-mute">считается сам</span>}>Эта неделя</SectionTitle>
      <Card className="p-4 flex flex-col gap-3.5">
        {CONFIG.weeklyGoals.map((g) => {
          const target = Number(weeklyTargets[g.id]) || 0;
          const actual = facts[g.id] || 0;
          const done = target > 0 && actual >= target;
          return (
            <div key={g.id} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[14px]">
                <span className={done ? "text-ok" : "text-ink"}>{done ? "✓ " : ""}{g.label}</span>
                <span className="num flex items-center gap-1 text-sub">
                  <span className={done ? "text-ok" : "text-ink"}>{actual}</span>
                  <span>/</span>
                  <NumInput
                    value={target}
                    onCommit={(v) => setObjectField("weeklyTargets", g.id, Number(v) || 0)}
                    className="w-8 bg-transparent text-sub rounded focus:bg-field"
                  />
                </span>
              </div>
              <Progress value={actual} max={target} color={done ? "#3D9A5C" : "#9146FF"} />
            </div>
          );
        })}
      </Card>
    </div>
  );
}

const toTomorrow = () => toDay(addDays(new Date(), 1));

function QuickIdea({ onAdd }) {
  const [text, setText] = useState("");
  const [flash, fire] = useFlash();
  const submit = () => {
    const v = text.trim();
    if (!v) return;
    onAdd(v);
    setText("");
    fire();
  };
  return (
    <div className="flex gap-2">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
        placeholder="Идея для ролика — запиши и забудь"
        className={field}
      />
      <button onClick={submit} className={`px-4 rounded-xl font-semibold flex-shrink-0 ${flash ? "bg-ok text-white" : "bg-accent text-white"}`}>
        {flash ? "✓" : "+"}
      </button>
    </div>
  );
}

function Row({ dot, title, sub, meta, action }) {
  const tones = {
    accent: "bg-accent/15 text-accent2",
    ok: "bg-ok/20 text-ok",
  };
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      {dot && <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: dot }} />}
      <div className="flex-1 min-w-0">
        <div className="text-[15px] text-ink font-medium truncate">{title}</div>
        {sub && <div className="text-[13px] text-mute truncate">{sub}</div>}
        {meta && <div className="text-[12px] mt-1">{meta}</div>}
      </div>
      {action && (
        <button
          onClick={action.onClick}
          className={`text-[13px] px-3 py-2 rounded-lg font-semibold flex-shrink-0 ${tones[action.tone || "accent"]}`}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
