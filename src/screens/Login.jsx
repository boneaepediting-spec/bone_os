/* Вход. Аккаунт создаётся один раз в Supabase (Authentication → Users → Add user),
   регистрация из приложения закрыта. Здесь же — сброс пароля по письму. */
import React, { useEffect, useState } from "react";
import { BoneLogo, field } from "../ui";
import { Icon } from "../icons";
import { cloudEnabled, getSession, onAuthChange, signIn, sendPasswordReset, setNewPassword } from "../lib/storage";

// Пришли по ссылке «сбросить пароль» из письма
const cameFromRecovery = () => /type=recovery/.test(window.location.hash);

export function AuthGate({ children }) {
  const [session, setSession] = useState(undefined); // undefined — ещё проверяем
  const [recovery, setRecovery] = useState(cameFromRecovery);

  useEffect(() => {
    if (!cloudEnabled) return;
    getSession().then(setSession);
    return onAuthChange((s, event) => {
      setSession(s);
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
  }, []);

  // Без облака входить некуда — работаем локально
  if (!cloudEnabled) return children;
  if (session === undefined) {
    return <div className="min-h-screen flex items-center justify-center animate-pulse"><BoneLogo height={34} showTagline /></div>;
  }
  if (session && recovery) return <NewPassword onDone={() => { setRecovery(false); window.history.replaceState(null, "", window.location.pathname); }} />;
  if (!session) return <Login />;
  // key: смена аккаунта полностью перезапускает хранилище
  return <React.Fragment key={session.user.id}>{children}</React.Fragment>;
}

function Screen({ children, onSubmit }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-5" style={{ background: "radial-gradient(120% 80% at 15% 0%, #150A24 0%, #0F0518 55%)" }}>
      <form onSubmit={onSubmit} className="w-full max-w-sm flex flex-col gap-3">
        <div className="flex justify-center mb-6"><BoneLogo height={36} showTagline /></div>
        {children}
      </form>
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email || !password) return;
    setBusy(true);
    setError("");
    const err = await signIn(email.trim(), password);
    setBusy(false);
    if (err) setError(err === "Invalid login credentials" ? "Неверная почта или пароль" : err);
  };

  const forgot = async () => {
    setError("");
    setInfo("");
    if (!email.trim()) return setError("Впиши почту — пришлю ссылку для нового пароля");
    setBusy(true);
    const err = await sendPasswordReset(email.trim());
    setBusy(false);
    if (err) setError(err);
    else setInfo("Письмо отправлено. Открой ссылку из него на этом устройстве.");
  };

  return (
    <Screen onSubmit={submit}>
      <input type="email" autoComplete="email" placeholder="Почта" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
      <input type="password" autoComplete="current-password" placeholder="Пароль" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
      {error && <p className="text-[13px] text-bad">{error}</p>}
      {info && <p className="text-[13px] text-ok flex items-center gap-2"><Icon name="check" size={15} />{info}</p>}
      <button type="submit" disabled={busy} className="rounded-xl py-3 bg-accent text-white font-semibold disabled:opacity-60">
        {busy ? "…" : "Войти"}
      </button>
      <button type="button" onClick={forgot} disabled={busy} className="text-[13px] text-sub py-2">Забыл пароль</button>
    </Screen>
  );
}

function NewPassword({ onDone }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 6) return setError("Минимум 6 символов");
    setBusy(true);
    setError("");
    const err = await setNewPassword(password);
    setBusy(false);
    if (err) setError(err);
    else onDone();
  };

  return (
    <Screen onSubmit={submit}>
      <div className="text-[16px] text-ink text-center mb-1">Новый пароль</div>
      <input type="password" autoComplete="new-password" placeholder="Новый пароль" value={password} onChange={(e) => setPassword(e.target.value)} className={field} autoFocus />
      {error && <p className="text-[13px] text-bad">{error}</p>}
      <button type="submit" disabled={busy} className="rounded-xl py-3 bg-accent text-white font-semibold disabled:opacity-60">
        {busy ? "…" : "Сохранить и войти"}
      </button>
    </Screen>
  );
}
