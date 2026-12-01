import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isReady } from "@/lib/server/readiness";
import { getMemberProfile } from "@/lib/server/profiles";
import { connectionState, mutualCount } from "@/lib/server/connections";
import { profileHeadline } from "@/lib/shared/profile-rules";
import { StatePanel } from "@/components/ui/StatePanel";
import { Icon } from "@/components/admin/icons";
import { Avatar } from "@/components/app/Avatar";
import { ConnectButton } from "@/components/profile/ConnectButton";
import styles from "@/components/profile/profile.module.scss";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "projects", label: "Projects" },
  { key: "achievements", label: "Achievements" },
  { key: "certificates", label: "Certificates" },
];

export async function generateMetadata() {
  // Profiles are private to members; never expose names in titles shared outside.
  return { title: "Member profile" };
}

function ExternalLink({ href, children }) {
  const external = href.startsWith("https://");
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow">
      {children}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  ) : (
    <Link href={href}>{children}</Link>
  );
}

function ProjectCard({ project }) {
  return (
    <article className={styles.projectCard}>
      <div className={styles.projectCover} aria-hidden="true">
        <span>{project.title.slice(0, 1).toUpperCase()}</span>
      </div>
      <div className={styles.projectBody}>
        <h3 className={styles.projectTitle}>{project.title}</h3>
        {project.description ? <p className={styles.projectText}>{project.description}</p> : null}
        {project.link ? (
          <p className={styles.projectLink}>
            <ExternalLink href={project.link}>View project</ExternalLink>
          </p>
        ) : null}
      </div>
    </article>
  );
}

function Empty({ text }) {
  return <p className={styles.emptyText}>{text}</p>;
}

export default async function MemberProfilePage({ params, searchParams }) {
  const viewer = await requireUser("/profile");
  const { id } = await params;
  const sp = await searchParams;
  const tab = TABS.some((t) => t.key === sp?.tab) ? sp.tab : "overview";

  if (!isReady("database")) {
    return (
      <main id="main" className={styles.profilePage} data-themed="true">
        <StatePanel variant="unconfigured" />
      </main>
    );
  }
  let profile, state, mutual;
  try {
    const db = getDb();
    profile = await getMemberProfile(db, id);
    if (profile) [state, mutual] = await Promise.all([connectionState(db, viewer.id, id), mutualCount(db, viewer.id, id)]);
  } catch {
    return (
      <main id="main" className={styles.profilePage} data-themed="true">
        <StatePanel variant="error" />
      </main>
    );
  }
  if (!profile) notFound();
  const own = state === "self";
  const headline = profileHeadline(profile);
  const base = `/profile/${profile.id}`;

  // F33: admins have a staff profile — name, photo, Admin badge, designation, bio, LinkedIn. No student sections.
  if (profile.admin) {
    return (
      <main id="main" className={styles.profilePage} data-themed="true">
        <section className={styles.header} aria-labelledby="member-name">
          <div className={styles.banner} aria-hidden="true" />
          <div className={styles.headerBody}>
            <div className={styles.bigAvatar}>
              <Avatar name={profile.name} image={profile.image} size={180} />
            </div>
            <div className={styles.identity}>
              <h1 id="member-name" className={styles.name}>
                {profile.name} <span className={styles.adminBadge}>Admin</span>
              </h1>
              <p className={styles.headline}>{profile.title}</p>
              <p className={styles.metaLine}>
                <Icon name="shield" size={18} /> Campus Pod team
              </p>
            </div>
            <div className={styles.headerAction}>
              {own ? (
                <Link href="/admin/profile" className="btn btn-outline">
                  Edit profile
                </Link>
              ) : (
                <Link href={`/messages?kind=direct&id=${profile.id}`} className="btn btn-outline">
                  <Icon name="chat" size={20} /> Message
                </Link>
              )}
            </div>
          </div>
        </section>
        <section className={styles.panel} aria-labelledby="staff-about">
          <h2 id="staff-about" className={styles.panelTitle}>
            About
          </h2>
          {profile.about ? <p className={styles.about}>{profile.about}</p> : <Empty text="No bio added yet." />}
          {profile.linkedin ? (
            <p className={styles.metaLine}>
              <Icon name="link" size={18} /> <ExternalLink href={profile.linkedin}>LinkedIn</ExternalLink>
            </p>
          ) : null}
        </section>
      </main>
    );
  }

  return (
    <main id="main" className={styles.profilePage} data-themed="true">
      <section className={styles.header} aria-labelledby="member-name">
        <div className={styles.banner} aria-hidden="true" />
        <div className={styles.headerBody}>
          <div className={styles.bigAvatar}>
            <Avatar name={profile.name} image={profile.image} size={180} />
          </div>
          <div className={styles.identity}>
            <h1 id="member-name" className={styles.name}>
              {profile.name}
            </h1>
            {headline ? <p className={styles.headline}>{headline}</p> : null}
            {profile.college ? (
              <p className={styles.metaLine}>
                <Icon name="shield" size={18} /> {profile.college.name}
                <span className="visually-hidden"> (verified college)</span>
              </p>
            ) : null}
            {profile.city ? (
              <p className={styles.metaLine}>
                <Icon name="pin" size={18} /> {profile.city}
              </p>
            ) : null}
            {!own ? (
              <p className={styles.mutual}>
                {mutual} mutual {mutual === 1 ? "connection" : "connections"}
              </p>
            ) : null}
          </div>
          <div className={styles.headerAction}>
            {own ? (
              <Link href="/profile/setup" className="btn btn-outline">
                Edit profile
              </Link>
            ) : (
              <>
                <ConnectButton userId={profile.id} initialState={state} name={profile.name} />
                <Link href={`/messages?kind=direct&id=${profile.id}`} className="btn btn-outline">
                  <Icon name="chat" size={20} /> Message
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <nav className={styles.tabs} aria-label="Profile sections">
        {TABS.map((t) => (
          <Link key={t.key} href={t.key === "overview" ? base : `${base}?tab=${t.key}`} className={styles.tab} aria-current={t.key === tab ? "page" : undefined}>
            {t.label}
          </Link>
        ))}
      </nav>

      {own && !profile.completed ? (
        <StatePanel variant="empty" title="Your profile is empty" body="Add your skills, projects and links so teammates can find you." action={{ href: "/profile/setup", label: "Set up profile" }} />
      ) : null}

      {tab === "overview" ? (
        <div className={styles.overview}>
          <div className={styles.mainCol}>
            <section className={styles.panel} aria-labelledby="featured">
              <h2 id="featured" className={styles.panelTitle}>
                Featured projects
              </h2>
              {profile.projects.length ? (
                <div className={styles.projectGrid}>
                  {profile.projects.slice(0, 2).map((p) => (
                    <ProjectCard key={p.id} project={p} />
                  ))}
                </div>
              ) : (
                <Empty text="No projects added yet." />
              )}
            </section>
            <section className={styles.panel} aria-labelledby="achievements-title">
              <h2 id="achievements-title" className={styles.panelTitle}>
                <Icon name="trophy" size={24} /> Achievements
              </h2>
              {profile.achievements.length ? (
                <ul className={styles.pills}>
                  {profile.achievements.map((a) => (
                    <li key={a.id} className={styles.pill}>
                      {a.title}
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty text="No achievements added yet." />
              )}
            </section>
          </div>
          <div className={styles.sideCol}>
            <section className={styles.panel} aria-labelledby="about-title">
              <h2 id="about-title" className={styles.panelTitle}>
                About
              </h2>
              {profile.about ? <p className={styles.about}>{profile.about}</p> : <Empty text="Nothing here yet." />}
            </section>
            <section className={styles.panel} aria-labelledby="skills-title">
              <h2 id="skills-title" className={styles.panelTitle}>
                Skills
              </h2>
              {profile.skills.length ? (
                <ul className={styles.pills}>
                  {profile.skills.map((s) => (
                    <li key={s} className={styles.skill}>
                      <Link href={`/students?scope=all&q=${encodeURIComponent(s)}`}>{s}</Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty text="No skills added yet." />
              )}
            </section>
            <section className={styles.panel} aria-labelledby="links-title">
              <h2 id="links-title" className={styles.panelTitle}>
                Links
              </h2>
              {profile.github || profile.linkedin ? (
                <ul className={styles.links}>
                  {profile.github ? (
                    <li>
                      <ExternalLink href={profile.github}>
                        <Icon name="code" size={20} /> GitHub <Icon name="external" size={18} className={styles.ext} />
                      </ExternalLink>
                    </li>
                  ) : null}
                  {profile.linkedin ? (
                    <li>
                      <ExternalLink href={profile.linkedin}>
                        <Icon name="briefcase" size={20} /> LinkedIn <Icon name="external" size={18} className={styles.ext} />
                      </ExternalLink>
                    </li>
                  ) : null}
                </ul>
              ) : (
                <Empty text="No links added yet." />
              )}
            </section>
          </div>
        </div>
      ) : null}

      {tab === "projects" ? (
        <section className={styles.panel} aria-label="Projects">
          {profile.projects.length ? (
            <div className={styles.projectGrid}>
              {profile.projects.map((p) => (
                <ProjectCard key={p.id} project={p} />
              ))}
            </div>
          ) : (
            <Empty text="No projects added yet." />
          )}
        </section>
      ) : null}

      {tab === "achievements" ? (
        <section className={styles.panel} aria-label="Achievements">
          {profile.achievements.length ? (
            <ul className={styles.list}>
              {profile.achievements.map((a) => (
                <li key={a.id}>
                  <Icon name="trophy" size={20} /> {a.title}
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="No achievements added yet." />
          )}
        </section>
      ) : null}

      {tab === "certificates" ? (
        <section className={styles.panel} aria-label="Certificates">
          {profile.certificates.length ? (
            <ul className={styles.list}>
              {profile.certificates.map((c) => (
                <li key={c.id}>
                  <Icon name="award" size={20} /> {c.name}
                  {c.issuer ? <span className={styles.issuer}> · {c.issuer}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="No certificates added yet." />
          )}
        </section>
      ) : null}
    </main>
  );
}
