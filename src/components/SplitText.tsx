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
  const words = children.split(" ");
  return (
    <p className={className}>
      {words.map((word, i) => {
        const start = 8 + (i / words.length) * 26;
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
