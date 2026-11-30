/* Bone OS — каркас: навигация, статус синхронизации, обработка ошибок */
import React, { useEffect, useState } from "react";
import { StoreProvider, useStore } from "./store";
import { ConfirmProvider, BoneLogo, BoneIcon, SectionContext } from "./ui";
import Today from "./screens/Today";
import Content from "./screens/Content";
import Clients from "./screens/Clients";
import Money from "./screens/Money";
import Telegram from "./screens/Telegram";
import Library from "./screens/Library";
import Brand from "./screens/Brand";
import Settings from "./screens/Settings";
import { AuthGate } from "./screens/Login";
import { Icon, IconTile, SECTIONS } from "./icons";

const TABS = [
  { id: "today", label: "Сегодня", Screen: Today, main: true, wide: true },
  { id: "content", label: "Контент", Screen: Content, main: true },
  { id: "clients", label: "Клиенты", Screen: Clients, main: true },
  { id: "money", label: "Деньги", Screen: Money, main: true },
  { id: "telegram", label: "Telegram", Screen: Telegram },
  { id: "library", label: "Библиотека", Screen: Library },
  { id: "brand", label: "Бренд", Screen: Brand, wide: true },
  { id: "settings", label: "Настройки", Screen: Settings, wide: true, corner: true },
].map((t) => ({ ...t, ...SECTIONS[t.id] }));

const tabFromHash = () => {
  const id = window.location.hash.replace("#", "");
  return TABS.some((t) => t.id === id) ? id : "today";
};

function useTab() {
  const [tab, setTab] = useState(tabFromHash);
  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const go = (id) => {
    if (id === tab) return;
    window.location.hash = id;
    window.scrollTo(0, 0);
  };
  return [tab, go];
}

function SyncStatus({ compact = false }) {
  const { status, lastSavedAt, reconnect } = useStore();
  const [busy, setBusy] = useState(false);
  const [, tick] = useState(0);

  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 10000);
    return () => clearInterval(t);
  }, []);

  const cfg = {
    cloud: { color: "#3D9A5C", text: "Синхронизировано" },
    offline: { color: "#E06B6B", text: "Нет связи — сохраняю локально" },
    local: { color: "#D9A03B", text: "Только этот браузер" },
    loading: { color: "#6B6478", text: "Подключаюсь…" },
  }[status];

  let text = busy ? "Подключаюсь…" : cfg.text;
  if (!busy && status === "cloud" && lastSavedAt && Date.now() - lastSavedAt < 15000) text = "Сохранено ✓";

  return (
    <button
      type="button"
      onClick={async () => { if (status === "offline") { setBusy(true); await reconnect(); setBusy(false); } }}
      className="flex items-center gap-2 px-3 py-2 rounded-lg text-left"
      title={text}
      aria-label={text}
    >
      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: cfg.color, boxShadow: `0 0 8px ${cfg.color}` }} />
      {!compact && <span className="text-[12px] text-mute">{text}</span>}
    </button>
  );
}

function CloudWarning() {
  const { status, reconnect } = useStore();
  const [hidden, setHidden] = useState(false);
  const [busy, setBusy] = useState(false);
  if (hidden || (status !== "offline" && status !== "local")) return null;
  const local = status === "local";

  return (
    <div className={`rounded-2xl p-4 border mb-4 ${local ? "bg-warn/10 border-warn/30" : "bg-bad/10 border-bad/30"}`}>
      <div className={`flex items-center gap-2 text-[14px] font-semibold ${local ? "text-warn" : "text-bad"}`}>
        <Icon name="alert" size={16} />
        {local ? "Облако не подключено" : "База не отвечает"}
      </div>
      <p className="text-[13px] text-sub mt-1">
        {local ? "Данные только в этом браузере." : "Сохраняю в браузере — отправлю, когда связь вернётся."}
      </p>
      <div className="flex gap-2 mt-3">
        {!local && (
          <button
            onClick={async () => { setBusy(true); await reconnect(); setBusy(false); }}
            className="text-[13px] px-3 py-1.5 rounded-lg bg-white/10 text-ink"
          >
            {busy ? "Проверяю…" : "Переподключиться"}
          </button>
        )}
        <button onClick={() => setHidden(true)} className="text-[13px] px-3 py-1.5 rounded-lg text-mute">Скрыть</button>
      </div>
    </div>
  );
}

function Shell() {
  const { data } = useStore();
  const [tab, go] = useTab();
  const [moreOpen, setMoreOpen] = useState(false);

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center animate-pulse">
        <BoneLogo height={34} showTagline />
      </div>
    );
  }

  const current = TABS.find((t) => t.id === tab);
  const Screen = current.Screen;

  return (
    <div className="min-h-screen" style={{ background: "radial-gradient(120% 80% at 15% 0%, #150A24 0%, #0F0518 55%)" }}>
      {/* Верхнее меню на компьютере */}
      <header className="hidden md:block sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 h-16 flex items-center gap-3 lg:gap-6">
          <span className="lg:hidden"><BoneIcon size={24} /></span>
          <span className="hidden lg:block"><BoneLogo height={22} /></span>
          <nav className="flex items-center gap-1 flex-1 min-w-0 overflow-x-auto no-scrollbar">
            {TABS.filter((t) => !t.corner).map((t, i) => (
              <React.Fragment key={t.id}>
                {i === 4 && <span className="w-px h-6 bg-line mx-2 flex-shrink-0" />}
                <button
                  onClick={() => go(t.id)}
                  title={t.label}
                  aria-label={t.label}
                  className={`flex items-center gap-2 pl-1.5 ${t.main ? "pr-3" : "pr-1.5 lg:pr-3"} py-1.5 rounded-xl text-[14px] whitespace-nowrap ${tab === t.id ? "text-ink" : "text-sub hover:bg-white/[0.04]"}`}
                  style={tab === t.id ? { background: `${t.tone}22` } : undefined}
                >
                  <IconTile name={t.icon} tone={t.tone} size={28} />
                  <span className={t.main ? "" : "hidden lg:inline"}>{t.label}</span>
                </button>
              </React.Fragment>
            ))}
          </nav>
          <SyncStatus compact />
          {TABS.filter((t) => t.corner).map((t) => (
            <button
              key={t.id}
              onClick={() => go(t.id)}
              title={t.label}
              aria-label={t.label}
              className="rounded-xl p-1"
              style={tab === t.id ? { background: `${t.tone}22` } : undefined}
            >
              <IconTile name={t.icon} tone={t.tone} size={30} />
            </button>
          ))}
        </div>
      </header>

      {/* Содержимое */}
      <main
        className={`w-full mx-auto px-4 md:px-8 pb-32 md:pb-16 ${current.wide ? "max-w-xl md:max-w-6xl" : "max-w-xl md:max-w-3xl"}`}
        style={{ paddingTop: "max(20px, env(safe-area-inset-top))" }}
      >
        <div className="md:hidden flex justify-end -mt-1 -mb-2"><SyncStatus compact /></div>
        <CloudWarning />
        <div key={tab} className="animate-rise md:pt-6">
          <SectionContext.Provider value={tab}>
            <Screen go={go} />
          </SectionContext.Provider>
        </div>
      </main>

      {/* Нижнее меню на телефоне */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 flex justify-center px-3" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
        <div className="flex gap-1 p-1.5 rounded-2xl w-full max-w-md bg-panel/80 backdrop-blur-xl border border-line">
          {TABS.filter((t) => t.main).map((t) => (
            <NavButton key={t.id} active={tab === t.id} icon={t.icon} tone={t.tone} label={t.label} onClick={() => go(t.id)} />
          ))}
          <NavButton active={!current.main || moreOpen} icon={current.main ? "more" : current.icon} tone={current.main ? "#9146FF" : current.tone} label="Ещё" onClick={() => setMoreOpen(true)} />
        </div>
      </div>

      {moreOpen && (
        <div onClick={() => setMoreOpen(false)} className="md:hidden fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-sm animate-fade">
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-3xl bg-panel border-t border-line p-4 animate-pop"
            style={{ paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}
          >
            <div className="w-10 h-1 rounded-full bg-line mx-auto mb-4" />
            <div className="grid grid-cols-2 gap-2">
              {TABS.filter((t) => !t.main).map((t) => (
                <button
                  key={t.id}
                  onClick={() => { go(t.id); setMoreOpen(false); }}
                  className="flex items-center gap-3 px-3 py-3 rounded-xl border border-line bg-field text-ink"
                  style={tab === t.id ? { background: `${t.tone}22`, borderColor: `${t.tone}55` } : undefined}
                >
                  <IconTile name={t.icon} tone={t.tone} size={34} />
                  <span className="text-[15px]">{t.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function NavButton({ active, icon, tone, label, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="flex-1 flex flex-col items-center gap-1 py-2 rounded-xl"
      style={{ color: active ? tone : "#6B6478", background: active ? `${tone}1F` : "transparent" }}
    >
      <Icon name={icon} size={22} />
      <span className="text-[10px]">{label}</span>
    </button>
  );
}

class ErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error("Bone OS:", error, info); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="flex flex-col items-center gap-4 text-center max-w-sm">
          <BoneLogo height={30} />
          <p className="text-[14px] text-sub leading-relaxed">Что-то сломалось на этом экране. Данные сохранены — перезагрузи страницу.</p>
          <code className="text-[11px] text-mute break-all">{String(this.state.error?.message || this.state.error)}</code>
          <button onClick={() => { window.location.hash = ""; window.location.reload(); }} className="px-4 py-2.5 rounded-xl bg-accent text-white font-semibold">
            Перезагрузить
          </button>
        </div>
      </div>
    );
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthGate>
        <StoreProvider>
          <ConfirmProvider>
            <Shell />
          </ConfirmProvider>
        </StoreProvider>
      </AuthGate>
    </ErrorBoundary>
  );
}
