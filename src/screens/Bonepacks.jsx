/* Bonepacks — продукты и план. Выручка = продано × цена, считается сама. */
import React, { useState } from "react";
import CONFIG from "../config";
import { useStore } from "../store";
import { Card, PageHeader, Segmented, Empty, EditableText, DeleteButton, Button, Label, NumInput, Progress, AutoTextarea, field, fieldSm } from "../ui";
import { fmtMoney } from "../lib/domain";

export default function Bonepacks() {
  const { data } = useStore();
  const [tab, setTab] = useState("products");
  const revenue = data.packs.reduce((s, p) => s + (Number(p.sold) || 0) * (Number(p.price) || 0), 0);
  const sold = data.packs.reduce((s, p) => s + (Number(p.sold) || 0), 0);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Bonepacks" subtitle={`Продано ${sold} · ${fmtMoney(revenue)}`} />
      <Segmented items={[{ id: "products", label: "Продукты" }, { id: "roadmap", label: "План" }]} value={tab} onChange={setTab} />
      {tab === "products" ? <Products /> : <Roadmap />}
    </div>
  );
}

function Products() {
  const { data, packs: api } = useStore();
  const [name, setName] = useState("");
  const [openId, setOpenId] = useState(null);

  const add = () => {
    if (!name.trim()) return;
    const id = api.add({
      name: name.trim(), status: "dev", price: 0, goalSold: 100, sold: 0, releaseDate: "", version: "1.0",
      categories: [], checklist: [], note: "",
    });
    setName("");
    setOpenId(id);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <input placeholder="Новый продукт" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") add(); }} className={field} />
        <Button onClick={add}>+</Button>
      </div>

      {data.packs.map((p) => {
        const st = CONFIG.packStatuses.find((s) => s.id === p.status) || CONFIG.packStatuses[0];
        const checklist = p.checklist || [];
        const done = checklist.filter((c) => c.done).length;
        const nextTask = checklist.find((c) => !c.done);
        const open = openId === p.id;
        const rev = (Number(p.sold) || 0) * (Number(p.price) || 0);

        return (
          <Card key={p.id} className="overflow-hidden">
            <button type="button" onClick={() => setOpenId(open ? null : p.id)} className="w-full text-left px-4 py-3 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[16px] font-semibold text-ink truncate">{p.name}</span>
                <span className="text-[12px] px-2 py-0.5 rounded-full font-semibold flex-shrink-0" style={{ background: `${st.color}22`, color: st.color }}>{st.label}</span>
              </div>
              {checklist.length > 0 && (
                <>
                  <Progress value={done} max={checklist.length} />
                  <div className="text-[12px] text-mute">
                    {nextTask ? <>Дальше: <span className="text-sub">{nextTask.text}</span></> : "Чек-лист закрыт"} · {done}/{checklist.length}
                  </div>
                </>
              )}
              {(p.sold > 0 || p.status === "live") && (
                <div className="text-[12px] text-sub">Продано <span className="num text-ink">{p.sold || 0}</span> из {p.goalSold || 0} · <span className="num text-ok">{fmtMoney(rev)}</span></div>
              )}
            </button>

            {open && (
              <div className="px-4 pb-4 pt-2 flex flex-col gap-4 border-t border-white/[0.05] animate-rise">
                <EditableText value={p.name} onSave={(v) => api.update(p.id, { name: v || p.name })} className="text-[15px] font-semibold text-ink" />

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <Label>Статус</Label>
                    <select value={p.status} onChange={(e) => api.update(p.id, { status: e.target.value })} className={fieldSm}>
                      {CONFIG.packStatuses.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label>Релиз</Label>
                    <input type="date" value={p.releaseDate || ""} onChange={(e) => api.update(p.id, { releaseDate: e.target.value })} className={`${fieldSm} num`} />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="flex flex-col gap-1">
                    <Label>Цена, $</Label>
                    <NumInput value={p.price} onCommit={(v) => api.update(p.id, { price: Number(v) || 0 })} className={`${fieldSm} w-full text-ink`} />
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label>Продано</Label>
                    <NumInput value={p.sold} onCommit={(v) => api.update(p.id, { sold: Number(v) || 0 })} className={`${fieldSm} w-full text-ink`} />
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label>Цель</Label>
                    <NumInput value={p.goalSold} onCommit={(v) => api.update(p.id, { goalSold: Number(v) || 0 })} className={`${fieldSm} w-full text-ink`} />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label>Чек-лист запуска</Label>
                  {checklist.map((c, i) => (
                    <div key={i} className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => api.update(p.id, { checklist: checklist.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) })}
                        className={`w-5 h-5 rounded-md flex items-center justify-center text-[11px] flex-shrink-0 border ${c.done ? "bg-ok border-ok text-white" : "border-mute"}`}
                      >
                        {c.done ? "✓" : ""}
                      </button>
                      <span className={`text-[14px] flex-1 ${c.done ? "text-mute line-through" : "text-ink"}`}>{c.text}</span>
                      <button onClick={() => api.update(p.id, { checklist: checklist.filter((_, j) => j !== i) })} className="text-mute text-[12px] px-1">✕</button>
                    </div>
                  ))}
                  <QuickAdd placeholder="+ пункт" onAdd={(text) => api.update(p.id, { checklist: [...checklist, { text, done: false }] })} />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label>Что внутри</Label>
                  <div className="flex gap-1.5 flex-wrap">
                    {(p.categories || []).map((c, i) => (
                      <span key={i} className="flex items-center gap-1.5 text-[12px] px-2.5 py-1 rounded-full bg-white/[0.06] text-sub">
                        {c}
                        <button onClick={() => api.update(p.id, { categories: p.categories.filter((_, j) => j !== i) })} className="text-mute">✕</button>
                      </span>
                    ))}
                  </div>
                  <QuickAdd placeholder="+ категория" onAdd={(text) => api.update(p.id, { categories: [...(p.categories || []), text] })} />
                </div>

                <div className="flex flex-col gap-1">
                  <Label>Заметка / оффер</Label>
                  <AutoTextarea value={p.note} onSave={(v) => api.update(p.id, { note: v })} rows={3} placeholder="Оффер, ссылки, мысли" />
                </div>

                <div className="flex justify-end">
                  <DeleteButton what="продукт" onDelete={() => api.remove(p.id)} />
                </div>
              </div>
            )}
          </Card>
        );
      })}
      {data.packs.length === 0 && <Empty icon="📦" title="Нет продуктов" hint="Добавь первый — распишешь его по шагам." />}
    </div>
  );
}

function Roadmap() {
  const { data, roadmap: api } = useStore();
  return (
    <div className="flex flex-col gap-3">
      {CONFIG.roadmapColumns.map((col) => {
        const items = data.packsRoadmap.filter((i) => i.column === col.id);
        return (
          <Card key={col.id} className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full" style={{ background: col.color }} />
              <span className="text-[15px] font-semibold text-ink">{col.label}</span>
              <span className="num text-[12px] text-mute">{items.length}</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {items.map((it) => (
                <div key={it.id} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-field">
                  <EditableText value={it.text} onSave={(v) => api.update(it.id, { text: v || it.text })} className="text-[14px] text-ink flex-1 min-w-0" />
                  <select value={it.column} onChange={(e) => api.update(it.id, { column: e.target.value })} className="text-[12px] bg-transparent text-mute outline-none">
                    {CONFIG.roadmapColumns.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                  <DeleteButton what="пункт" onDelete={() => api.remove(it.id)} />
                </div>
              ))}
            </div>
            <QuickAdd placeholder="+ задача" onAdd={(text) => api.add({ text, column: col.id })} />
          </Card>
        );
      })}
    </div>
  );
}

function QuickAdd({ onAdd, placeholder }) {
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim()) return;
    onAdd(text.trim());
    setText("");
  };
  return (
    <div className="flex gap-2 mt-1.5">
      <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") submit(); }} placeholder={placeholder} className={`${fieldSm} flex-1 text-ink`} />
      <button onClick={submit} className="px-3 rounded-lg text-[13px] bg-accent/15 text-accent2">+</button>
    </div>
  );
}
