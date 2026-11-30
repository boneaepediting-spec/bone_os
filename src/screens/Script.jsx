/* Сценарий ролика: настраиваемые блоки + раскадровка.
   Хранится в item.script = { blocks: [{id,label,hint,text}], shots: [{id,type,visual,line,image}] } */
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import CONFIG from "../config";
import { Card, EditableText } from "../ui";
import { Icon } from "../icons";
import { uploadImage, imageUrl, deleteImage, isStoredImage } from "../lib/storage";

/* Поддерживаем старый формат { hook, body, cta } */
export function normalizeScript(raw) {
  if (!raw) {
    return { blocks: CONFIG.defaultScriptBlocks.map((b) => ({ ...b, text: "" })), shots: [] };
  }
  if (Array.isArray(raw.blocks)) {
    return { blocks: raw.blocks, shots: Array.isArray(raw.shots) ? raw.shots : [] };
  }
  return {
    blocks: [
      { id: "hook", label: "Хук", hint: "Первые 3 секунды", text: raw.hook || "" },
      { id: "body", label: "Основное", hint: "Суть, по шагам", text: raw.body || "" },
      { id: "cta", label: "Финал / CTA", hint: "Вывод или призыв", text: raw.cta || "" },
    ],
    shots: Array.isArray(raw.shots) ? raw.shots : [],
  };
}

export function scriptStats(script) {
  const words = script.blocks.reduce((sum, b) => {
    const t = (b.text || "").trim();
    return sum + (t ? t.split(/\s+/).length : 0);
  }, 0);
  const seconds = Math.round((words / 150) * 60);
  const time = seconds >= 60 ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}` : `${seconds}с`;
  return { words, time, shots: script.shots.length };
}

const move = (list, id, dir) => {
  const i = list.findIndex((x) => x.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

export function ScriptButton({ item, onSave }) {
  const [open, setOpen] = useState(false);
  const script = normalizeScript(item.script);
  const { words, time, shots } = scriptStats(script);
  const has = words > 0 || shots > 0;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`text-[13px] px-3 py-2 rounded-lg self-start border border-dashed ${has ? "border-accent/50 text-accent2 bg-accent/10" : "border-line text-mute"}`}
      >
        <span className="flex items-center gap-2"><Icon name="pencil" size={15} />{has ? <><span className="num">{words}</span> сл · <span className="num">{time}</span>{shots ? <> · <span className="num">{shots}</span> кадр.</> : null}</> : "Сценарий"}</span>
      </button>
      {open && (
        <ScriptModal
          title={item.title}
          initial={script}
          onClose={(final) => {
            onSave(final);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

function ScriptModal({ title, initial, onClose }) {
  const [blocks, setBlocks] = useState(initial.blocks);
  const [shots, setShots] = useState(initial.shots);
  const [tab, setTab] = useState("script");
  const [showPresets, setShowPresets] = useState(false);
  const [copied, setCopied] = useState(false);
  const { words, time } = scriptStats({ blocks, shots });

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const finish = () => onClose({ blocks, shots });

  const updBlock = (id, patch) => setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const updShot = (id, patch) => setShots((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  const applyPreset = (preset) => {
    setBlocks(preset.blocks.map((label, i) => ({
      id: `b${Date.now()}_${i}`,
      label,
      hint: "",
      text: blocks[i]?.text || "",
    })));
    setShowPresets(false);
  };

  const copyAll = async () => {
    const text = blocks
      .filter((b) => (b.text || "").trim())
      .map((b) => `${b.label.toUpperCase()}\n${b.text}`)
      .join("\n\n");
    const shotsText = shots.length
      ? "\n\n— РАСКАДРОВКА —\n" + shots.map((s, i) => `${i + 1}. [${s.type}] ${s.visual || ""}${s.line ? `\n   «${s.line}»` : ""}`).join("\n")
      : "";
    try {
      await navigator.clipboard.writeText(text + shotsText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // буфер обмена недоступен
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[60] flex flex-col bg-bg animate-fade">
      <div className="flex items-center justify-between px-4 pb-3 border-b border-line bg-panel" style={{ paddingTop: "max(14px, env(safe-area-inset-top))" }}>
        <button onClick={finish} className="text-[15px] text-accent2 font-semibold">‹ Готово</button>
        <span className="text-[15px] font-medium text-ink truncate px-3 max-w-[55%]">{title}</span>
        <span className="num text-[12px] text-mute">{words} · {time}</span>
      </div>

      <div className="px-4 pt-3">
        <div className="flex gap-1 p-1 rounded-2xl bg-card border border-white/[0.06]">
          {[{ id: "script", label: "Сценарий" }, { id: "shots", label: `Раскадровка${shots.length ? ` (${shots.length})` : ""}` }].map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`flex-1 text-[14px] py-2 rounded-xl ${tab === t.id ? "bg-accent text-white font-semibold" : "text-sub"}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-4 max-w-2xl w-full mx-auto">
        {tab === "script" && (
          <>
            <div>
              <button onClick={() => setShowPresets((s) => !s)} className="text-[12px] px-3 py-1.5 rounded-full bg-white/[0.06] text-accent2">
                {showPresets ? "Скрыть шаблоны" : "⚡ Шаблон структуры"}
              </button>
              {showPresets && (
                <div className="flex gap-1.5 flex-wrap mt-2">
                  {CONFIG.scriptPresets.map((p) => (
                    <button key={p.name} onClick={() => applyPreset(p)} className="text-left text-[12px] px-3 py-2 rounded-xl bg-card border border-line text-ink">
                      <span className="font-semibold">{p.name}</span>
                      <span className="block text-[11px] text-mute mt-0.5">{p.blocks.join(" → ")}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {blocks.map((b, i) => (
              <div key={b.id} className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1">
                  <EditableText
                    value={b.label}
                    onSave={(v) => updBlock(b.id, { label: v || "Блок" })}
                    className="text-[11px] uppercase tracking-wider font-semibold text-mute flex-1"
                  />
                  <IconBtn disabled={i === 0} onClick={() => setBlocks((l) => move(l, b.id, -1))}>↑</IconBtn>
                  <IconBtn disabled={i === blocks.length - 1} onClick={() => setBlocks((l) => move(l, b.id, 1))}>↓</IconBtn>
                  <IconBtn onClick={() => setBlocks((l) => l.filter((x) => x.id !== b.id))}>✕</IconBtn>
                </div>
                <textarea
                  value={b.text || ""}
                  onChange={(e) => updBlock(b.id, { text: e.target.value })}
                  placeholder={b.hint || "Текст блока"}
                  rows={/хук|cta|финал/i.test(b.label) ? 3 : 6}
                  className="w-full rounded-xl bg-card border border-line px-3.5 py-3 text-[15px] text-ink leading-relaxed outline-none focus:border-accent resize-y"
                />
              </div>
            ))}

            <button
              onClick={() => setBlocks((l) => [...l, { id: `b${Date.now()}`, label: "Новый блок", hint: "", text: "" }])}
              className="text-[13px] px-3 py-2.5 rounded-xl self-start text-accent2 border border-dashed border-accent/40"
            >
              + Блок
            </button>
          </>
        )}

        {tab === "shots" && (
          <>
            <p className="text-[13px] text-mute">Картинка-референс, что в кадре и реплика. Порядок = порядок монтажа.</p>
            {shots.map((s, i) => (
              <Card key={s.id} className="p-3.5 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="num w-6 h-6 rounded-lg flex items-center justify-center bg-accent/20 text-accent2 text-[13px]">{i + 1}</span>
                  <select
                    value={s.type}
                    onChange={(e) => updShot(s.id, { type: e.target.value })}
                    className="text-[13px] rounded-lg bg-field border border-line px-2 py-1.5 text-sub outline-none"
                  >
                    {CONFIG.shotTypes.map((t) => <option key={t}>{t}</option>)}
                  </select>
                  <div className="flex-1" />
                  <IconBtn disabled={i === 0} onClick={() => setShots((l) => move(l, s.id, -1))}>↑</IconBtn>
                  <IconBtn disabled={i === shots.length - 1} onClick={() => setShots((l) => move(l, s.id, 1))}>↓</IconBtn>
                  <IconBtn onClick={() => setShots((l) => l.filter((x) => x.id !== s.id))}>✕</IconBtn>
                </div>
                <ShotImage image={s.image} onChange={(img) => updShot(s.id, { image: img })} />
                <input
                  value={s.visual || ""}
                  onChange={(e) => updShot(s.id, { visual: e.target.value })}
                  placeholder="Что в кадре"
                  className="w-full rounded-xl bg-field border border-line px-3 py-2.5 text-[14px] text-ink outline-none focus:border-accent"
                />
                <input
                  value={s.line || ""}
                  onChange={(e) => updShot(s.id, { line: e.target.value })}
                  placeholder="Реплика в этот момент"
                  className="w-full rounded-xl bg-field border border-line px-3 py-2.5 text-[14px] text-sub italic outline-none focus:border-accent"
                />
              </Card>
            ))}
            <button
              onClick={() => setShots((l) => [...l, { id: `s${Date.now()}`, type: CONFIG.shotTypes[0], visual: "", line: "" }])}
              className="text-[13px] px-3 py-2.5 rounded-xl self-start text-accent2 border border-dashed border-accent/40"
            >
              + Кадр
            </button>
          </>
        )}

        {(words > 0 || shots.length > 0) && (
          <button onClick={copyAll} className="text-[13px] px-3 py-2.5 rounded-xl self-start bg-card border border-line text-accent2">
            {copied ? "✓ Скопировано" : "Скопировать всё"}
          </button>
        )}
        <div className="h-16" />
      </div>
    </div>,
    document.body
  );
}

function IconBtn({ children, disabled, onClick }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`w-7 h-7 text-[13px] rounded-md ${disabled ? "text-line" : "text-mute"}`}>
      {children}
    </button>
  );
}

/* Картинка кадра. С облаком — файл уходит в Supabase Storage, а в данных
   хранится только короткая ссылка "storage:…", поэтому синхронизация не тяжелеет.
   Без облака (или если загрузка не удалась) — сжатая картинка внутри данных. */
function ShotImage({ image, onChange }) {
  const [busy, setBusy] = useState(false);
  const [full, setFull] = useState(false);
  const [src, setSrc] = useState(isStoredImage(image) ? null : image);
  const inputRef = useRef(null);

  useEffect(() => {
    let alive = true;
    if (isStoredImage(image)) imageUrl(image).then((u) => { if (alive) setSrc(u); });
    else setSrc(image);
    return () => { alive = false; };
  }, [image]);

  const compress = (file, maxSide, quality) =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        canvas.toBlob((blob) => (blob ? resolve({ blob, dataUrl: () => canvas.toDataURL("image/jpeg", quality) }) : reject()), "image/jpeg", quality);
      };
      img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
      img.src = url;
    });

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    setBusy(true);
    try {
      const big = await compress(file, 2048, 0.88);
      const ref = await uploadImage(big.blob);
      if (ref) onChange(ref);
      else onChange((await compress(file, 1280, 0.8)).dataUrl());
    } catch {
      // битый файл
    }
    setBusy(false);
  };

  const remove = () => {
    deleteImage(image);
    onChange(null);
  };

  if (image) {
    return (
      <>
        <div className="relative rounded-xl overflow-hidden border border-line bg-black/40 min-h-[80px]">
          {src ? (
            <img src={src} alt="" onClick={() => setFull(true)} className="w-full block object-contain cursor-zoom-in" />
          ) : (
            <div className="h-24 flex items-center justify-center text-[12px] text-mute">загружаю…</div>
          )}
          <button onClick={remove} className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white text-[13px]">✕</button>
        </div>
        {full && src && createPortal(
          <div onClick={() => setFull(false)} className="fixed inset-0 z-[90] flex items-center justify-center bg-black/95 animate-fade">
            <img src={src} alt="" className="max-w-full max-h-full object-contain" />
          </div>,
          document.body
        )}
      </>
    );
  }

  return (
    <div
      onPaste={(e) => {
        const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith("image/"));
        if (item) { e.preventDefault(); handleFile(item.getAsFile()); }
      }}
    >
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ""; }} />
      <button
        onClick={() => inputRef.current?.click()}
        className="w-full h-20 rounded-xl flex flex-col items-center justify-center gap-1 border border-dashed border-accent/40 bg-accent/5 text-accent2"
      >
        <span className="text-[18px]">{busy ? "…" : "＋"}</span>
        <span className="text-[12px]">{busy ? "обрабатываю" : "кадр или раскадровка"}</span>
      </button>
    </div>
  );
}
