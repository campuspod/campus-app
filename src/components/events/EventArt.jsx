import { Icon } from "@/components/admin/icons";
import styles from "./events.module.scss";

const ICON = {
  culture: "megaphone",
  technology: "laptop",
  workshop: "doc",
  environment: "pin",
  sports: "trophy",
  career: "briefcase",
  social: "people",
};

/** Generic category panel (no uploads, never a per-event image). Decorative. */
export function EventArt({ category, size = 64 }) {
  return (
    <div className={styles.art} data-category={category} aria-hidden="true">
      <span className={styles.artCircle} />
      <Icon name={ICON[category] || "calendar"} size={size} />
    </div>
  );
}
