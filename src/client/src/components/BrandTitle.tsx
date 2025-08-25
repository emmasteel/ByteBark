import React from 'react';

type BrandTitleProps = {
  text?: string;
  emoji?: string;
};

// Renders brand title with per-word styling: first letter large, next three slightly smaller (all uppercase via CSS)
export const BrandTitle: React.FC<BrandTitleProps> = ({ text = 'Byte Bark', emoji = '🐺' }) => {
  const words = text.trim().split(/\s+/);

  return (
    <>
      {emoji && (
        <span className="brand-emoji" role="img" aria-hidden="true">
          {emoji}
        </span>
      )}
      <span className="brand-words">
        {words.map((w, i) => {
          const first = w.slice(0, 1);
          const next3 = w.slice(1, 4);
          const rest = w.slice(4);
          return (
            <span className="word" key={`${w}-${i}`}>
              <span className="word-first">{first}</span>
              {next3 && <span className="word-next3">{next3}</span>}
              {rest && <span className="word-rest">{rest}</span>}
              {i < words.length - 1 ? <span className="word-space"> </span> : null}
            </span>
          );
        })}
      </span>
    </>
  );
};

export default BrandTitle;
