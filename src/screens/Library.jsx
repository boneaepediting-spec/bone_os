/* Библиотека: референсы (приёмы, которые хочешь повторить) + ресурсы (софт, конспекты, материалы) */
import React, { useMemo, useState } from "react";
import CONFIG from "../config";
import { useStore } from "../store";
import { Card, PageHeader, Chip, Badge, Segmented, Empty, EditableText, DeleteButton, Button, AutoTextarea, field, fieldSm, href, useFlash, AddButton, ExtLink } from "../ui";
import { Icon } from "../icons";
import { newContent } from "../lib/domain";

export default function Library() {
  const [tab, setTab] = useState("refs");
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Библиотека" />
      <Segmented items={[{ id: "refs", label: "Референсы" }, { id: "resources", label: "Ресурсы" }]} value={tab} onChange={setTab} />
      {tab === "refs" ? <References /> : <Resources />}
    </div>
  );
}

/* ================= Референсы ================= */

function References() {
  const { data, inspiration: api } = useStore();
  const [filter, setFilter] = useState("all");
  const [adding, setAdding] = useState(false);
  const tagOf = (id) => CONFIG.inspirationTags.find((t) => t.id === id);

  const shown = filter === "all" ? data.inspiration : data.inspiration.filter((i) => (i.tags || []).includes(filter));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end"><AddButton open={adding} label="Новый референс" onClick={() => setAdding((s) => !s)} /></div>
      {adding && <AddReference onAdd={(item) => { api.add(item); setAdding(false); }} />}

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        <Chip active={filter === "all"} onClick={() => setFilter("all")}>Все {data.inspiration.length}</Chip>
        {CONFIG.inspirationTags.map((t) => {
          const n = data.inspiration.filter((i) => (i.tags || []).includes(t.id)).length;
          if (!n) return null;
          return <Chip key={t.id} active={filter === t.id} color={t.color} onClick={() => setFilter(t.id)}>{t.label} {n}</Chip>;
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {shown.map((i) => (
          <Card key={i.id} className="p-4 flex flex-col gap-2">
            <div className="flex items-start gap-2">
              <EditableText value={i.title} onSave={(v) => api.update(i.id, { title: v || i.title })} className="text-[15px] font-medium text-ink flex-1" />
              <DeleteButton what="референс" onDelete={() => api.remove(i.id)} />
            </div>
            {(i.tags || []).length > 0 && (
              <div className="flex gap-1.5 flex-wrap">
                {i.tags.map((tid) => { const t = tagOf(tid); return t ? <Badge key={tid} color={t.color}>{t.label}</Badge> : null; })}
              </div>
            )}
            <EditableText value={i.note} onSave={(v) => api.update(i.id, { note: v })} className="text-[13px] text-sub" placeholder="+ как это сделано" multiline />
            {i.link && (
              <a href={href(i.link)} target="_blank" rel="noreferrer" className="text-[13px] text-accent2 truncate">
                {i.link.replace(/^https?:\/\//, "")}
              </a>
            )}
            <ToIdea item={i} />
          </Card>
        ))}
      </div>
      {shown.length === 0 && <Empty icon="sparkle" title="Пусто" />}
    </div>
  );
}

/* Референс → идея в Контенте (раньше уходила в скрытый список и терялась) */
function ToIdea({ item }) {
  const { content } = useStore();
  const [flash, fire] = useFlash();
  return (
    <button
      type="button"
      onClick={() => {
        content.add(newContent({ title: item.title, hook: item.note || "", sourceLink: item.link || "" }));
        fire();
      }}
      className={`text-[13px] py-2 rounded-lg ${flash ? "bg-ok/20 text-ok" : "bg-accent/10 text-accent2"}`}
    >
      <span className="flex items-center justify-center gap-2"><Icon name={flash ? "check" : "idea"} size={16} />{flash ? "Добавлено" : "В идеи"}</span>
    </button>
  );
}

function AddReference({ onAdd }) {
  const [f, setF] = useState({ title: "", link: "", tags: [], note: "" });
  const toggle = (id) => setF((s) => ({ ...s, tags: s.tags.includes(id) ? s.tags.filter((x) => x !== id) : [...s.tags, id] }));
  return (
    <Card className="p-4 flex flex-col gap-3 animate-rise">
      <input autoFocus placeholder="Что за приём" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={field} />
      <input placeholder="Ссылка с таймкодом" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} className={field} />
      <div className="flex gap-1.5 flex-wrap">
        {CONFIG.inspirationTags.map((t) => (
          <Chip key={t.id} active={f.tags.includes(t.id)} color={t.color} onClick={() => toggle(t.id)}>{t.label}</Chip>
        ))}
      </div>
      <input placeholder="Как сделано / что цепляет" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} className={field} />
      <Button variant="ok" className="py-3" onClick={() => { if (f.title.trim()) onAdd({ ...f, title: f.title.trim() }); }}>Сохранить</Button>
    </Card>
  );
}

/* ================= Ресурсы ================= */

function guessCategory(text) {
  if (!text || text.trim().length < 10) return null;
  const lower = text.toLowerCase();
  return CONFIG.categoryHints.find((h) => h.words.some((w) => lower.includes(w)))?.category || null;
}

function Resources() {
  const { data, resources: api, addCategory, removeCategory } = useStore();
  const customTypes = data.customCategories.resourceTypes || [];
  const allTypes = [...CONFIG.resourceTypes, ...customTypes.filter((t) => !CONFIG.resourceTypes.includes(t))];
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [manage, setManage] = useState(false);
  const [newCat, setNewCat] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = data.resources.filter((r) => {
    if (type !== "all" && r.type !== type) return false;
    if (!q) return true;
    return (r.name || "").toLowerCase().includes(q) || (r.note || "").toLowerCase().includes(q);
  });

  // Категории, в которых что-то есть — только они в фильтре
  const usedTypes = useMemo(() => {
    const counts = {};
    data.resources.forEach((r) => { counts[r.type || "Другое"] = (counts[r.type || "Другое"] || 0) + 1; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [data.resources]);

  const grouped = useMemo(() => {
    const map = {};
    filtered.forEach((r) => { (map[r.type || "Другое"] = map[r.type || "Другое"] || []).push(r); });
    return Object.entries(map).sort((a, b) => b[1].length - a[1].length);
  }, [filtered]);

  return (
    <div className="flex flex-col gap-3">
      <input placeholder="Поиск по названию и тексту…" value={query} onChange={(e) => setQuery(e.target.value)} className={field} />
      <div className="flex justify-end -mt-1"><AddButton open={adding} label="Новый ресурс" onClick={() => setAdding((s) => !s)} /></div>

      {adding && (
        <AddResource
          types={allTypes}
          onAdd={(r) => {
            if (!allTypes.includes(r.type)) addCategory("resourceTypes", r.type);
            api.add(r);
            setAdding(false);
          }}
        />
      )}

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        <Chip active={type === "all"} onClick={() => setType("all")}>Всё {data.resources.length}</Chip>
        {usedTypes.map(([t, n]) => (
          <Chip key={t} active={type === t} onClick={() => setType(t)}>{t} {n}</Chip>
        ))}
        <Chip onClick={() => setManage((s) => !s)} aria-label="Категории"><Icon name="settings" size={15} /></Chip>
      </div>

      {manage && (
        <Card className="p-4 flex flex-col gap-3 animate-rise">
          <div className="text-[14px] font-medium text-ink">Свои категории</div>
          <div className="flex gap-2">
            <input placeholder="Новая категория" value={newCat} onChange={(e) => setNewCat(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { addCategory("resourceTypes", newCat); setNewCat(""); } }} className={field} />
            <Button onClick={() => { addCategory("resourceTypes", newCat); setNewCat(""); }}>+</Button>
          </div>
          {customTypes.length > 0 && (
            <div className="flex gap-1.5 flex-wrap">
              {customTypes.map((c) => (
                <span key={c} className="flex items-center gap-1.5 text-[12px] px-2.5 py-1 rounded-full bg-accent/15 text-accent2">
                  {c}
                  <button onClick={() => removeCategory("resourceTypes", c)} className="text-mute">✕</button>
                </span>
              ))}
            </div>
          )}
        </Card>
      )}

      <div className="flex flex-col gap-2.5">
        {grouped.map(([cat, items]) => (
          <Card key={cat} className="overflow-hidden">
            <div className="px-4 py-2.5 flex items-center justify-between bg-white/[0.02]">
              <span className="text-[13px] font-semibold text-sub">{cat}</span>
              <span className="num text-[12px] text-mute">{items.length}</span>
            </div>
            {items.map((r) => {
              const open = openId === r.id;
              return (
                <div key={r.id} className="border-t border-white/[0.04]">
                  <div className="flex items-center gap-2 pl-4 pr-2 py-2">
                    <button type="button" onClick={() => setOpenId(open ? null : r.id)} className="flex-1 min-w-0 text-left flex items-center gap-2">
                      <span className={`text-[14px] truncate ${open ? "text-accent2" : "text-ink"}`}>{r.name}</span>
                      {r.link && <span className="text-[11px] text-mute">🔗</span>}
                    </button>
                    <DeleteButton what="ресурс" onDelete={() => api.remove(r.id)} />
                  </div>
                  {open && (
                    <div className="px-4 pb-4 flex flex-col gap-2.5 animate-rise">
                      <EditableText value={r.name} onSave={(v) => api.update(r.id, { name: v || r.name })} className="text-[15px] font-semibold text-ink" />
                      <AutoTextarea value={r.note} onSave={(v) => api.update(r.id, { note: v })} placeholder="Конспект, заметки" />
                      <div className="flex items-center gap-2 flex-wrap">
                        <select value={r.type} onChange={(e) => api.update(r.id, { type: e.target.value })} className={fieldSm}>
                          {allTypes.map((t) => <option key={t}>{t}</option>)}
                        </select>
                        <EditableText value={r.link} onSave={(v) => api.update(r.id, { link: v })} className="text-[13px] text-accent2 flex-1 min-w-0" placeholder="+ ссылка" />
                        <ExtLink to={r.link} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </Card>
        ))}
        {filtered.length === 0 && (
          <Empty icon="book" title={q ? "Ничего не нашлось" : "Пусто"} />
        )}
      </div>
    </div>
  );
}

function AddResource({ types, onAdd }) {
  const [f, setF] = useState({ name: "", note: "", type: "Другое", link: "" });
  const [touchedType, setTouchedType] = useState(false);
  const guess = guessCategory(`${f.name} ${f.note}`);

  // Пока категорию не выбрали руками — подставляем угаданную
  const type = touchedType ? f.type : guess || f.type;

  const submit = () => {
    if (!f.name.trim() && !f.note.trim()) return;
    const name = f.name.trim() || f.note.trim().split("\n")[0].slice(0, 60);
    onAdd({ ...f, name, type });
  };

  return (
    <Card className="p-4 flex flex-col gap-3 animate-rise">
      <input autoFocus placeholder="Название" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={field} />
      <textarea placeholder="Конспект или заметка (необязательно)" rows={4} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} className={`${field} leading-relaxed resize-y`} />
      <div className="grid grid-cols-2 gap-2">
        <select value={type} onChange={(e) => { setTouchedType(true); setF({ ...f, type: e.target.value }); }} className={field}>
          {(types.includes(type) ? types : [...types, type]).map((t) => <option key={t}>{t}</option>)}
        </select>
        <input placeholder="Ссылка" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} className={field} />
      </div>
      {!touchedType && guess && <p className="text-[12px] text-accent2 -mt-1">Категория подобрана по тексту: {guess}</p>}
      <Button variant="ok" className="py-3" onClick={submit}>Сохранить</Button>
    </Card>
  );
}
