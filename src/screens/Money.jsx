/* Деньги — всё считается из проектов и продаж Bonepacks. Ничего не вводится вручную. */
import React, { useMemo, useState } from "react";
import { useStore } from "../store";
import { Card, PageHeader, Segmented, Empty, Label } from "../ui";
import { parseDay, MONTHS_SHORT } from "../lib/dates";
import { isPaid, sumByCurrency, fmtTotals, fmtMoney } from "../lib/domain";

const PERIODS = [
  { id: "month", label: "Месяц" },
  { id: "year", label: "Год" },
  { id: "all", label: "Всё время" },
];

export default function Money() {
  const { data } = useStore();
  const { projects, packs } = data;
  const [period, setPeriod] = useState("month");

  const now = new Date();
  const inPeriod = (p) => {
    if (period === "all") return true;
    const d = parseDay(p.paidDate);
    if (!d) return false;
    if (period === "year") return d.getFullYear() === now.getFullYear();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  };

  const paid = projects.filter(isPaid);
  const paidIn = paid.filter(inPeriod);
  const pending = projects.filter((p) => !isPaid(p) && !p.archived && Number(p.payment) > 0);
  const undated = paid.filter((p) => !p.paidDate).length;

  const usdIn = paidIn.filter((p) => (p.currency || "USD") === "USD");
  const avg = usdIn.length ? usdIn.reduce((s, p) => s + (Number(p.payment) || 0), 0) / usdIn.length : 0;

  // Помесячно (только $, чтобы столбики были сравнимы), последние 12 месяцев с оплатами
  const months = useMemo(() => {
    const map = {};
    paid.forEach((p) => {
      const d = parseDay(p.paidDate);
      if (!d || (p.currency || "USD") !== "USD") return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      map[key] = (map[key] || 0) + (Number(p.payment) || 0);
    });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b)).slice(-12).map(([key, total]) => ({ key, total }));
  }, [paid]);
  const maxMonth = Math.max(1, ...months.map((m) => m.total));

  // Кто сколько принёс (в $)
  const byClient = useMemo(() => {
    const map = {};
    paidIn.forEach((p) => {
      const cur = p.currency || "USD";
      const k = p.client || "—";
      map[k] = map[k] || {};
      map[k][cur] = (map[k][cur] || 0) + (Number(p.payment) || 0);
    });
    return Object.entries(map)
      .map(([name, totals]) => ({ name, totals, usd: totals.USD || 0 }))
      .sort((a, b) => b.usd - a.usd);
  }, [paidIn]);
  const maxClient = Math.max(1, ...byClient.map((c) => c.usd));

  const packsRevenue = packs.reduce((s, p) => s + (Number(p.sold) || 0) * (Number(p.price) || 0), 0);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Деньги" subtitle="Считается из оплаченных проектов" />
      <Segmented items={PERIODS} value={period} onChange={setPeriod} />

      <Card className="p-5 text-center">
        <Label>Заработано {period === "month" ? "в этом месяце" : period === "year" ? "в этом году" : "всего"}</Label>
        <div className="num text-[34px] font-semibold text-ok mt-1 leading-none">{fmtTotals(sumByCurrency(paidIn))}</div>
        <div className="flex justify-center gap-4 mt-3 text-[13px] text-sub">
          <span>проектов: <span className="num text-ink">{paidIn.length}</span></span>
          {avg > 0 && <span>средний чек: <span className="num text-ink">{fmtMoney(avg)}</span></span>}
        </div>
        {period !== "all" && undated > 0 && (
          <p className="text-[12px] text-mute mt-2">Ещё {undated} оплат без даты — они учтены только во «Всё время».</p>
        )}
      </Card>

      {pending.length > 0 && (
        <Card className="p-4 flex items-center justify-between">
          <span className="text-[14px] text-sub">Ещё не оплачено ({pending.length})</span>
          <span className="num text-[15px] text-warn">{fmtTotals(sumByCurrency(pending))}</span>
        </Card>
      )}

      {months.length > 1 && (
        <Card className="p-4">
          <div className="text-[14px] font-medium text-ink mb-3">По месяцам, $</div>
          <div className="flex items-end gap-1.5 h-32">
            {months.map((m) => {
              const [y, mo] = m.key.split("-");
              const best = m.total === maxMonth;
              return (
                <div key={m.key} className="flex-1 h-full flex flex-col items-center justify-end gap-1 min-w-0">
                  <span className={`num text-[9px] ${best ? "text-ok" : "text-mute"}`}>
                    {m.total >= 1000 ? `${(m.total / 1000).toFixed(1)}k` : Math.round(m.total)}
                  </span>
                  <div className="w-full rounded-t-md" style={{ height: `${Math.max(3, (m.total / maxMonth) * 100)}%`, background: best ? "#3D9A5C" : "#9146FF" }} />
                  <span className="text-[9px] text-mute">{MONTHS_SHORT[Number(mo) - 1]}{mo === "01" ? ` ${y.slice(2)}` : ""}</span>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {byClient.length > 0 && (
        <Card className="p-4">
          <div className="text-[14px] font-medium text-ink mb-3">Кто сколько принёс</div>
          <div className="flex flex-col gap-2.5">
            {byClient.map((c) => (
              <div key={c.name} className="flex flex-col gap-1">
                <div className="flex justify-between gap-3 text-[13px]">
                  <span className="text-ink truncate">{c.name}</span>
                  <span className="num text-sub flex-shrink-0">{fmtTotals(c.totals)}</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${(c.usd / maxClient) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {packsRevenue > 0 && (
        <Card className="p-4 flex items-center justify-between">
          <span className="text-[14px] text-sub">Bonepacks, всё время</span>
          <span className="num text-[15px] text-ok">{fmtMoney(packsRevenue)}</span>
        </Card>
      )}

      {paidIn.length === 0 && (
        <Empty icon="💰" title="За этот период оплат нет" hint="Отметь оплату в карточке проекта — сумма появится здесь." />
      )}
    </div>
  );
}
