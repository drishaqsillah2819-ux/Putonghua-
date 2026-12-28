import type { ToneNumber } from '../types/studio';
import { getToneMeta } from '../utils/studioMath';
import { toSimplified } from '../utils/t2s';

interface ToneTextProps {
  simplified: string;
  tones: ToneNumber[];
  className?: string;
}

export function ToneText({
  simplified,
  tones,
  className = '',
}: ToneTextProps) {
  const source = toSimplified(simplified);
  const chars = Array.from(source);

  return (
    <span className={`font-zh ${className}`}>
      {chars.map((ch, idx) => {
        const tone = tones[idx] ?? 5;
        const meta = getToneMeta(tone);
        return (
          <span
            key={`${ch}-${idx}`}
            className={meta.textClass}
            title={`${ch} · ${meta.label}`}
          >
            {ch}
          </span>
        );
      })}
    </span>
  );
}
