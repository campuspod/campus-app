"use client";

import { useState } from "react";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import { formatDateTime } from "@/lib/shared/format";
import styles from "./revision.module.scss";

const RATINGS = [
  ["hard", "Hard"],
  ["ok", "OK"],
  ["easy", "Easy"],
];

/** F24: answer a due quiz question from memory; the server scores it and only then reveals the key. */
export function RecallCard({ item }) {
  const [choice, setChoice] = useState("");
  const [rating, setRating] = useState(null);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  const [result, setResult] = useState(null);
  const name = `recall-${item.item}`;

  async function submit(e) {
    e.preventDefault();
    if (!choice) {
      setAlert({ tone: "error", message: "Pick an answer first." });
      return;
    }
    setBusy(true);
    setAlert(null);
    const res = await postJson("/api/revision", { item: item.item, optionId: choice, rating });
    setBusy(false);
    if (!res.ok) setAlert({ tone: res.tone, message: res.message });
    else setResult(res.data);
  }

  return (
    <form className={styles.recall} onSubmit={submit} aria-describedby={`${name}-src`}>
      <fieldset disabled={busy || Boolean(result)}>
        <legend className={styles.prompt}>{item.prompt}</legend>
        <p id={`${name}-src`} className={styles.source}>
          {item.skill} · from {item.source}
        </p>
        <div className={styles.options}>
          {item.options.map((o) => {
            const mark = result ? (o.id === result.correctOptionId ? "correct" : o.id === choice ? "wrong" : undefined) : undefined;
            return (
              <label key={o.id} className={styles.option} data-checked={choice === o.id || undefined} data-mark={mark}>
                <input type="radio" name={name} value={o.id} checked={choice === o.id} onChange={() => setChoice(o.id)} />
                <span>{o.text}</span>
                {mark === "correct" ? <span className={styles.markText}>Correct answer</span> : null}
                {mark === "wrong" ? <span className={styles.markText}>Your answer</span> : null}
              </label>
            );
          })}
        </div>
        {!result ? (
          <div className={styles.ratingRow}>
            <span className={styles.source} id={`${name}-rate`}>
              How did it feel? (optional)
            </span>
            <div role="group" aria-labelledby={`${name}-rate`} className={styles.ratings}>
              {RATINGS.map(([v, label]) => (
                <button key={v} type="button" className="btn btn-outline btn-sm" aria-pressed={rating === v} onClick={() => setRating(rating === v ? null : v)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </fieldset>
      <FormAlert alert={alert} />
      {result ? (
        <div className={styles.result} role="status">
          <p className={styles.verdict} data-correct={result.correct || undefined}>
            {result.correct ? "Correct. Nice recall." : "Not this time. It comes back tomorrow."}
          </p>
          {result.explanation ? <p className={styles.explanation}>{result.explanation}</p> : null}
          {result.nextDue ? <p className={styles.source}>Next review {formatDateTime(result.nextDue)}</p> : null}
        </div>
      ) : (
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Checking…" : "Check answer"}
        </button>
      )}
    </form>
  );
}
