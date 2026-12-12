"use client";

import { login } from "@/actions/auth";
import { SubmitButton } from "@/components/submit-button";
import { fieldClass, labelClass } from "@/components/styles";
import { useActionState } from "react";

export function LoginForm() {
  const [state, action] = useActionState(login, {});
  return (
    <form action={action} className="space-y-3">
      {state.error ? <p className="rounded-2xl bg-alarm-soft px-3 py-2 text-sm text-alarm">{state.error}</p> : null}
      <div>
        <label className={labelClass} htmlFor="email">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className={fieldClass} />
      </div>
      <div>
        <label className={labelClass} htmlFor="password">
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={fieldClass} />
      </div>
      <SubmitButton>Log in</SubmitButton>
    </form>
  );
}
