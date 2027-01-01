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

export const PageHead: React.FC<{ title: string; children?: React.ReactNode }> = ({ title, children }) => (
  <div className="wrap pb-7 pt-28 lg:pb-8 lg:pt-32">
    <h1 className="h1 max-w-[18em]">
      <SplitText>{title}</SplitText>
    </h1>
    {children && <p className="lead enter mt-3 max-w-[64ch] text-mid">{children}</p>}
  </div>
);

export const SectionHead: React.FC<{ title: string; text?: string; children?: React.ReactNode }> = ({ title, text, children }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-x-10 gap-y-1 lg:mb-7">
    <div>
      <h2 className="h2 scan">{title}</h2>
      {text && <p className="mt-2 max-w-[56ch] text-mid">{text}</p>}
    </div>
    {children}
  </div>
);

export const LoadError: React.FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => (
  <div role="alert" className="panel p-7">
    <p className="font-semibold">{message}</p>
    <button type="button" className="btn btn-line mt-5" onClick={onRetry}>
      Coba lagi
    </button>
  </div>
);
