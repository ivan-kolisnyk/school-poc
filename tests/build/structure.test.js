// Site structure (DESIGN.md 10.2): drafts, the Learning section's classrooms and the Get Involved
// council pages. Template behaviour is checked on fixtures (tests/fixtures/structure) so editors
// can change the real pages freely; the real pages are checked against their own files.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { build, page, buildLog } from "../helpers/build.js";
import { root, readFrontMatter, pageFile } from "../helpers/content.js";

const text = (el) => el.text.replace(/\s+/g, " ").trim();
const PREFIX = "/school-poc";
const strings = JSON.parse(readFileSync(path.join(root, "src/_settings/strings.en.json"), "utf8"));

const out = await build();
const fx = await build({ name: "structure", env: { PAGES_FIXTURES_DIR: "tests/fixtures/structure", STAFF_FIXTURES_DIR: "tests/fixtures/staff" } });
const f = (url) => page(pageFile(url), "structure");

// ---------- Drafts ----------

test("a draft page is not built and is not in any menu", () => {
  assert.equal(existsSync(path.join(fx, "fixture-pages/draft-page/index.html")), false);
  assert.equal(existsSync(path.join(fx, "fixture-pages/classroom-draft/index.html")), false);
  const nav = f("/").querySelector("header nav");
  assert.ok(!nav.querySelectorAll("a").map(text).includes("Fixture draft page"));
  assert.ok(!text(f("/learning/classrooms/").querySelector("main")).includes("Fixture draft class"));
});

test("the real site's drafts are not built", () => {
  const drafts = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory() && !e.name.startsWith("_")) walk(p);
      else if (e.name.endsWith(".md") && readFrontMatter(p).data.draft === true) drafts.push(p);
    }
  };
  walk(path.join(root, "src"));
  for (const file of drafts) {
    const rel = path.relative(path.join(root, "src"), file).replace(/\.md$/, "");
    const url = rel.endsWith("index") ? rel.slice(0, -5) : `${rel}/`;
    assert.equal(existsSync(path.join(out, url, "index.html")), false, `${rel} is a draft but was built`);
  }
});

// ---------- Classrooms ----------

test("a classroom shows its team from the staff directory, in the order picked", () => {
  const main = f("/fixture-pages/classroom/").querySelector("main");
  const names = main.querySelectorAll(".classroom-team .staff-card__name").map(text);
  assert.deepEqual(names, ["Ms. Fixture Photo", "Ms. Fixture Email"]);
  assert.equal(text(main.querySelector(".classroom-team h2")), strings.classrooms.teamHeading);
  assert.ok(main.querySelector('.classroom-team a[href="mailto:fixture.email@cps.edu"]'), "email from the staff entry");
  assert.match(buildLog("structure"), /\[classrooms\].*classroom\.md: team member not in the staff directory: src\/staff\/people\/left-the-school\.md/);
});

test("a classroom: breadcrumb, photo slot, the teacher's message under its own heading", () => {
  const p = f("/fixture-pages/classroom/");
  assert.deepEqual(p.querySelectorAll(".breadcrumb a").map(text), ["Home", "Learning", "Classrooms"]);
  const body = p.querySelector("main .page-body");
  assert.equal(body.querySelector(".page-photo .ph").getAttribute("aria-label"), "Photo placeholder: Fixture class at work");
  assert.deepEqual(body.querySelectorAll("h2, h3").map((h) => [h.tagName, text(h)]),
    [["H2", strings.classrooms.messageHeading], ["H3", "Welcome to our class"]]);
  assert.equal(p.querySelectorAll("h1").length, 1);
  assert.equal(p.querySelector("main .post__back a").getAttribute("href"), `${PREFIX}/learning/classrooms/`);
});

test("an empty classroom hides its message and team, headings included", () => {
  const main = f("/fixture-pages/classroom-empty/").querySelector("main");
  assert.equal(main.querySelector(".classroom-team"), null);
  assert.equal(main.querySelectorAll(".page-body h2").length, 0);
  assert.equal(main.querySelector(".page-photo"), null);
});

test("the Classrooms page lists published classes in order, each with its lead teacher", () => {
  const rows = f("/learning/classrooms/").querySelectorAll("main .link-rows a");
  const titles = rows.map((a) => text(a.querySelector(".link-row__title")));
  assert.equal(titles[0], "Fixture class", "the lowest order comes first");
  assert.equal(titles.at(-1), "Fixture empty class", "the highest order comes last");
  assert.equal(text(rows[0].querySelector(".link-row__intro")), "Ms. Fixture Photo");
  assert.equal(rows.at(-1).querySelector(".link-row__intro"), null);
});

test("classrooms stay out of the Learning dropdown", () => {
  const sub = f("/").querySelectorAll("#subnav-learning a").map(text);
  assert.ok(sub.includes("Classrooms"));
  assert.ok(!sub.includes("Fixture class"));
});

test("every real classroom page lists its team, and the Classrooms page lists every class", () => {
  const dir = path.join(root, "src/learning/classrooms");
  const listed = page("learning/classrooms/index.html").querySelectorAll("main .link-rows a").map((a) => a.getAttribute("href"));
  for (const file of readdirSync(dir).filter((x) => x.endsWith(".md"))) {
    const { data } = readFrontMatter(path.join(dir, file));
    const url = `/learning/classrooms/${file.replace(/\.md$/, "")}/`;
    if (data.draft === true) {
      assert.ok(!listed.includes(`${PREFIX}${url}`), `${file} is a draft but is listed`);
      continue;
    }
    assert.ok(listed.includes(`${PREFIX}${url}`), `${file} is listed`);
    const p = page(pageFile(url));
    assert.equal(text(p.querySelector("h1")), String(data.title).trim());
  }
});

// ---------- Get Involved: council pages ----------

test("a council page shows members, meetings, open seats and how to join after its body", () => {
  const body = f("/fixture-pages/council/").querySelector("main .page-body");
  assert.deepEqual(body.querySelectorAll("h2").map(text),
    [strings.councils.members, strings.councils.meetings, strings.councils.openings, strings.councils.join]);
  assert.deepEqual(body.querySelectorAll("ul li").map(text), ["Ms. Chair Person, Chair", "Mr. No Role"]);
  const link = body.querySelectorAll("a").find((a) => text(a) === "library");
  assert.equal(link.getAttribute("href"), `${PREFIX}/about/`, "Markdown links in the text fields work and get the prefix");
  assert.match(text(body), /^The council helps lead the school\./);
});

test("a Get Involved page with no council parts is a plain page", () => {
  const body = f("/fixture-pages/council-empty/").querySelector("main .page-body");
  assert.equal(body.querySelectorAll("h2").length, 0, "blank fields hide, headings included");
  assert.equal(text(body), "Just a page.");
});
