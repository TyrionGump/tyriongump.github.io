import {
  contactStatement,
  nowEntries,
  personalBioLead,
  personalBioParagraphs,
  personalByline,
  personalHero,
  type ProseSegment,
} from "../../content/personal-page-content";
import { projectsNewestFirst } from "../../content/projects";
import { siteIdentity } from "../../content/site-identity";
import { routeHref } from "../../content/page-metadata";
import { SiteFooter } from "../../components/footer/site-footer";

function ProseRun({ segment }: { segment: ProseSegment }) {
  if (!segment.opensConsole) return <>{segment.text}</>;
  return (
    <button class="personal-console-trigger" type="button" data-console-trigger>
      {segment.text}
    </button>
  );
}

function NowBlock() {
  return (
    <div class="personal-band-column">
      <h2 class="personal-section-label">Now</h2>
      <dl class="personal-now">
        {nowEntries.map((entry) => (
          <>
            <dt class="personal-now-label">{entry.label}</dt>
            <dd class={`personal-now-value ${entry.isStatus ? "is-status" : ""}`}>{entry.value}</dd>
          </>
        ))}
      </dl>
    </div>
  );
}

function ProjectsBlock() {
  return (
    <div class="personal-band-column">
      <h2 class="personal-section-label">Projects</h2>
      <ul class="personal-projects">
        {projectsNewestFirst.map((project) => (
          <li class="personal-project">
            <span class="personal-project-name">{project.id}</span>
            <span class="personal-project-description">{project.shortDescription}</span>
            <span class="personal-project-year">{project.year}</span>
          </li>
        ))}
      </ul>
      <p class="personal-projects-note">
        the full log lives on{" "}
        <a class="personal-inline-link" href={routeHref("work")}>
          work
        </a>
      </p>
    </div>
  );
}

export function PersonalPage() {
  return (
    <div class="personal-page-frame site-column site-viewport-fill">
      <h1 class="personal-hero">{personalHero}</h1>
      <p class="personal-byline">{personalByline}</p>

      <div class="personal-bio">
        <p class="personal-bio-lead">{personalBioLead}</p>
        {personalBioParagraphs.map((runs) => (
          <p class="personal-bio-paragraph">
            {runs.map((segment) => (
              <ProseRun segment={segment} />
            ))}
          </p>
        ))}
      </div>

      <div class="personal-band">
        <NowBlock />
        <ProjectsBlock />
      </div>

      <div class="personal-contact">
        <p class="personal-contact-statement">{contactStatement}</p>
        <div class="personal-contact-links">
          <a class="personal-contact-link" href={siteIdentity.githubUrl} target="_blank" rel="noreferrer noopener">
            {siteIdentity.githubLabel}
          </a>
          <a class="personal-contact-link" href={`mailto:${siteIdentity.emailAddress}`}>
            {siteIdentity.emailAddress}
          </a>
        </div>
      </div>

      <div class="personal-footer">
        <SiteFooter destination="work" />
      </div>
    </div>
  );
}
