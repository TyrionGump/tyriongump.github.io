import type { ComponentChildren, JSX } from "preact";

import { nowEntries } from "../../content/personal-page-content";
import { projectIds, projects, type ProjectId } from "../../content/projects";
import { siteIdentity, technologies } from "../../content/site-identity";
import { routeNames, type RouteName } from "../../content/page-metadata";

export interface ConsoleCommandContext {
  clearOutput(): void;
  closeConsole(): void;
  navigateTo(route: RouteName): void;
  openExternalUrl(url: string): void;
}

type HelpGroup = "about" | "work" | "go" | "shell";

interface ConsoleCommand {
  readonly name: string;
  readonly aliases?: readonly string[];
  readonly group: HelpGroup;
  readonly usage?: string;
  readonly run: (argument: string, context: ConsoleCommandContext) => readonly JSX.Element[];
}

export function runConsoleCommand(rawInput: string, context: ConsoleCommandContext): readonly JSX.Element[] {
  const [rawName = "", ...rest] = rawInput.trim().split(/\s+/);
  if (!rawName) return [];

  const name = rawName.toLowerCase();
  const command = findCommand(name);
  if (!command) {
    return [
      warning(
        <>
          zsh: command not found: {name} <span class="console-dim">(try help)</span>
        </>,
      ),
    ];
  }
  return command.run(rest.join(" ").toLowerCase(), context);
}

function findCommand(name: string): ConsoleCommand | undefined {
  return consoleCommands.find((command) => command.name === name || command.aliases?.includes(name) === true);
}

const routeCommands: readonly ConsoleCommand[] = routeNames.map((route) => ({
  name: route,
  group: "go",
  run: (_argument, context) => {
    context.navigateTo(route);
    return [];
  },
}));

const consoleCommands: readonly ConsoleCommand[] = [
  {
    name: "whoami",
    group: "about",
    run: () => [
      highlighted(joinWithSeparators([siteIdentity.handle, siteIdentity.role, siteIdentity.location.toLowerCase()])),
    ],
  },
  {
    name: "stack",
    group: "about",
    run: () => [highlighted(joinWithSeparators(technologies))],
  },
  {
    name: "config",
    group: "about",
    run: () => nowEntries.map((entry) => labelledPair(entry.label, entry.value, entry.isStatus === true)),
  },
  {
    name: "contact",
    group: "about",
    run: () => [
      labelledPair(
        "github",
        <a class="console-accent" href={siteIdentity.githubUrl} target="_blank" rel="noreferrer noopener">
          {siteIdentity.githubLabel}
        </a>,
      ),
      labelledPair(
        "email",
        <a class="console-accent" href={`mailto:${siteIdentity.emailAddress}`}>
          {siteIdentity.emailAddress}
        </a>,
      ),
    ],
  },
  { name: "ls", group: "work", run: () => projectIds.map(projectRow) },
  {
    name: "open",
    group: "work",
    usage: "open <project>",
    run: (argument) => openProject(argument),
  },
  ...routeCommands,
  {
    name: "gh",
    group: "go",
    run: (_argument, context) => {
      context.openExternalUrl(siteIdentity.githubUrl);
      return [plain(<span class="console-dim">opening {siteIdentity.githubLabel}</span>)];
    },
  },
  { name: "help", group: "shell", run: () => helpLines() },
  {
    name: "clear",
    group: "shell",
    run: (_argument, context) => {
      context.clearOutput();
      return [];
    },
  },
  {
    name: "exit",
    aliases: ["close", "q"],
    group: "shell",
    run: (_argument, context) => {
      context.closeConsole();
      return [];
    },
  },
];

function joinWithSeparators(items: readonly string[]): ComponentChildren {
  return items.map((item, index) =>
    index === 0 ? (
      item
    ) : (
      <>
        {" "}
        <Separator /> {item}
      </>
    ),
  );
}

function labelledPair(label: string, value: ComponentChildren, isStatus = false) {
  return plain(
    <span class="console-pair">
      <span class="console-pair-label">{label}</span>
      <span class={`console-pair-value ${isStatus ? "is-status" : ""}`}>{value}</span>
    </span>,
  );
}

function projectRow(id: ProjectId) {
  const project = projects[id];
  return plain(
    <span class="console-project">
      <span class="console-project-name">{project.id}</span>
      <span class="console-project-description">{project.shortDescription}</span>
      <span class="console-project-year">{project.year}</span>
    </span>,
  );
}

function openProject(argument: string): readonly JSX.Element[] {
  const id = projectIds.find((candidate) => candidate === argument);
  if (!id) return [warning(`open: no such project: ${argument || "(none given)"}`)];
  const project = projects[id];
  return [
    plain(
      <>
        <span class="console-accent">{project.id}</span>{" "}
        <span class="console-dim">
          — {project.shortDescription} <Separator /> {project.year}
        </span>
      </>,
    ),
    <div class="console-line console-prose">{project.shellDescription}</div>,
  ];
}

const helpGroupOrder: readonly HelpGroup[] = ["about", "work", "go", "shell"];

function helpLines(): readonly JSX.Element[] {
  return helpGroupOrder.map((group) => {
    const usages = consoleCommands
      .filter((command) => command.group === group)
      .map((command) => command.usage ?? command.name);
    return plain(
      <>
        <span class="console-help-group">{group}</span>
        {joinWithSeparators(usages)}
      </>,
    );
  });
}

function Separator() {
  return <span class="console-separator">·</span>;
}

function plain(content: ComponentChildren) {
  return <div class="console-line">{content}</div>;
}

function highlighted(content: ComponentChildren) {
  return <div class="console-line is-highlighted">{content}</div>;
}

function warning(content: ComponentChildren) {
  return <div class="console-line is-warning">{content}</div>;
}
