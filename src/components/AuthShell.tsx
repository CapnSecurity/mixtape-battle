import React from "react";

type AuthShellProps = {
  children: React.ReactNode;
};

// The site-wide background is rendered once in app/layout-content.tsx; this only centers auth content.
export default function AuthShell({ children }: AuthShellProps) {
  return (
    <div className="min-h-screen text-[var(--text)] flex items-center justify-center px-6 py-16">
      {children}
    </div>
  );
}
