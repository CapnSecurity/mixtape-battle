"use client";
import { FaCheckCircle, FaRegCircle } from "react-icons/fa";
import { getPasswordChecklist } from "@/lib/password-validation";

/** Always-visible list of password rules; each turns gold as the typed password satisfies it. */
export default function PasswordRequirements({ password }: { password: string }) {
  const items = getPasswordChecklist(password);
  return (
    <div className="text-sm text-[var(--muted)]" id="password-requirements">
      <p className="mb-2 font-medium">Your password must include:</p>
      <ul className="space-y-1">
        {items.map(({ label, met }) => (
          <li
            key={label}
            className={`flex items-center gap-2 ${met ? "text-[var(--gold)]" : ""}`}
          >
            {met ? <FaCheckCircle aria-hidden /> : <FaRegCircle aria-hidden />}
            <span>
              {label}
              <span className="sr-only">{met ? " (met)" : " (not met)"}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
