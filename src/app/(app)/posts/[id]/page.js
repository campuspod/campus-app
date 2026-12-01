import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getPost } from "@/lib/server/posts";
import { StatePanel } from "@/components/ui/StatePanel";
import { PostCard } from "@/components/feed/PostCard";
import styles from "@/components/feed/feed.module.scss";

export const metadata = { title: "Post" };

export default async function PostPage({ params }) {
  const { id } = await params;
  const user = await requireUser(`/posts/${id}`);
  if (!isReady("database")) {
    return (
      <main id="main" className={styles.postPage} data-themed="true">
        <StatePanel variant="unconfigured" />
      </main>
    );
  }
  let post;
  try {
    post = await getPost(getDb(), user, id);
  } catch {
    return (
      <main id="main" className={styles.postPage} data-themed="true">
        <StatePanel variant="error" />
      </main>
    );
  }
  // Not found and not visible look the same, so hidden posts don't leak.
  if (!post) notFound();
  return (
    <main id="main" className={styles.postPage} data-themed="true">
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link href="/home">Home feed</Link> <span aria-hidden="true">/</span> <span aria-current="page">Post</span>
      </nav>
      <h1 className="visually-hidden">Post by {post.author.name}</h1>
      <PostCard post={post} full />
    </main>
  );
}
