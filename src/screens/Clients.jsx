/* Клиенты: проекты + лиды (аутрич) */
import React, { useState } from "react";
import CONFIG from "../config";
import { useStore, useMoney } from "../store";
import { Icon } from "../icons";
import {
  Card, PageHeader, Chip, Badge, Segmented, Empty, EditableText, DeleteButton, Button, Label, NumInput, AddButton, IconButton, ExtLink,
  field, fieldSm,
} from "../ui";
import { today, daysFromToday, dueLabel } from "../lib/dates";
import {
  isPaid, sumByCurrency, fmtMoney, projectStatusPatch, togglePaidPatch,
} from "../lib/domain";

export default function Clients() {
  const [tab, setTab] = useState("projects");
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Клиенты" />
      <Segmented items={[{ id: "projects", label: "Проекты" }, { id: "leads", label: "Лиды" }]} value={tab} onChange={setTab} />
      {tab === "projects" ? <Projects /> : <Leads />}
    </div>
  );
}

/* ================= Проекты ================= */

const emptyProject = () => ({
  client: "", videoTitle: "", contact: "", region: CONFIG.clientRegions[0], status: CONFIG.clientStatuses[0],
  deadline: "", payment: "", currency: CONFIG.clientCurrencies[0], footageLink: "",
});

function Projects() {
  const { data, projects: api } = useStore();
  const { projects } = data;
  const money = useMoney();
  const [view, setView] = useState("active");
  const [adding, setAdding] = useState(false);
  const [showRates, setShowRates] = useState(false);
  const [openId, setOpenId] = useState(null);

  const active = projects.filter((p) => !p.archived && !isPaid(p));
  const unpaid = projects.filter((p) => !p.archived && !isPaid(p) && p.status === "Сдано");
  const done = projects.filter((p) => p.archived || isPaid(p));

  const lists = { active, unpaid, done, all: projects };
  const shown = [...lists[view]].sort((a, b) => {
    if (view === "done" || view === "all") return (b.paidDate || "").localeCompare(a.paidDate || "");
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return a.deadline.localeCompare(b.deadline);
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        <Card className="p-3.5">
          <Label>В работе</Label>
          <div className="num text-[20px] text-ink mt-1">{active.length}</div>
        </Card>
        <Card className="p-3.5">
          <Label>Ждёт оплаты</Label>
          <div className={`num text-[17px] mt-1 ${unpaid.length ? "text-warn" : "text-mute"}`}>{money.fmt(sumByCurrency(unpaid))}</div>
        </Card>
      </div>

      <div className="flex justify-end items-center gap-2">
        <IconButton icon="coin" label="Прайс" tone={showRates ? "#5BC98C" : undefined} onClick={() => setShowRates((s) => !s)} />
        <AddButton open={adding} label="Новый проект" onClick={() => setAdding((s) => !s)} />
      </div>

      {showRates && (
        <Card className="p-4 flex flex-col animate-rise">
          {CONFIG.rateCard.map((r) => (
            <div key={r.id} className="flex justify-between gap-3 py-2 border-b border-white/[0.05] last:border-0 text-[14px]">
              <span className="text-ink">{r.service}</span>
              <span className="num text-accent2 flex-shrink-0">{fmtMoney(r.price, r.currency)}</span>
            </div>
          ))}
        </Card>
      )}

      {adding && <AddProject onAdd={(p) => { const id = api.add(p); setAdding(false); setView("active"); setOpenId(id); }} />}

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        <Chip active={view === "active"} onClick={() => setView("active")}>В работе {active.length}</Chip>
        <Chip active={view === "unpaid"} color="#D9A03B" onClick={() => setView("unpaid")}>К оплате {unpaid.length}</Chip>
        <Chip active={view === "done"} color="#3D9A5C" onClick={() => setView("done")}>Закрыто {done.length}</Chip>
        <Chip active={view === "all"} onClick={() => setView("all")}>Все {projects.length}</Chip>
      </div>

      <div className="flex flex-col gap-2">
        {shown.map((p) => (
          <ProjectCard key={p.id} p={p} open={openId === p.id} onToggle={() => setOpenId(openId === p.id ? null : p.id)} />
        ))}
        {shown.length > 0 && (
          <div className="flex justify-between px-2 py-2 text-[13px]">
            <span className="text-mute">Итого ({shown.length})</span>
            <span className="num text-ink">{money.fmt(sumByCurrency(shown))}</span>
          </div>
        )}
        {shown.length === 0 && <Empty icon="projects" title="Пусто" />}
      </div>
    </div>
  );
}

function AddProject({ onAdd }) {
  const [f, setF] = useState(emptyProject());
  const submit = () => {
    if (!f.client.trim()) return;
    onAdd({ ...f, client: f.client.trim(), service: f.videoTitle, payment: f.payment === "" ? "" : Number(f.payment), paid: false, archived: false });
  };
  return (
    <Card className="p-4 flex flex-col gap-3 animate-rise">
      <input autoFocus placeholder="Клиент" value={f.client} onChange={(e) => setF({ ...f, client: e.target.value })} className={field} />
      <input placeholder="Что делаем" value={f.videoTitle} onChange={(e) => setF({ ...f, videoTitle: e.target.value })} className={field} />
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <input type="number" inputMode="decimal" placeholder="Сумма" value={f.payment} onChange={(e) => setF({ ...f, payment: e.target.value })} className={`${field} num`} />
        <select value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })} className={`${field} w-24`}>
          {CONFIG.clientCurrencies.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <Label>Дедлайн</Label>
        <input type="date" value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} className={`${field} num`} />
      </div>
      <Button variant="ok" className="py-3" onClick={submit}>Сохранить</Button>
    </Card>
  );
}

function ProjectCard({ p, open, onToggle }) {
  const { projects: api } = useStore();
  const paid = isPaid(p);
  const days = !paid && !p.archived && p.status !== "Сдано" ? daysFromToday(p.deadline) : null;
  const overdue = days !== null && days < 0;

  return (
    <Card className={`overflow-hidden ${overdue ? "border-bad/40" : ""} ${p.archived ? "opacity-60" : ""}`}>
      <div className="flex items-center gap-3 px-4 py-3">
        <button type="button" onClick={onToggle} className="flex-1 min-w-0 text-left">
          <div className="text-[15px] font-medium text-ink truncate">{p.client || "Без имени"}</div>
          <div className="text-[13px] text-mute truncate">{p.videoTitle || p.service || "—"}</div>
          <div className="flex items-center gap-2 mt-1 text-[12px]">
            <span className={`num ${paid ? "text-ok" : "text-ink"}`}>{fmtMoney(p.payment, p.currency)}</span>
            <Badge color={paid ? "#3D9A5C" : p.status === "Сдано" ? "#D9A03B" : "#B892F2"}>{paid ? "Оплачено" : p.status}</Badge>
            {days !== null && <span className={overdue ? "text-bad" : days <= 2 ? "text-warn" : "text-mute"}>{dueLabel(days)}</span>}
          </div>
        </button>
        <button
          type="button"
          onClick={() => api.update(p.id, togglePaidPatch(p))}
          aria-label={paid ? "Оплачено" : "Отметить оплату"}
          title={paid ? "Оплачено" : "Отметить оплату"}
          className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${paid ? "bg-ok text-white" : "bg-white/[0.06] text-sub"}`}
        >
          <Icon name={paid ? "check" : "coin"} size={18} />
        </button>
      </div>

      {open && (
        <div className="px-4 pb-4 pt-2 flex flex-col gap-3 border-t border-white/[0.05] animate-rise">
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <Label>Клиент</Label>
              <EditableText value={p.client} onSave={(v) => api.update(p.id, { client: v })} className="text-[14px] text-ink" placeholder="+ имя" />
            </div>
            <div className="flex flex-col gap-1">
              <Label>Работа</Label>
              <EditableText value={p.videoTitle || p.service} onSave={(v) => api.update(p.id, { videoTitle: v })} className="text-[14px] text-ink" placeholder="+ что делаем" />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Стадия</Label>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {CONFIG.clientStatuses.map((s) => (
                <Chip key={s} active={p.status === s} color={s === "Оплачено" ? "#3D9A5C" : "#9146FF"} onClick={() => api.update(p.id, projectStatusPatch(p, s))}>{s}</Chip>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <Label>Сумма</Label>
              <div className="flex gap-1">
                <NumInput value={p.payment} onCommit={(v) => api.update(p.id, { payment: v })} placeholder="0" className={`${fieldSm} w-full text-ink`} />
                <select value={p.currency || "USD"} onChange={(e) => api.update(p.id, { currency: e.target.value })} className={fieldSm}>
                  {CONFIG.clientCurrencies.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <Label>Дедлайн</Label>
              <input type="date" value={p.deadline || ""} onChange={(e) => api.update(p.id, { deadline: e.target.value })} className={`${fieldSm} num w-full`} />
            </div>
          </div>

          {paid && (
            <div className="flex flex-col gap-1">
              <Label>Дата оплаты</Label>
              <input type="date" value={p.paidDate || ""} onChange={(e) => api.update(p.id, { paidDate: e.target.value })} className={`${fieldSm} num`} />
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <Label>Контакт</Label>
              <EditableText value={p.contact} onSave={(v) => api.update(p.id, { contact: v })} className="text-[13px] text-sub" placeholder="+ контакт" />
            </div>
            <div className="flex flex-col gap-1">
              <Label>Регион</Label>
              <select value={p.region || CONFIG.clientRegions[0]} onChange={(e) => api.update(p.id, { region: e.target.value })} className={fieldSm}>
                {CONFIG.clientRegions.map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <Label>Футаж</Label>
            <div className="flex items-center gap-2">
              <EditableText value={p.footageLink} onSave={(v) => api.update(p.id, { footageLink: v })} className="text-[13px] text-accent2 flex-1 min-w-0" placeholder="+ ссылка на файлы" />
              <ExtLink to={p.footageLink} />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <IconButton icon="archive" label={p.archived ? "Вернуть из архива" : "В архив"} tone={p.archived ? "#D9A03B" : undefined} onClick={() => api.update(p.id, { archived: !p.archived })} />
            <DeleteButton what="проект" onDelete={() => api.remove(p.id)} />
          </div>
        </div>
      )}
    </Card>
  );
}

/* ================= Лиды ================= */

function Leads() {
  const { data, outreach: api, leadToProject, addCategory } = useStore();
  const { outreach, customCategories } = data;
  const niches = [...CONFIG.niches, ...(customCategories.niches || [])];
  const [filter, setFilter] = useState("all");
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState(null);

  const count = (id) => outreach.filter((o) => o.status === id).length;
  const sent = outreach.filter((o) => o.status !== "new").length;
  const answered = count("replied") + count("client");
  const rate = sent ? Math.round((answered / sent) * 100) : 0;

  const shown = filter === "all" ? outreach : outreach.filter((o) => o.status === filter);

  return (
    <div className="flex flex-col gap-3">
      <Card className="p-4">
        <div className="grid grid-cols-5 gap-1 text-center">
          {CONFIG.outreachStatuses.map((s) => (
            <div key={s.id}>
              <div className="num text-[18px]" style={{ color: s.color }}>{count(s.id)}</div>
              <div className="text-[10px] text-mute leading-tight mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>
        {sent > 0 && (
          <div className="flex justify-between text-[13px] mt-3 pt-3 border-t border-white/[0.05]">
            <span className="text-sub">Отвечают</span>
            <span className="num text-ink">{rate}% <span className="text-mute">({answered} из {sent})</span></span>
          </div>
        )}
      </Card>

      <div className="flex justify-end"><AddButton open={adding} label="Новый лид" onClick={() => setAdding((s) => !s)} /></div>

      {adding && (
        <AddLead
          niches={niches}
          onAddNiche={(n) => addCategory("niches", n)}
          onAdd={(lead, asClient) => {
            const id = api.add(asClient ? { ...lead, status: "client", date: today() } : lead);
            if (asClient) leadToProject({ ...lead, id });
            setAdding(false);
          }}
        />
      )}

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        <Chip active={filter === "all"} onClick={() => setFilter("all")}>Все {outreach.length}</Chip>
        {CONFIG.outreachStatuses.map((s) => (
          <Chip key={s.id} active={filter === s.id} color={s.color} onClick={() => setFilter(s.id)}>{s.label} {count(s.id)}</Chip>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        {shown.map((o) => (
          <LeadCard key={o.id} o={o} niches={niches} open={openId === o.id} onToggle={() => setOpenId(openId === o.id ? null : o.id)} />
        ))}
        {shown.length === 0 && <Empty icon="chat" title="Нет лидов" />}
      </div>
    </div>
  );
}

function AddLead({ niches, onAdd, onAddNiche }) {
  const [f, setF] = useState({ name: "", channel: "", niche: niches[0], email: "", note: "" });
  const [asClient, setAsClient] = useState(false);
  const [newNiche, setNewNiche] = useState("");
  const submit = () => {
    if (!f.name.trim()) return;
    onAdd({ ...f, name: f.name.trim(), status: "new", date: "" }, asClient);
  };
  return (
    <Card className="p-4 flex flex-col gap-3 animate-rise">
      <input autoFocus placeholder="Имя или канал" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={field} />
      <input placeholder="Ссылка на канал" value={f.channel} onChange={(e) => setF({ ...f, channel: e.target.value })} className={field} />
      <div className="grid grid-cols-2 gap-2">
        <select value={f.niche} onChange={(e) => setF({ ...f, niche: e.target.value })} className={field}>
          {niches.map((n) => <option key={n}>{n}</option>)}
        </select>
        <input placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={field} />
      </div>
      <div className="flex gap-2">
        <input placeholder="Своя ниша" value={newNiche} onChange={(e) => setNewNiche(e.target.value)} className={`${field} py-2`} />
        <Button variant="ghost" onClick={() => { if (newNiche.trim()) { onAddNiche(newNiche); setF({ ...f, niche: newNiche.trim() }); setNewNiche(""); } }}>+</Button>
      </div>
      <input placeholder="Заметка: что предложил, зацепка" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} className={field} />
      <label className="flex items-center gap-2.5 text-[14px] text-ink cursor-pointer">
        <input type="checkbox" checked={asClient} onChange={(e) => setAsClient(e.target.checked)} className="w-5 h-5 accent-[#3D9A5C]" />
        Уже клиент — сразу создать проект
      </label>
      <Button variant="ok" className="py-3" onClick={submit}>{asClient ? "Добавить клиента и проект" : "Сохранить лид"}</Button>
    </Card>
  );
}

function LeadCard({ o, niches, open, onToggle }) {
  const { outreach: api, leadToProject } = useStore();
  const st = CONFIG.outreachStatuses.find((s) => s.id === o.status) || CONFIG.outreachStatuses[0];
  const projectsCount = Array.isArray(o.projectIds) ? o.projectIds.length : o.projectId ? 1 : 0;

  const setStatus = (id) => {
    const patch = { status: id };
    // Дата фиксирует момент, когда написал — по ней считается недельный план
    if (id !== "new" && !o.date) patch.date = today();
    api.update(o.id, patch);
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3">
        <button type="button" onClick={onToggle} className="flex-1 min-w-0 text-left">
          <div className="text-[15px] font-medium text-ink truncate">{o.name}</div>
          <div className="flex items-center gap-2 mt-1 text-[12px]">
            <Badge color={st.color}>{st.label}</Badge>
            {o.niche && <span className="text-mute">{o.niche}</span>}
            {projectsCount > 0 && <span className="text-ok">проектов: {projectsCount}</span>}
          </div>
        </button>
        {o.status === "new" && (
          <button onClick={() => setStatus("sent")} className="text-[12px] px-2.5 py-2 rounded-lg font-semibold bg-accent/15 text-accent2 flex-shrink-0">Написал</button>
        )}
        {o.status === "sent" && (
          <button onClick={() => setStatus("replied")} className="text-[12px] px-2.5 py-2 rounded-lg font-semibold bg-warn/15 text-warn flex-shrink-0">Ответили</button>
        )}
      </div>

      {open && (
        <div className="px-4 pb-4 pt-2 flex flex-col gap-3 border-t border-white/[0.05] animate-rise">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {CONFIG.outreachStatuses.map((s) => (
              <Chip key={s.id} active={o.status === s.id} color={s.color} onClick={() => setStatus(s.id)}>{s.label}</Chip>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <Label>Ниша</Label>
              <select value={o.niche || niches[0]} onChange={(e) => api.update(o.id, { niche: e.target.value })} className={fieldSm}>
                {niches.map((n) => <option key={n}>{n}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <Label>Когда написал</Label>
              <input type="date" value={o.date || ""} onChange={(e) => api.update(o.id, { date: e.target.value })} className={`${fieldSm} num`} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <Label>Канал</Label>
            <div className="flex items-center gap-2">
              <EditableText value={o.channel} onSave={(v) => api.update(o.id, { channel: v })} className="text-[13px] text-accent2 flex-1 min-w-0" placeholder="+ ссылка" />
              <ExtLink to={o.channel} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <Label>Email</Label>
            <EditableText value={o.email} onSave={(v) => api.update(o.id, { email: v })} className="text-[13px] text-sub" placeholder="+ почта" />
          </div>
          <div className="flex flex-col gap-1">
            <Label>Заметка</Label>
            <EditableText value={o.note} onSave={(v) => api.update(o.id, { note: v })} className="text-[13px] text-sub" placeholder="+ что писал, зацепка" multiline />
          </div>
          <div className="flex items-center justify-between gap-2">
            <Button variant="ok" className="text-[13px]" onClick={() => leadToProject(o)}>
              <span className="flex items-center gap-2"><Icon name="projects" size={16} />{projectsCount ? "Ещё проект" : "Проект"}</span>
            </Button>
            <DeleteButton what="лида" onDelete={() => api.remove(o.id)} />
          </div>
        </div>
      )}
    </Card>
  );
}
