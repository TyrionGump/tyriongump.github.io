import {
  contactStatement,
  nowEntries,
  personalBioLead,
  personalBioParagraphs,
  personalByline,
  personalHero,
  type ProseSegment,
} from "#content/personal-page-content";
import { projectsNewestFirst } from "#content/projects";
import { siteIdentity } from "#content/site-identity";
import { routeHref } from "#content/page-metadata";
import { SiteFooter } from "#components/site-footer/site-footer";
import { strictClassNames } from "#lib/strict-class-names";
import classNames from "./personal-page.module.css";

const styles = strictClassNames(classNames);

export function PersonalPage() {
  return (
    <div class={`${styles.root} site-column site-viewport-fill`}>
      <h1 class={styles.hero}>{personalHero}</h1>
      <p class={styles.byline}>{personalByline}</p>

      <div class={styles.bio}>
        <p class={styles.bioLead}>{personalBioLead}</p>
        {personalBioParagraphs.map((runs) => (
          <p class={styles.bioParagraph}>
            {runs.map((segment) => (
              <ProseRun segment={segment} />
            ))}
          </p>
        ))}
      </div>

      <div class={styles.band}>
        <NowBlock />
        <ProjectsBlock />
      </div>

      <div class={styles.contact}>
        <p class={styles.contactStatement}>{contactStatement}</p>
        <div class={styles.contactLinks}>
          <a class={styles.contactLink} href={siteIdentity.githubUrl} target="_blank" rel="noreferrer noopener">
            {siteIdentity.githubLabel}
          </a>
          <a class={styles.contactLink} href={`mailto:${siteIdentity.emailAddress}`}>
            {siteIdentity.emailAddress}
          </a>
        </div>
      </div>

      <div class={styles.footer}>
        <SiteFooter destination="work" />
      </div>
    </div>
  );
}

function ProseRun({ segment }: { segment: ProseSegment }) {
  if (!segment.opensConsole) return <>{segment.text}</>;
  return (
    <button class={styles.consoleTrigger} type="button" data-console-trigger>
      {segment.text}
    </button>
  );
}

function NowBlock() {
  return (
    <div class={styles.bandColumn}>
      <h2 class={styles.sectionLabel}>Now</h2>
      <dl class={styles.now}>
        {nowEntries.map((entry) => (
          <>
            <dt class={styles.nowLabel}>{entry.label}</dt>
            <dd class={entry.isStatus ? `${styles.nowValue} ${styles.nowValueStatus}` : styles.nowValue}>
              {entry.value}
            </dd>
          </>
        ))}
      </dl>
    </div>
  );
}

function ProjectsBlock() {
  return (
    <div class={styles.bandColumn}>
      <h2 class={styles.sectionLabel}>Projects</h2>
      <ul class={styles.projects}>
        {projectsNewestFirst.map((project) => (
          <li class={styles.project}>
            <span class={styles.projectName}>{project.id}</span>
            <span class={styles.projectDescription}>{project.shortDescription}</span>
            <span class={styles.projectYear}>{project.year}</span>
          </li>
        ))}
      </ul>
      <p class={styles.projectsNote}>
        the full log lives on{" "}
        <a class={styles.inlineLink} href={routeHref("work")}>
          work
        </a>
      </p>
    </div>
  );
}
