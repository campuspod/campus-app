import styles from "./learning.module.scss";

/**
 * Step indicator for one-step-at-a-time forms (owner request: no long all-at-once forms).
 * `current` is 1-based. Done steps can be revisited through `onGo` when given.
 */
export function WizardSteps({ steps, current, onGo, label = "Progress" }) {
  return (
    <ol className={styles.wizSteps} aria-label={label}>
      {steps.map((s, i) => {
        const n = i + 1;
        const state = n < current ? "done" : n === current ? "current" : "todo";
        const inner = (
          <>
            <span className={styles.wizDot} aria-hidden="true">
              {state === "done" ? (
                <svg viewBox="0 0 24 24" width="14" height="14">
                  <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                n
              )}
            </span>
            <span className={styles.wizLabel}>
              <span className="visually-hidden">
                Step {n} of {steps.length}:{" "}
              </span>
              {s}
              {state === "done" ? <span className="visually-hidden"> (done)</span> : null}
            </span>
          </>
        );
        return (
          <li key={s} className={styles.wizStep} data-state={state} aria-current={state === "current" ? "step" : undefined}>
            {state === "done" && onGo ? (
              <button type="button" className={styles.wizBtn} onClick={() => onGo(n)}>
                {inner}
              </button>
            ) : (
              <span className={styles.wizBtn}>{inner}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
