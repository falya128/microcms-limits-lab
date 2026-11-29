"use client";

import { useFormStatus } from "react-dom";

/** 送信中は押せなくし、文言を pendingText に変える（時間のかかる書き込みでも、動いていることがわかるように） */
export function SubmitButton({
  children,
  pendingText,
  className = "ui-btn",
  ariaLabel,
}: {
  children: React.ReactNode;
  pendingText: React.ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className} aria-label={ariaLabel}>
      {pending ? pendingText : children}
    </button>
  );
}
