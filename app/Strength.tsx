"use client";

import { useEffect, useState } from "react";
import type { ZxcvbnFactory } from "@zxcvbn-ts/core";

const RATINGS = ["Very weak", "Weak", "Fair", "Good", "Strong"];
/** Below this, a password gets a warning. */
const ENOUGH = 3;

let loading: Promise<ZxcvbnFactory> | undefined;

/** The word lists are large: they are fetched only when a password is wanted. */
function load() {
  loading ??= Promise.all([
    import("@zxcvbn-ts/core"),
    import("@zxcvbn-ts/language-common"),
    import("@zxcvbn-ts/language-en"),
  ]).then(
    ([core, common, en]) =>
      new core.ZxcvbnFactory({
        dictionary: { ...common.dictionary, ...en.dictionary },
        graphs: common.adjacencyGraphs,
        translations: en.translations,
      }),
  );
  loading.catch(() => (loading = undefined));
  return loading;
}

export type Rating = { failed: true } | { failed?: false; score: number; advice: string | null };

/**
 * How hard the password is to guess, allowing for common words and patterns. Undefined until first
 * measured; while the next measurement is under way, the last one stays.
 */
export function useStrength(password: string, wanted: boolean): Rating | undefined {
  const [rated, setRated] = useState<{ score: number; advice: string | null }>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!wanted) return;
    let stale = false;
    setFailed(false);
    load().then(
      (rater) => {
        if (stale || !password) return;
        const { score, feedback } = rater.check(password);
        setRated({ score, advice: feedback.warning });
      },
      () => !stale && setFailed(true),
    );
    return () => {
      stale = true;
    };
  }, [password, wanted]);

  if (!password) return;
  if (failed) return { failed: true };
  return rated;
}

export const isWeak = (score: number) => score < ENOUGH;

/** A word and a line along the bottom of the password field. */
export default function Strength({ rating }: { rating: Rating }) {
  if (rating.failed) return <span className="strength">Not measured</span>;
  const { score } = rating;
  return (
    <span className="strength" data-score={score}>
      {RATINGS[score]}
      <span
        className="line"
        role="meter"
        aria-label="Password strength"
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={score}
        aria-valuetext={RATINGS[score]}
        style={{ width: `${Math.max(score, 0.5) * 25}%` }}
      />
    </span>
  );
}
