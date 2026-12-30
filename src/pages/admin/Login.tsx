import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { LogoPlate } from "@/components/layout/Logo";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { isDemo } from "@/config/env";
import { errorText, service } from "@/services";
import type { AdminSession } from "@/services/types";

export default function Login({ onEnter }: { onEnter(session: AdminSession): void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    setError("");
    if (!isDemo && (!email.trim() || !password)) return setError("Preencha e-mail e senha.");
    setBusy(true);
    try {
      onEnter(await (await service()).signIn(email.trim(), password));
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-chocolate px-4 py-10">
      <div className="w-full max-w-[420px]">
        <LogoPlate className="mx-auto mb-7 w-[168px]" />
        <div className="rounded-[32px] bg-creme p-7">
          <h1 className="text-3xl font-extrabold tracking-[-0.02em]">Painel da loja</h1>
          {isDemo ? (
            <>
              <p className="mt-3 mb-6 text-cafe">Nesta demonstração a entrada é livre. Com o banco ligado, só entra quem tem e-mail e senha de administrador.</p>
              <Button className="w-full" busy={busy} onClick={() => submit()}>Entrar na demonstração</Button>
            </>
          ) : (
            <form onSubmit={submit} noValidate className="mt-6 space-y-4">
              <Field label="E-mail">{(p) => <input {...p} type="email" autoComplete="username" className="campo" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
              <Field label="Senha">{(p) => <input {...p} type="password" autoComplete="current-password" className="campo" value={password} onChange={(e) => setPassword(e.target.value)} />}</Field>
              {error && <p role="alert" className="font-medium text-erro">{error}</p>}
              <Button type="submit" className="w-full" busy={busy}>Entrar</Button>
            </form>
          )}
        </div>
        <p className="mt-6 text-center"><Link to="/" className="no-escuro inline-block py-2 text-areia underline underline-offset-4">Voltar ao cardápio</Link></p>
      </div>
    </main>
  );
}
