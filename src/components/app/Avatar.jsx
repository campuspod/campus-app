import { initials } from "@/lib/shared/profile-rules";
import styles from "./Avatar.module.scss";

/** Member photo when uploads exist; otherwise initials. Decorative unless `label` is given. */
export function Avatar({ name, image, size = 40, label }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.38) };
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={styles.avatar} src={image} alt={label || ""} style={style} width={size} height={size} />;
  }
  return (
    <span className={styles.avatar} style={style} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : "true"}>
      {initials(name)}
    </span>
  );
}
