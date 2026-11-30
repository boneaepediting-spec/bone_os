/* Бренд + настройки: лого, рубрики контента, цвета, бэкап данных */
import React, { useState } from "react";
import CONFIG from "../config";
import { useStore } from "../store";
import { Card, PageHeader, SectionTitle, BoneLogo, EditableText, NumInput, Ring, fieldSm } from "../ui";
import { pillarsWith } from "../lib/domain";
import { Icon } from "../icons";

export default function Brand() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Бренд" />

      {/* Кирпичики: колонки сами выравниваются по высоте, без пустых мест */}
      <div className="columns-1 lg:columns-2 gap-4">
        <Brick>
        <Card className="p-6 flex flex-col items-center justify-center gap-3">
          <BoneLogo height={40} showTagline />
          <a href={`https://${CONFIG.website}`} target="_blank" rel="noreferrer" className="text-[13px] text-accent2">{CONFIG.website}</a>
          <p className="text-[13px] text-sub text-center max-w-sm mt-1">{CONFIG.brand.vision}</p>
        </Card>
        </Brick>
        <Brick>
          <SectionTitle icon="link">Соцсети</SectionTitle>
          <Card className="divide-y divide-white/[0.05]">
            {CONFIG.social.map((s) => (
              <a key={s.id} href={s.url} target="_blank" rel="noreferrer" className="flex items-center justify-between px-4 py-3">
                <span className="text-[14px] text-ink">{s.label}</span>
                <span className="text-[13px] text-accent2 flex items-center gap-1.5">{s.handle}<Icon name="link" size={14} /></span>
              </a>
            ))}
          </Card>
        </Brick>
        <Brick>
          <Pillars />
        </Brick>
        <Brick>
          <SectionTitle icon="type">Типографика</SectionTitle>
          <Card className="p-4 flex flex-col gap-3">
            {[
              { label: "Основной", value: CONFIG.typography.display, sample: "bone.aep — основной текст", cls: "text-[20px] font-medium tracking-tight" },
              { label: "Второй", value: CONFIG.typography.body, sample: "Подписи и описания", cls: "text-[14px] font-light" },
              { label: "Цифры", value: CONFIG.typography.numbers, sample: "$8,094 · 1,100", cls: "num text-[16px]" },
              { label: "Акцент", value: CONFIG.typography.accent, sample: CONFIG.tagline, cls: "text-[16px] italic", font: "'Playfair Display', serif" },
            ].map((t) => (
              <div key={t.label} className="flex flex-col gap-1 pb-3 border-b border-white/[0.05] last:border-0 last:pb-0">
                <span className="uppercase tracking-wider text-mute text-[11px]">{t.label}</span>
                <span className={`text-ink ${t.cls}`} style={t.font ? { fontFamily: t.font } : undefined}>{t.sample}</span>
              </div>
            ))}
          </Card>
        </Brick>
        <Brick>
          <SectionTitle icon="flag">Правила логотипа</SectionTitle>
          <Card className="p-4 flex flex-col gap-2">
            {CONFIG.logoRules.map((rule, i) => (
              <div key={i} className="flex gap-2.5 text-[13px]">
                <span className="num text-accent2">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-sub leading-relaxed">{rule}</span>
              </div>
            ))}
          </Card>
        </Brick>
        <Brick>
          <SectionTitle icon="palette">Цвета</SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[...CONFIG.brandColors.primary, ...CONFIG.brandColors.secondary].map((c) => <Swatch key={c.hex} color={c} />)}
          </div>
        </Brick>
      </div>

    </div>
  );
}

function Brick({ children }) {
  return <div className="break-inside-avoid mb-4 flex flex-col gap-3">{children}</div>;
}

function Col({ children }) {
  return <div className="flex flex-col gap-3 min-w-0">{children}</div>;
}

function Pillars() {
  const { data, setPillar } = useStore();
  const pillars = pillarsWith(data.pillarOverrides);
  const total = pillars.reduce((s, p) => s + (Number(p.target) || 0), 0);

  // Фактический баланс по опубликованным роликам
  const published = data.content.filter((c) => c.status === "Опубликовано");
  const share = (id) => (published.length ? Math.round((published.filter((c) => c.pillarId === id).length / published.length) * 100) : 0);

  return (
    <>
      <SectionTitle icon="layers" right={<span className={`num text-[12px] ${total === 100 ? "text-mute" : "text-warn"}`}>факт · план {total}%</span>}>
        Рубрики контента
      </SectionTitle>
      <Card className="p-4 flex flex-col gap-4">
        {published.length > 0 && (
          <div className="flex w-full h-2 rounded-full overflow-hidden bg-white/[0.06]">
            {pillars.map((p) => <div key={p.id} style={{ width: `${share(p.id)}%`, background: p.color }} />)}
          </div>
        )}
        {pillars.map((p) => (
          <div key={p.id} className="flex items-center gap-3">
            <Ring value={share(p.id) / 100} tone={p.color} label={share(p.id)} size={44} />
            <div className="flex-1 min-w-0">
              <EditableText value={p.name} onSave={(v) => setPillar(p.id, { name: v || p.name })} className="text-[15px] font-medium text-ink" />
              <EditableText value={p.desc} onSave={(v) => setPillar(p.id, { desc: v })} className="block text-[12px] text-mute truncate" placeholder="+ что сюда относится" />
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <NumInput value={p.target} onCommit={(v) => setPillar(p.id, { target: Number(v) || 0 })} className={`${fieldSm} w-12 text-right text-ink`} />
              <span className="text-[12px] text-mute">%</span>
            </div>
          </div>
        ))}
      </Card>
    </>
  );
}

function Swatch({ color }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try { await navigator.clipboard.writeText(color.hex); setCopied(true); setTimeout(() => setCopied(false), 1200); } catch { /* нет доступа */ }
      }}
      className="flex items-center gap-3 p-3 rounded-xl bg-card border border-white/[0.06] text-left"
    >
      <span className="w-10 h-10 rounded-lg flex-shrink-0 border border-line" style={{ background: color.hex }} />
      <span className="flex flex-col flex-1 min-w-0">
        <span className="text-[14px] text-ink">{color.name}</span>
        <span className="num text-[12px] text-mute">{color.hex} · {color.pantone}</span>
      </span>
      <span className={`text-[12px] ${copied ? "text-ok" : "text-mute"}`}>{copied ? "✓" : "copy"}</span>
    </button>
  );
}
