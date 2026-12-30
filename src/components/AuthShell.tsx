import React from "react";

type AuthShellProps = {
  children: React.ReactNode;
};

// The site-wide background is rendered once in app/layout-content.tsx and carries the title at the top,
// so content starts below it.
export default function AuthShell({ children }: AuthShellProps) {
  return (
    <div className="min-h-screen text-[var(--text)] flex items-start justify-center px-6 pt-[max(21vw,30vh)] pb-10">
      {children}
    </div>
  );
}
