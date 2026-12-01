import Image from "next/image";
import Link from "next/link";
import { DEFAULT_BRAND } from "@/lib/shared/site";
import lockup from "../../../public/brand/campus-pod-logo.png";
import mark from "../../../public/brand/campus-pod-mark.png";
import styles from "./Logo.module.scss";

/** The CP monogram on its own (pencil-tip "CP"). Decorative. */
export function LogoMark({ size = 36 }) {
  return <Image src={mark} alt="" height={size} style={{ width: "auto", height: size }} priority />;
}

/**
 * Brand logo linking home. Uses the uploaded Campus Pod lockup; if an admin
 * renames the site in the CMS, it shows the monogram beside the live name so
 * the logo never contradicts the published brand.
 */
export function Logo({ wordmark, href = "/", size = "md" }) {
  const isDefault = wordmark.trim().toLowerCase() === DEFAULT_BRAND.wordmark.toLowerCase();
  return (
    <Link href={href} className={styles.logo} data-size={size} aria-label={`${wordmark} home`}>
      {isDefault ? (
        <Image src={lockup} alt="" className={styles.lockup} sizes="(max-width: 600px) 160px, 260px" priority />
      ) : (
        <>
          <Image src={mark} alt="" className={styles.mark} sizes="80px" priority />
          <span className={styles.word}>{wordmark}</span>
        </>
      )}
    </Link>
  );
}
