import React from "react";

/** Judul yang naik kata demi kata dari balik garisnya. Pembaca layar tetap membaca satu kalimat. */
export const SplitText: React.FC<{ children: string }> = ({ children }) => (
  <>
    <span className="sr-only">{children}</span>
    <span aria-hidden="true">
      {children.split(" ").map((word, i) => (
        <React.Fragment key={i}>
          <span className="word" style={{ "--i": i } as React.CSSProperties}>
            <span>{word}</span>
          </span>{" "}
        </React.Fragment>
      ))}
    </span>
  </>
);

/** Paragraf besar yang kata-katanya menyala mengikuti guliran. */
export const InkText: React.FC<{ children: string; className?: string }> = ({ children, className }) => {
  const words = children.split(/\s+/);
  return (
    <p className={className}>
      {words.map((word, i) => {
        const start = 8 + (i / words.length) * 28;
        return (
          <React.Fragment key={i}>
            <span className="ink" style={{ animationRange: `cover ${start}% cover ${start + 9}%` } as React.CSSProperties}>
              {word}
            </span>{" "}
          </React.Fragment>
        );
      })}
    </p>
  );
};

export const PageHead: React.FC<{ title: string; children?: React.ReactNode }> = ({ title, children }) => (
  <div className={`wrap grid gap-x-12 gap-y-6 pb-12 pt-32 lg:items-end lg:pb-16 lg:pt-44 ${children ? "lg:grid-cols-[1.7fr_1fr]" : ""}`}>
    <h1 className="h1">
      <SplitText>{title}</SplitText>
    </h1>
    {children && <p className="lead enter max-w-[42ch] text-mid lg:pb-2">{children}</p>}
  </div>
);

export const SectionHead: React.FC<{ title: string; children?: React.ReactNode }> = ({ title, children }) => (
  <div className="mb-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-3 lg:mb-14">
    <h2 className="h2 slide-in max-w-[14em]">{title}</h2>
    {children}
  </div>
);

export const LoadError: React.FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => (
  <div role="alert" className="rounded border border-line p-7">
    <p className="font-semibold">{message}</p>
    <button type="button" className="btn btn-line mt-5" onClick={onRetry}>
      Coba lagi
    </button>
  </div>
);
