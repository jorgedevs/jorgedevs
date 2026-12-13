// Renders the README images from the HTML templates in this folder, using headless Microsoft Edge.
// Usage: node design/render.mjs [name-filter]
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, "..", "assets");
const edge = process.env.EDGE ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

// Space above every section, in px at the 1200px design width. The section heading images and the
// contact card carry it as a transparent band, so all sections are spaced the same on GitHub.
// The templates receive it as ?gap=.
const SECTION_GAP = 16;
// Half the horizontal gap between the two project cards in a row (transparent, on the inner side).
const CARD_GUTTER = 12;
const headingHeight = (p) => SECTION_GAP + 20 + 8 + 52 + (p.s ? 8 + 28 : 0) + 10;

const sections = {
  "work":    { k: "Portfolio", t: "Things I've designed and built", s: "Cross-platform apps, connected devices and developer samples, all built with .NET." },
  "apps":    { k: "Coming soon", t: "Launching on Google Play", s: "" },
  "stack":   { k: "Skill set", t: "What I build with", s: "" },
};

const buttons = {
  "website":   ["Visit jorgedevs.com", "primary", 200],
  "email":     ["Email me", "ghost", 120],
  "linkedin":  ["LinkedIn", "ghost", 120],
  "youtube":   ["YouTube", "ghost", 120],
  "instagram": ["Instagram", "ghost", 120],
  "hackster":  ["Hackster", "ghost", 120],
  "unsplash":  ["Unsplash", "ghost", 120],
};

const jobs = [
  ["header", "hero.html", 1200, 620],
  ["stack", "stack.html", 1200, 600],
  ["apps-coming-soon", "apps.html", 1200, 310],
  ["contact", `cta.html?gap=${SECTION_GAP}`, 1200, SECTION_GAP + 290],
  // README order: left card first, then right card, three rows.
  ...["jambox", "mystop", "netframes", "pond", "meadow", "yoshipi"].map((id, i) =>
    [`project-${id}`, `project.html?${new URLSearchParams({ id, side: i % 2 ? "right" : "left", gutter: CARD_GUTTER })}`, 600, 540]),
  ...Object.entries(sections).flatMap(([name, p]) => ["dark", "light"].map((mode) =>
    [`section-${name}-${mode}`, `section.html?${new URLSearchParams({ ...p, mode, gap: SECTION_GAP })}`, 1200, headingHeight(p)])),
  ...Object.entries(buttons).map(([name, [label, kind, w]]) =>
    [`link-${name}`, `button.html?${new URLSearchParams({ label, kind })}`, w, 52]),
];

const filter = process.argv[2];
for (const [name, page, w, h] of jobs) {
  if (filter && !name.includes(filter)) continue;
  const profile = mkdtempSync(join(tmpdir(), "edge-render-"));
  const [file, query] = page.split("?");
  const url = pathToFileURL(join(here, file)).href + (query ? `?${query}` : "");
  execFileSync(edge, [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
    `--user-data-dir=${profile}`,
    "--force-device-scale-factor=2",
    "--default-background-color=00000000",
    "--virtual-time-budget=6000",
    `--window-size=${w},${h}`,
    `--screenshot=${join(out, name + ".png")}`,
    url,
  ], { stdio: "ignore" });
  rmSync(profile, { recursive: true, force: true });
  console.log(`rendered ${name}.png (${w}x${h} @2x)`);
}
