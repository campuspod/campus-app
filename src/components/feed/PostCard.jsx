import Link from "next/link";
import { Avatar } from "@/components/app/Avatar";
import { LinkifiedText, relativeTime } from "./LinkifiedText";
import { DeleteComment, PostActions, PostMenu } from "./PostActions";
import { Icon } from "@/components/admin/icons";
import { PollWidget } from "./PollWidget";
import styles from "./feed.module.scss";

const LANG_LABEL = { javascript: "JavaScript", python: "Python", java: "Java", cpp: "C++", c: "C", html: "HTML", css: "CSS", sql: "SQL", other: "Code" };

/** S02 post card. `full` shows every comment (post page). */
export function PostCard({ post, full = false }) {
  const time = relativeTime(post.createdAt);
  return (
    <article className={styles.card} aria-labelledby={`post-${post.id}-author`}>
      <header className={styles.head}>
        <Avatar name={post.author.name} image={post.author.image} size={52} />
        <div className={styles.who}>
          <Link id={`post-${post.id}-author`} href={`/profile/${post.author.id}`} className={styles.name}>
            {post.author.name}
          </Link>
          {post.author.admin ? <span className={styles.adminBadge}>Admin</span> : null}
          <p className={styles.meta}>
            {post.author.admin ? `${post.author.title} · ` : post.author.program ? `${post.author.program} student · ` : ""}
            <Link href={`/posts/${post.id}`} className={styles.time}>
              <time dateTime={post.createdAt}>{time}</time>
            </Link>
          </p>
        </div>
        <PostMenu postId={post.id} mine={post.mine} afterDelete={full ? "/home" : undefined} />
      </header>
      {post.kind === "achievement" && post.achievement ? (
        <div className={styles.achievement}>
          <span className={styles.achIcon}>
            <Icon name="trophy" size={26} />
          </span>
          <div>
            <p className={styles.achLabel}>Achievement</p>
            <p className={styles.achTitle}>{post.achievement.title}</p>
            {post.achievement.link ? (
              <a href={post.achievement.link} className={styles.achLink} {...(post.achievement.link.startsWith("https://") ? { target: "_blank", rel: "nofollow ugc noopener noreferrer" } : {})}>
                View proof <Icon name="external" size={14} />
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
      {post.text ? <LinkifiedText text={post.text} className={post.kind === "poll" ? styles.question : styles.text} /> : null}
      {post.kind === "photo" && post.photo ? (
        <figure className={styles.photo}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={post.photo.src} alt={post.photo.alt || `Photo shared by ${post.author.name}`} width={post.photo.width || undefined} height={post.photo.height || undefined} loading="lazy" decoding="async" />
        </figure>
      ) : null}
      {post.kind === "code" && post.code ? (
        <figure className={styles.code}>
          <figcaption>{LANG_LABEL[post.code.language] || "Code"}</figcaption>
          <pre>
            <code>{post.code.source}</code>
          </pre>
        </figure>
      ) : null}
      {post.kind === "poll" && post.poll ? <PollWidget postId={post.id} poll={post.poll} mine={post.mine} /> : null}
      <PostActions postId={post.id} liked={post.liked} likeCount={post.likeCount} commentCount={post.commentCount} focusComment={full} />
      {post.comments.length ? (
        <ul className={styles.comments}>
          {post.comments.map((c) => (
            <li key={c.id} className={styles.comment}>
              <Avatar name={c.author.name} image={c.author.image} size={32} />
              <div className={styles.commentBody}>
                <p>
                  <Link href={`/profile/${c.author.id}`} className={styles.commentName}>
                    {c.author.name}
                  </Link>
                  {c.author.admin ? <span className={styles.adminBadge}>Admin</span> : null}{" "}
                  <span className={styles.meta}>{relativeTime(c.createdAt)}</span>
                </p>
                <LinkifiedText text={c.text} className={styles.commentText} />
                {c.canDelete ? <DeleteComment postId={post.id} commentId={c.id} /> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {!full && post.commentCount > post.comments.length ? (
        <Link href={`/posts/${post.id}`} className={styles.viewAll}>
          View all {post.commentCount} comments
        </Link>
      ) : null}
    </article>
  );
}
