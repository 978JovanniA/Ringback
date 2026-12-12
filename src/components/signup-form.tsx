"use client";

import { signup } from "@/actions/auth";
import { SubmitButton } from "@/components/submit-button";
import { fieldClass, labelClass } from "@/components/styles";
import { useActionState } from "react";

export function SignupForm() {
  const [state, action] = useActionState(signup, {});
  return (
    <form action={action} className="space-y-3">
      {state.error ? <p className="rounded-2xl bg-alarm-soft px-3 py-2 text-sm text-alarm">{state.error}</p> : null}
      <div>
        <label className={labelClass} htmlFor="name">
          Your name
        </label>
        <input id="name" name="name" autoComplete="name" required className={fieldClass} />
      </div>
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
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className={fieldClass} />
      </div>
      <SubmitButton>Create your account</SubmitButton>
    </form>
  );
}
