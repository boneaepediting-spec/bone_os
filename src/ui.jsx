/* Общие элементы интерфейса */
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon, IconTile, SECTIONS } from "./icons";

export const field =
  "w-full rounded-xl bg-field border border-line px-3.5 py-2.5 text-[15px] text-ink placeholder:text-mute outline-none focus:border-accent";
export const fieldSm =
  "rounded-lg bg-field border border-line px-2 py-1.5 text-[13px] text-sub outline-none focus:border-accent";

/* ---------- Бренд ---------- */

export function BoneIcon({ size = 24, color = "#9146FF" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <g transform="rotate(-18 32 32)">
        <rect x="26" y="14" width="12" height="36" rx="6" fill={color} />
        <circle cx="25" cy="16" r="8.5" fill={color} />
        <circle cx="39" cy="16" r="8.5" fill={color} />
        <circle cx="25" cy="48" r="8.5" fill={color} />
        <circle cx="39" cy="48" r="8.5" fill={color} />
      </g>
    </svg>
  );
}

export function BoneLogo({ height = 26, showTagline = false }) {
  return (
    <div className="flex items-center gap-2 leading-none">
      <BoneIcon size={height} />
      <div className="flex flex-col gap-px">
        <span className="font-bold text-ink tracking-tight" style={{ fontSize: height * 0.82 }}>
          bone<span className="text-accent">.</span>aep
        </span>
        {showTagline && (
          <span className="text-mute font-light" style={{ fontSize: height * 0.32 }}>makes video better</span>
        )}
      </div>
    </div>
  );
}

/* ---------- Каркас ---------- */

export function Card({ children, className = "", ...rest }) {
  return (
    <div className={`rounded-2xl border border-white/[0.06] bg-card ${className}`} {...rest}>
      {children}
    </div>
  );
}

/* Какой раздел открыт — заголовок берёт из него иконку и цвет */
export const SectionContext = createContext(null);

export function PageHeader({ title, subtitle, action }) {
  const section = SECTIONS[useContext(SectionContext)];
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0 flex items-center gap-3">
        {section && <IconTile name={section.icon} tone={section.tone} size={40} />}
        <div className="min-w-0">
          <h1 className="text-[26px] md:text-[30px] font-bold tracking-tight text-ink leading-tight">{title}</h1>
          {subtitle && <p className="text-[13px] text-sub">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

/* Круглая кнопка «добавить»; когда форма открыта — крестик */
export function AddButton({ open, onClick, label = "Добавить" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={open ? "Закрыть" : label}
      title={open ? "Закрыть" : label}
      className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 ${open ? "bg-white/[0.08] text-sub" : "bg-accent text-white"}`}
    >
      <Icon name={open ? "x" : "plus"} size={22} stroke={2} />
    </button>
  );
}

/* Небольшая кнопка-иконка */
export function IconButton({ icon, label, onClick, tone, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 bg-white/[0.06] ${tone ? "" : "text-sub"} ${className}`}
      style={tone ? { color: tone, background: `${tone}1F` } : undefined}
    >
      <Icon name={icon} size={18} />
    </button>
  );
}

export function SectionTitle({ children, right, icon }) {
  return (
    <div className="flex items-center justify-between gap-2 mt-2">
      <h2 className="text-[15px] font-semibold text-ink flex items-center gap-2">
        {icon && <Icon name={icon} size={16} className="text-mute" />}
        {children}
      </h2>
      {right}
    </div>
  );
}

export function Button({ children, variant = "primary", className = "", ...rest }) {
  const styles = {
    primary: "bg-accent text-white font-semibold",
    ghost: "bg-white/[0.06] text-accent2",
    outline: "border border-accent/50 text-accent2",
    ok: "bg-ok text-white font-semibold",
    quiet: "text-mute",
  };
  return (
    <button type="button" className={`rounded-xl px-3.5 py-2 text-[14px] ${styles[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}

export function Chip({ active, color = "#9146FF", children, className = "", ...rest }) {
  return (
    <button
      type="button"
      className={`rounded-full px-3 py-1.5 text-[13px] whitespace-nowrap ${className}`}
      style={{
        background: active ? color : "rgba(255,255,255,0.06)",
        color: active ? "#fff" : "#A59CAF",
        fontWeight: 500,
      }}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Badge({ children, color = "#A59CAF" }) {
  return (
    <span className="text-[12px] px-2 py-0.5 rounded-md font-medium" style={{ color, background: `${color}22` }}>
      {children}
    </span>
  );
}

export function Segmented({ items, value, onChange }) {
  return (
    <div className="flex gap-1 p-1 rounded-2xl bg-card border border-white/[0.06]">
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          onClick={() => onChange(it.id)}
          className={`flex-1 text-[13px] py-2 rounded-xl ${value === it.id ? "bg-accent text-white font-semibold" : "text-sub"}`}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

export function Progress({ value, max, color = "#9146FF", height = 6 }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="w-full rounded-full overflow-hidden bg-white/[0.06]" style={{ height }}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function Empty({ icon = "sparkle", title, hint }) {
  return (
    <div className="flex flex-col items-center text-center py-10 px-4">
      <div className="mb-3 opacity-40 text-sub"><Icon name={icon} size={34} stroke={1.4} /></div>
      <div className="text-[14px] text-sub font-medium">{title}</div>
      {hint && <div className="text-[13px] text-mute mt-1 max-w-[280px] leading-relaxed">{hint}</div>}
    </div>
  );
}

export function Label({ children }) {
  return <span className="text-[11px] uppercase tracking-wider text-mute">{children}</span>;
}

/* Открывает внешнюю ссылку, даже если её записали без https:// */
export const href = (link) => (/^https?:\/\//i.test(link) ? link : `https://${link}`);

/* Открыть внешнюю ссылку — иконкой, без текста */
export function ExtLink({ to }) {
  if (!to) return null;
  return (
    <a href={href(to)} target="_blank" rel="noreferrer" aria-label="Открыть ссылку" title="Открыть" className="text-sub p-1 flex-shrink-0">
      <Icon name="link" size={16} />
    </a>
  );
}

/* ---------- Поля с локальным черновиком ----------
   Пишем в хранилище не на каждую букву, а с паузой — иначе ввод тормозит. */

export function EditableText({ value, onSave, placeholder = "", className = "", multiline = false }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value || "");
  const ref = useRef(null);

  useEffect(() => { if (!editing) setDraft(value || ""); }, [value, editing]);
  useEffect(() => { if (editing) ref.current?.focus(); }, [editing]);

  const save = () => {
    const v = draft.trim();
    if (v !== (value || "")) onSave(v);
    setEditing(false);
  };

  if (editing) {
    const props = {
      ref,
      value: draft,
      placeholder,
      onChange: (e) => setDraft(e.target.value),
      onBlur: save,
      onKeyDown: (e) => {
        if (e.key === "Enter" && !multiline) save();
        if (e.key === "Escape") { setDraft(value || ""); setEditing(false); }
      },
      className: `w-full rounded-lg bg-field border border-accent px-2 py-1 text-ink outline-none ${className}`,
    };
    return multiline ? <textarea rows={3} {...props} /> : <input {...props} />;
  }

  return (
    <span
      role="button"
      tabIndex={0}
      onClick={() => setEditing(true)}
      onKeyDown={(e) => { if (e.key === "Enter") setEditing(true); }}
      className={`cursor-text break-words ${value ? "" : "text-mute"} ${className}`}
      title="Нажми, чтобы изменить"
    >
      {value || placeholder || "—"}
    </span>
  );
}

export function NumInput({ value, onCommit, placeholder = "", className = "" }) {
  const [local, setLocal] = useState(value ?? "");
  const focused = useRef(false);

  useEffect(() => { if (!focused.current) setLocal(value ?? ""); }, [value]);

  const commit = () => {
    const v = local === "" ? "" : Number(local);
    if (v !== value && !(v === "" && (value === undefined || value === null))) onCommit(v);
  };

  return (
    <input
      type="number"
      inputMode="decimal"
      value={local}
      placeholder={placeholder}
      onFocus={() => { focused.current = true; }}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={() => { focused.current = false; commit(); }}
      onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
      className={`num outline-none ${className}`}
    />
  );
}

export function AutoTextarea({ value, onSave, placeholder = "", rows = 6, className = "" }) {
  const [draft, setDraft] = useState(value || "");
  const timer = useRef(null);
  const dirty = useRef(false);
  const saveRef = useRef(onSave);
  saveRef.current = onSave;

  useEffect(() => { if (!dirty.current) setDraft(value || ""); }, [value]);

  const flush = (v) => {
    clearTimeout(timer.current);
    if (dirty.current) { saveRef.current(v); dirty.current = false; }
  };

  // Сохраняем черновик и при закрытии карточки
  const draftRef = useRef(draft);
  draftRef.current = draft;
  useEffect(() => () => flush(draftRef.current), []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <textarea
      value={draft}
      rows={rows}
      placeholder={placeholder}
      onChange={(e) => {
        const v = e.target.value;
        setDraft(v);
        dirty.current = true;
        clearTimeout(timer.current);
        timer.current = setTimeout(() => flush(v), 600);
      }}
      onBlur={() => flush(draft)}
      className={`w-full rounded-xl bg-field border border-line px-3 py-2.5 text-[14px] text-ink leading-relaxed outline-none focus:border-accent resize-y ${className}`}
    />
  );
}

/* ---------- Подтверждение удаления ---------- */

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);

  const confirm = (opts = {}) =>
    new Promise((resolve) => {
      setDialog({
        title: opts.title || "Удалить?",
        message: opts.message ?? "Это действие нельзя отменить.",
        confirmLabel: opts.confirmLabel || "Удалить",
        danger: opts.danger ?? true,
        alert: Boolean(opts.alert),
        resolve,
      });
    });

  const close = (result) => {
    if (dialog) dialog.resolve(result);
    setDialog(null);
  };

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e) => { if (e.key === "Escape") close(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {dialog && createPortal(
        <div
          onClick={() => close(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center p-5 bg-black/60 backdrop-blur-sm animate-fade"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[340px] rounded-2xl bg-panel border border-line p-6 shadow-2xl animate-pop">
            <div className="text-[16px] font-semibold text-ink mb-2">{dialog.title}</div>
            {dialog.message && <p className="text-[14px] text-sub leading-relaxed mb-6">{dialog.message}</p>}
            <div className="flex gap-2">
              {!dialog.alert && (
                <button type="button" onClick={() => close(false)} className="flex-1 min-h-[44px] rounded-xl bg-field border border-line text-sub">
                  Отмена
                </button>
              )}
              <button
                type="button"
                autoFocus
                onClick={() => close(true)}
                className={`flex-1 min-h-[44px] rounded-xl font-semibold ${dialog.danger ? "bg-bad text-bg" : "bg-accent text-white"}`}
              >
                {dialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  return useContext(ConfirmContext);
}

export function DeleteButton({ onDelete, what = "запись" }) {
  const confirm = useConfirm();
  return (
    <button
      type="button"
      aria-label="Удалить"
      title="Удалить"
      onClick={async (e) => {
        e.stopPropagation();
        if (await confirm({ title: `Удалить ${what}?` })) onDelete();
      }}
      className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-mute hover:text-bad"
    >
      <Icon name="trash" size={17} />
    </button>
  );
}

/* Короткая галочка «готово» после действия */
export function useFlash(ms = 1400) {
  const [on, setOn] = useState(false);
  const t = useRef(null);
  useEffect(() => () => clearTimeout(t.current), []);
  return [on, () => { setOn(true); clearTimeout(t.current); t.current = setTimeout(() => setOn(false), ms); }];
}

/* Кольцо прогресса: value 0..1, внутри цифра или галочка */
export function Ring({ value = 0, size = 56, tone = "#9146FF", label, done }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <span className="relative inline-flex items-center justify-center flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={done ? "#3D9A5C" : tone} strokeWidth="5" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - v)} style={{ transition: "stroke-dashoffset .4s" }}
        />
      </svg>
      {done ? <Icon name="check" size={size * 0.38} color="#3D9A5C" stroke={2.4} /> : <span className="num text-ink" style={{ fontSize: size * 0.26 }}>{label}</span>}
    </span>
  );
}

/* Плитка-цифра для дашборда */
export function StatTile({ icon, tone, value, label, onClick }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag onClick={onClick} className="rounded-2xl border border-white/[0.06] bg-card p-4 flex flex-col gap-3 text-left min-w-0">
      <IconTile name={icon} tone={tone} size={34} />
      <div className="min-w-0">
        <div className="num text-[26px] leading-none text-ink truncate">{value}</div>
        <div className="text-[12px] text-sub mt-1.5 truncate">{label}</div>
      </div>
    </Tag>
  );
}
