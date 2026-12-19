import type { CSSProperties, ElementType } from "react";

type RevealTextProps = {
  /** Words wrapped in *asterisks* are set in the italic serif. A "\n" forces a line break. */
  text: string;
  as?: ElementType;
  className?: string;
  id?: string;
  /** Extra delay before the first word, in ms. */
  delay?: number;
};

/**
 * A heading whose words rise one after another out of their own masks when it scrolls into view
 * (via ScrollAnimator, data-animate="words"). Screen readers get the plain sentence once.
 */
export default function RevealText({ text, as: Tag = "span", className, id, delay = 0 }: RevealTextProps) {
  const plain = text.replace(/\*/g, "").replace(/\n/g, " ");
  let wordIndex = 0;

  const lines = text.split("\n").map((line, lineIndex) => {
    const parts = line.split(/(\*[^*]+\*)/g).filter(Boolean);
    const words = parts.flatMap((part) => {
      const em = part.startsWith("*") && part.endsWith("*");
      return (em ? part.slice(1, -1) : part)
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => ({ word, em }));
    });
    return (
      <span key={lineIndex} className="rt__line">
        {words.map(({ word, em }, index) => {
          const w = wordIndex++;
          return (
            <span key={index}>
              <span className="rw" style={{ "--w": w } as CSSProperties}>
                <span>{em ? <em>{word}</em> : word}</span>
              </span>
              {index < words.length - 1 ? " " : null}
            </span>
          );
        })}
      </span>
    );
  });

  return (
    <Tag
      id={id}
      className={`rt ${className ?? ""}`.trim()}
      data-animate="words"
      style={delay ? ({ "--d": `${delay}ms` } as CSSProperties) : undefined}
    >
      <span className="sr-only">{plain}</span>
      <span aria-hidden="true">{lines}</span>
    </Tag>
  );
}
