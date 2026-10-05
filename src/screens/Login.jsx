/* Вход. Аккаунт создаётся один раз в Supabase (Authentication → Users → Add user),
   регистрация из приложения закрыта. */
import React, { useEffect, useState } from "react";
import { BoneLogo, field } from "../ui";
import { cloudEnabled, getSession, onAuthChange, signIn } from "../lib/storage";

export function AuthGate({ children }) {
  const [session, setSession] = useState(undefined); // undefined — ещё проверяем

  useEffect(() => {
    if (!cloudEnabled) return;
    getSession().then(setSession);
    return onAuthChange(setSession);
  }, []);

  // Без облака входить некуда — работаем локально
  if (!cloudEnabled) return children;
  if (session === undefined) {
    return <div className="min-h-screen flex items-center justify-center animate-pulse"><BoneLogo height={34} showTagline /></div>;
  }
  if (!session) return <Login />;
  // key: смена аккаунта полностью перезапускает хранилище
  return <React.Fragment key={session.user.id}>{children}</React.Fragment>;
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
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

  return (
    <div className="min-h-screen flex items-center justify-center px-5" style={{ background: "radial-gradient(120% 80% at 15% 0%, #150A24 0%, #0F0518 55%)" }}>
      <form onSubmit={submit} className="w-full max-w-sm flex flex-col gap-3">
        <div className="flex justify-center mb-6"><BoneLogo height={36} showTagline /></div>
        <input type="email" autoComplete="email" placeholder="Почта" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        <input type="password" autoComplete="current-password" placeholder="Пароль" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        {error && <p className="text-[13px] text-bad">{error}</p>}
        <button type="submit" disabled={busy} className="rounded-xl py-3 bg-accent text-white font-semibold disabled:opacity-60">
          {busy ? "Вхожу…" : "Войти"}
        </button>
      </form>
    </div>
  );
}
