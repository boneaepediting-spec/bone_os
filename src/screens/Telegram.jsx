/* Telegram: пишешь пост здесь, копируешь в канал. Охват вручную больше не вводится. */
import React, { useState } from "react";
import CONFIG from "../config";
import { useStore } from "../store";
import { Card, PageHeader, Chip, Empty, EditableText, DeleteButton, Button, AutoTextarea, field, fieldSm, AddButton } from "../ui";
import { Icon } from "../icons";
import { today, fmtDay } from "../lib/dates";

export default function Telegram() {
  const { data, tgPosts: api, addCategory, removeCategory } = useStore();
  const { tgPosts, customCategories } = data;
  const [filter, setFilter] = useState("all");
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [manageTags, setManageTags] = useState(false);
  const [newTag, setNewTag] = useState("");

  const custom = (customCategories.tgTags || []).map((label, i) => ({
    id: label, label, color: CONFIG.tagColors[i % CONFIG.tagColors.length], custom: true,
  }));
  const tags = [...CONFIG.tgTags, ...custom];
  const tagOf = (id) => tags.find((t) => t.id === id);

  const shown = (filter === "all" ? tgPosts : tgPosts.filter((p) => p.tagId === filter))
    .slice()
    .sort((a, b) => {
      // Черновики сверху, потом опубликованное по дате
      const da = a.status === "Опубликовано", db = b.status === "Опубликовано";
      if (da !== db) return da ? 1 : -1;
      return (b.date || "").localeCompare(a.date || "");
    });

  const drafts = tgPosts.filter((p) => p.status !== "Опубликовано").length;
  const published = tgPosts.length - drafts;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Telegram"
        subtitle={`${published} опубликовано · ${drafts} в черновиках`}
        action={<AddButton open={adding} label="Новый пост" onClick={() => setAdding((s) => !s)} />}
      />

      {adding && (
        <AddPost
          tags={tags}
          onAdd={(post) => { const id = api.add(post); setAdding(false); setOpenId(id); }}
        />
      )}

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        <Chip active={filter === "all"} onClick={() => setFilter("all")}>Все {tgPosts.length}</Chip>
        {tags.map((t) => {
          const n = tgPosts.filter((p) => p.tagId === t.id).length;
          if (!n && filter !== t.id) return null;
          return <Chip key={t.id} active={filter === t.id} color={t.color} onClick={() => setFilter(t.id)}>{t.label} {n}</Chip>;
        })}
        <Chip onClick={() => setManageTags((s) => !s)} aria-label="Рубрики"><Icon name="settings" size={15} /></Chip>
      </div>

      {manageTags && (
        <Card className="p-4 flex flex-col gap-3 animate-rise">
          <div className="text-[14px] font-medium text-ink">Свои рубрики</div>
          <div className="flex gap-2">
            <input
              placeholder="Например: Анонс"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { addCategory("tgTags", newTag); setNewTag(""); } }}
              className={field}
            />
            <Button onClick={() => { addCategory("tgTags", newTag); setNewTag(""); }}>+</Button>
          </div>
          {custom.length > 0 && (
            <div className="flex gap-1.5 flex-wrap">
              {custom.map((t) => (
                <span key={t.id} className="flex items-center gap-1.5 text-[12px] px-2.5 py-1 rounded-full" style={{ background: `${t.color}22`, color: t.color }}>
                  {t.label}
                  <button onClick={() => removeCategory("tgTags", t.label)} className="text-mute">✕</button>
                </span>
              ))}
            </div>
          )}
        </Card>
      )}

      <div className="flex flex-col gap-2">
        {shown.map((p) => {
          const tag = tagOf(p.tagId);
          const open = openId === p.id;
          const isPub = p.status === "Опубликовано";
          return (
            <Card key={p.id} className="overflow-hidden">
              <div className="flex items-center gap-3 px-4 py-3">
                <button type="button" onClick={() => setOpenId(open ? null : p.id)} className="flex-1 min-w-0 text-left">
                  <div className="text-[15px] font-medium text-ink truncate">{p.title || "Без заголовка"}</div>
                  <div className="flex items-center gap-2 mt-1 text-[12px]">
                    {tag && <span style={{ color: tag.color }}>{tag.label}</span>}
                    <span className={isPub ? "text-ok" : "text-warn"}>{p.status}</span>
                    {p.date && <span className="text-mute">{fmtDay(p.date)}</span>}
                  </div>
                  {!open && p.body && <p className="text-[13px] text-mute mt-1 line-clamp-2">{p.body}</p>}
                </button>
                {!isPub && (
                  <button
                    onClick={() => api.update(p.id, { status: "Опубликовано", date: p.date && p.date <= today() ? p.date : today() })}
                    className="text-[12px] px-2.5 py-2 rounded-lg font-semibold bg-ok/20 text-ok flex-shrink-0"
                  >
                    Вышел
                  </button>
                )}
              </div>
              {open && (
                <div className="px-4 pb-4 pt-2 flex flex-col gap-3 border-t border-white/[0.05] animate-rise">
                  <EditableText value={p.title} onSave={(v) => api.update(p.id, { title: v })} className="text-[15px] font-semibold text-ink" placeholder="Заголовок" />
                  <AutoTextarea value={p.body} onSave={(v) => api.update(p.id, { body: v })} placeholder="Текст поста" rows={8} />
                  <div className="flex gap-2 flex-wrap">
                    <select value={p.tagId || ""} onChange={(e) => api.update(p.id, { tagId: e.target.value })} className={fieldSm}>
                      {tags.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                    </select>
                    <select value={p.status} onChange={(e) => api.update(p.id, { status: e.target.value })} className={fieldSm}>
                      {CONFIG.tgStatuses.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <input type="date" value={p.date || ""} onChange={(e) => api.update(p.id, { date: e.target.value })} className={`${fieldSm} num`} />
                  </div>
                  <div className="flex items-center justify-between">
                    <CopyButton text={p.body} />
                    <DeleteButton what="пост" onDelete={() => api.remove(p.id)} />
                  </div>
                </div>
              )}
            </Card>
          );
        })}
        {shown.length === 0 && <Empty icon="send" title="Постов нет" />}
      </div>
    </div>
  );
}

function AddPost({ tags, onAdd }) {
  const [f, setF] = useState({ title: "", body: "", tagId: tags[0].id, status: "Идея", date: today() });
  const submit = () => {
    if (!f.title.trim() && !f.body.trim()) return;
    onAdd({ ...f, title: f.title.trim() || f.body.trim().split("\n")[0].slice(0, 60) });
  };
  return (
    <Card className="p-4 flex flex-col gap-3 animate-rise">
      <input autoFocus placeholder="О чём пост" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={field} />
      <textarea placeholder="Текст (можно позже)" rows={5} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} className={`${field} leading-relaxed resize-y`} />
      <div className="flex gap-1.5 flex-wrap">
        {tags.map((t) => (
          <Chip key={t.id} active={f.tagId === t.id} color={t.color} onClick={() => setF({ ...f, tagId: t.id })}>{t.label}</Chip>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} className={field}>
          {CONFIG.tgStatuses.map((s) => <option key={s}>{s}</option>)}
        </select>
        <input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={`${field} num`} />
      </div>
      <Button variant="ok" className="py-3" onClick={submit}>Сохранить</Button>
    </Card>
  );
}

function CopyButton({ text }) {
  const [done, setDone] = useState(false);
  if (!text) return <span />;
  return (
    <Button
      variant="ghost"
      className="text-[13px]"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1400);
        } catch {
          // буфер обмена недоступен
        }
      }}
    >
      {done ? "✓ Скопировано" : "Скопировать текст"}
    </Button>
  );
}
