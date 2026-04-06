import { useState } from "react";

export function LoginScreen({
  error,
  isSubmitting,
  onSubmit,
}: {
  error: string | null;
  isSubmitting: boolean;
  onSubmit: (input: { email: string; password: string }) => Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top_left,_rgba(15,118,110,0.16),_transparent_28%),linear-gradient(160deg,_#f6f1e8_0%,_#fffdf8_48%,_#f3efe5_100%)] px-4 py-10">
      <div className="w-full max-w-md rounded-[36px] bg-paper p-8 shadow-panel">
        <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Hakobin Auth</p>
        <h1 className="mt-3 text-3xl font-semibold text-ink">ログイン</h1>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          Firebase Authentication のメールアドレス / パスワード認証を使います。
        </p>
        <form
          className="mt-8 space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            await onSubmit({ email, password });
          }}
        >
          <label className="block text-sm text-slate-600">
            メールアドレス
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <label className="block text-sm text-slate-600">
            パスワード
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>
          {error && <div className="rounded-2xl bg-rose-100 px-4 py-3 text-sm text-rose-700">{error}</div>}
          <button
            className="w-full rounded-2xl bg-pine px-5 py-3 text-sm font-semibold text-paper disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            ログイン
          </button>
        </form>
      </div>
    </div>
  );
}
