import React from "react";
import { SITE } from "../../shared/content";
import type { Service } from "../../shared/content";
import { useToast } from "./Toast";

/** Buka Discord sambil menyalin format pesan untuk ditempel di ticket. */
export const OrderLink: React.FC<{
  service?: Service;
  template?: string;
  className?: string;
  children: React.ReactNode;
}> = ({ service, template, className = "btn btn-main", children }) => {
  const notify = useToast();
  const text =
    template ??
    `[ORDER MAP - JOVERSE STUDIO]\nLayanan: ${
      service ? `${service.title} (${service.fullRange})` : ""
    }\nBudget: \nDeadline: \nKonsep / referensi map: `;

  return (
    <a
      href={SITE.discord}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={() => {
        navigator.clipboard?.writeText(text).then(
          () => notify("Format pesan sudah disalin. Buka ticket di Discord, lalu tempel."),
          () => {}
        );
      }}
    >
      {children}
    </a>
  );
};
