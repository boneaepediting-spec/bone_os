/* Сегодня — дашборд: цифры сверху, следующий ролик, неделя кольцами, план и клиенты. */
import React, { useState } from "react";
import CONFIG from "../config";
import { useStore, useMoney } from "../store";
import { Card, PageHeader, SectionTitle, Badge, NumInput, IconButton, Ring, StatTile, field, useFlash } from "../ui";
import { Icon, IconTile } from "../icons";
import { today, toDay, startOfWeek, addDays, daysFromToday, dueLabel, fmtDay, fmtToday } from "../lib/dates";
import {
  isPublished, isPaid, nextStatus, stepFor, statusPatch, weekFacts, sumByCurrency,
  fmtMoney, newContent, pillarsWith,
} from "../lib/domain";

const WEEK_TONES = { videos: "#EE6FA8", tg_posts: "#3CC6B0", outreach: "#6E8CFF" };
const WEEK_ICONS = { videos: "video", tg_posts: "send", outreach: "chat" };
const WEEK_SHORT = { videos: "Видео", tg_posts: "Посты", outreach: "Лиды" };

export default function Today({ go }) {
  const { data, content: contentApi, projects: projectsApi, setObjectField } = useStore();
  const { content, projects, tgPosts, outreach, weeklyTargets, pillarOverrides } = data;
  const pillars = pillarsWith(pillarOverrides);
  const money = useMoney();

  /* Клиенты: просрочено или срок в ближайшие 3 дня; сдано, но не оплачено */
  const urgent = projects
    .filter((p) => !isPaid(p) && !p.archived && p.deadline && p.status !== "Сдано")
    .map((p) => ({ p, days: daysFromToday(p.deadline) }))
    .filter((x) => x.days !== null && x.days <= 3)
    .sort((a, b) => a.days - b.days);
  const awaiting = projects.filter((p) => !isPaid(p) && !p.archived && p.status === "Сдано");
  const inWork = projects.filter((p) => !isPaid(p) && !p.archived).length;

  /* Контент: просрочено + ближайшие 7 дней + начатое без даты. Идея — ещё не план. */
  const planned = content
    .filter((c) => !isPublished(c) && c.date && c.status !== "Идея")
    .map((c) => ({ c, days: daysFromToday(c.date) }))
    .filter((x) => x.days !== null && x.days <= 6)
    .sort((a, b) => a.days - b.days);
  const undated = content.filter((c) => !isPublished(c) && !c.date && c.status !== "Идея");
  const ideas = content.filter((c) => c.status === "Идея");
  const queue = [...planned.map((x) => x.c), ...undated];
  const nextVideo = queue[0] || null;
  const rest = queue.slice(1);

  const lastPub = content.filter(isPublished).map((c) => c.publishedDate || c.date).filter(Boolean).sort().pop();
  const sinceLast = lastPub ? -daysFromToday(lastPub) : null;

  /* Неделя */
  const weekStart = startOfWeek();
  const facts = weekFacts({ content, tgPosts, outreach }, weekStart, addDays(weekStart, 6));

  const plan = (c) => contentApi.update(c.id, { date: toDay(addDays(new Date(), 1)), status: "Сценарий" });

  return (
    <div className="flex flex-col gap-3 lg:gap-4">
      <PageHeader title="Сегодня" subtitle={fmtToday()} />

      {/* Цифры */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <StatTile
          icon="clock"
          tone={sinceLast === null || sinceLast > 7 ? "#E06B6B" : "#3D9A5C"}
          value={sinceLast === null ? "—" : `${sinceLast} дн`}
          label="с последнего ролика"
          onClick={() => go("content")}
        />
        <StatTile icon="video" tone="#EE6FA8" value={queue.length} label="роликов в работе" onClick={() => go("content")} />
        <StatTile icon="idea" tone="#D9A03B" value={ideas.length} label="идей в запасе" onClick={() => go("content")} />
        <StatTile
          icon="coin"
          tone="#5BC98C"
          value={awaiting.length ? money.fmt(sumByCurrency(awaiting)) : inWork}
          label={awaiting.length ? "ждёт оплаты" : "проектов в работе"}
          onClick={() => go("clients")}
        />
      </div>

      {/* Следующий ролик + неделя */}
      <div className="grid gap-3 lg:gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 flex flex-col gap-3 min-w-0">
          <NextVideo
            c={nextVideo}
            pillar={nextVideo && pillars.find((p) => p.id === nextVideo.pillarId)}
            ideas={ideas}
            onAdvance={(c, next) => contentApi.update(c.id, statusPatch(c, next))}
            onPlan={plan}
            onOpen={() => go("content")}
          />
          <QuickIdea onAdd={(title) => contentApi.add(newContent({ title }))} />
        </div>

        <Card className="p-4 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-[14px] text-ink">
            <Icon name="calendar" size={16} className="text-mute" />Неделя
          </div>
          <div className="grid grid-cols-3 gap-2 flex-1 content-center">
            {CONFIG.weeklyGoals.map((g) => {
              const target = Number(weeklyTargets[g.id]) || 0;
              const actual = facts[g.id] || 0;
              const done = target > 0 && actual >= target;
              return (
                <div key={g.id} className="flex flex-col items-center gap-2">
                  <Ring value={target ? actual / target : 0} tone={WEEK_TONES[g.id]} label={actual} done={done} size={64} />
                  <div className="flex items-center gap-1 text-[12px] text-sub">
                    <Icon name={WEEK_ICONS[g.id]} size={13} />
                    {WEEK_SHORT[g.id]}
                  </div>
                  <div className="num text-[11px] text-mute flex items-center">
                    из
                    <NumInput
                      value={target}
                      onCommit={(v) => setObjectField("weeklyTargets", g.id, Number(v) || 0)}
                      className="w-6 ml-1 bg-transparent text-mute text-center rounded focus:bg-field"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* План + клиенты */}
      {(rest.length > 0 || urgent.length > 0 || awaiting.length > 0) && (
        <div className="grid gap-3 lg:gap-4 lg:grid-cols-2 lg:items-start">
          {rest.length > 0 && (
            <div className="flex flex-col gap-2 min-w-0">
              <SectionTitle icon="list" right={<IconButton icon="chevron" label="Весь план" onClick={() => go("content")} />}>План</SectionTitle>
              <Card className="divide-y divide-white/[0.05]">
                {rest.map((c) => {
                  const days = c.date ? daysFromToday(c.date) : null;
                  const next = nextStatus(c.status);
                  const pillar = pillars.find((p) => p.id === c.pillarId);
                  return (
                    <Row
                      key={c.id}
                      icon="video"
                      tone={pillar?.color || "#9146FF"}
                      title={c.title || "Без названия"}
                      meta={
                        <>
                          <Badge color="#B892F2">{c.status}</Badge>
                          {c.date && <span className={days < 0 ? "text-bad" : days <= 1 ? "text-warn" : "text-mute"}>{days <= 1 ? dueLabel(days) : fmtDay(c.date)}</span>}
                        </>
                      }
                      action={next && {
                        icon: next === "Опубликовано" ? "check" : "arrow",
                        label: next === "Опубликовано" ? "Вышло" : next,
                        tone: next === "Опубликовано" ? "#3D9A5C" : "#9146FF",
                        onClick: () => contentApi.update(c.id, statusPatch(c, next)),
                      }}
                    />
                  );
                })}
              </Card>
            </div>
          )}

          {(urgent.length > 0 || awaiting.length > 0) && (
            <div className="flex flex-col gap-2 min-w-0">
              <SectionTitle icon="clients" right={<IconButton icon="chevron" label="Все клиенты" onClick={() => go("clients")} />}>Клиенты</SectionTitle>
              <Card className="divide-y divide-white/[0.05]">
                {urgent.map(({ p, days }) => (
                  <Row
                    key={p.id}
                    icon="projects"
                    tone={days < 0 ? "#E06B6B" : "#6E8CFF"}
                    title={p.client || "Без имени"}
                    meta={<span className={days < 0 ? "text-bad" : days === 0 ? "text-warn" : "text-sub"}>{p.videoTitle ? `${p.videoTitle} · ` : ""}{dueLabel(days)}</span>}
                    action={{ icon: "check", label: "Сдал", tone: "#6E8CFF", onClick: () => projectsApi.update(p.id, { status: "Сдано" }) }}
                  />
                ))}
                {awaiting.map((p) => (
                  <Row
                    key={p.id}
                    icon="coin"
                    tone="#D9A03B"
                    title={p.client || "Без имени"}
                    meta={<span className="text-warn">{fmtMoney(p.payment, p.currency)} · ждёт оплаты</span>}
                    action={{ icon: "coin", label: "Оплачено", tone: "#3D9A5C", onClick: () => projectsApi.update(p.id, { paid: true, status: "Оплачено", paidDate: today() }) }}
                  />
                ))}
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* Ролик, над которым работаешь сейчас, и одна кнопка, чтобы сдвинуть его дальше */
function NextVideo({ c, pillar, ideas, onAdvance, onPlan, onOpen }) {
  const head = (
    <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-accent2">
      <Icon name="video" size={15} />Следующий ролик
    </div>
  );

  if (!c) {
    return (
      <Card className="p-5 bg-gradient-to-br from-accent/20 to-card border-accent/30 flex flex-col gap-3 flex-1">
        {head}
        <div className="text-[20px] font-medium text-ink">Выбери идею на завтра</div>
        {ideas.length > 0 ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {ideas.slice(0, 4).map((i) => (
              <button
                key={i.id}
                onClick={() => onPlan(i)}
                className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.07] text-left min-w-0"
              >
                <IconTile name="idea" tone="#D9A03B" size={30} />
                <span className="text-[14px] text-ink flex-1 min-w-0 truncate">{i.title}</span>
                <Icon name="plus" size={16} className="text-accent2" />
              </button>
            ))}
          </div>
        ) : (
          <p className="text-[14px] text-sub">Запиши идею ниже.</p>
        )}
      </Card>
    );
  }

  const days = c.date ? daysFromToday(c.date) : null;
  const next = nextStatus(c.status);
  return (
    <Card className="p-5 bg-gradient-to-br from-accent/20 to-card border-accent/30 flex flex-col gap-3 flex-1">
      <div className="flex items-center justify-between gap-2">
        {head}
        {c.date && (
          <span className={`text-[12px] ${days < 0 ? "text-bad" : days <= 1 ? "text-warn" : "text-sub"}`}>
            {days <= 1 ? dueLabel(days) : fmtDay(c.date)}
          </span>
        )}
      </div>
      <button onClick={onOpen} className="text-left flex items-center gap-3 min-w-0">
        <IconTile name="video" tone={pillar?.color || "#9146FF"} size={44} />
        <span className="min-w-0">
          <span className="block text-[20px] font-medium text-ink leading-snug truncate">{c.title || "Без названия"}</span>
          <span className="flex items-center gap-1.5 text-[13px] text-sub mt-0.5">
            <Icon name="arrow" size={14} />{stepFor(c.status)}
          </span>
        </span>
      </button>
      <StageDots status={c.status} />
      {next && (
        <button
          onClick={() => onAdvance(c, next)}
          className={`w-full py-3 rounded-xl font-medium flex items-center justify-center gap-2 ${next === "Опубликовано" ? "bg-ok text-white" : "bg-accent text-white"}`}
        >
          <Icon name={next === "Опубликовано" ? "check" : "arrow"} size={18} />
          {next === "Опубликовано" ? "Вышло" : next}
        </button>
      )}
    </Card>
  );
}

/* Пять стадий ролика полосками — видно, сколько осталось */
function StageDots({ status }) {
  const idx = CONFIG.statuses.findIndex((s) => s.id === status);
  return (
    <div className="flex items-center gap-1.5">
      {CONFIG.statuses.map((s, i) => (
        <div key={s.id} className="flex-1 flex flex-col gap-1 min-w-0">
          <span className="h-1.5 rounded-full" style={{ background: i <= idx ? "#9146FF" : "rgba(255,255,255,0.08)" }} />
          <span className={`text-[10px] truncate ${i === idx ? "text-accent2" : "text-mute"}`}>{s.id}</span>
        </div>
      ))}
    </div>
  );
}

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
        placeholder="Идея для ролика"
        className={field}
      />
      <button onClick={submit} aria-label="Добавить идею" className={`px-3.5 rounded-xl flex-shrink-0 ${flash ? "bg-ok text-white" : "bg-accent text-white"}`}>
        <Icon name={flash ? "check" : "plus"} size={20} stroke={2} />
      </button>
    </div>
  );
}

function Row({ icon, tone, title, meta, action }) {
  return (
    <div className="flex items-center gap-3 px-3.5 py-3">
      <IconTile name={icon} tone={tone} size={34} />
      <div className="flex-1 min-w-0">
        <div className="text-[14px] text-ink font-medium truncate">{title}</div>
        {meta && <div className="text-[12px] mt-0.5 flex items-center gap-1.5 min-w-0 truncate">{meta}</div>}
      </div>
      {action && (
        <button
          onClick={action.onClick}
          aria-label={action.label}
          title={action.label}
          className="h-9 px-2.5 rounded-lg flex items-center gap-1.5 text-[12px] font-medium flex-shrink-0"
          style={{ color: action.tone, background: `${action.tone}1F` }}
        >
          <Icon name={action.icon} size={15} />
          <span className="hidden sm:inline">{action.label}</span>
        </button>
      )}
    </div>
  );
}
