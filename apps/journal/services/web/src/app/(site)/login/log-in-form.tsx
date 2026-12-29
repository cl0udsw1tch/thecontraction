"use client";

import { Button } from "@thecontraction/ui-components/button";
import { Field } from "@thecontraction/ui-components/field";
import { Input } from "@thecontraction/ui-components/input";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { logIn } from "@/lib/browser-api";

export function LogInForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<string>();
  const [isBusy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      await logIn(password);
      router.replace("/write");
      router.refresh();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
      setBusy(false);
    }
  };
  return (
    <form
      className="mt-4 flex max-w-90 flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <Field label="Password" htmlFor="password" error={problem}>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          maxLength={200}
          aria-invalid={problem !== undefined}
          aria-describedby="password-message"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="h-10 text-base"
        />
      </Field>
      <Button type="submit" loading={isBusy} className="self-start">
        Log in
      </Button>
    </form>
  );
}
