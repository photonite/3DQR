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

/** How hard the password is to guess, allowing for common words and patterns. */
export default function Strength({ password }: { password: string }) {
  const [rated, setRated] = useState<{ of: string; score: number; advice: string | null }>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stale = false;
    load().then(
      (rater) => {
        if (stale || !password) return;
        const { score, feedback } = rater.check(password);
        setRated({ of: password, score, advice: feedback.warning });
      },
      () => !stale && setFailed(true),
    );
    return () => {
      stale = true;
    };
  }, [password]);

  if (!password) return null;
  if (failed) return <p id="strength">The password's strength could not be measured.</p>;
  if (rated?.of !== password) return <p id="strength">Measuring the password…</p>;
  const { score, advice } = rated;
  return (
    <div id="strength">
      <meter min={0} max={4} low={2} high={ENOUGH} optimum={4} value={Math.max(score, 0.25)} aria-label="Password strength" />
      <span>Strength: {RATINGS[score]}</span>
      {score < ENOUGH && (
        <p className="warning">
          Weak password: anyone with a picture of the code can keep guessing it.{advice && ` ${advice}`}
        </p>
      )}
    </div>
  );
}
