import React from "react";

export const Filter: React.FC<{
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}> = ({ options, value, onChange }) =>
  options.length < 2 ? null : (
    <div role="group" aria-label="Filter kategori" className="panel rail mb-8 flex w-fit max-w-full gap-1 p-1.5">
      {["", ...options].map((option) => (
        <button key={option} type="button" className="chip" aria-pressed={value === option} onClick={() => onChange(option)}>
          {option || "Semua"}
        </button>
      ))}
    </div>
  );
