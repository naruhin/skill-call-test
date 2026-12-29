/** Where everything comes from, at the commit that was tested. */
export const COMMITS = {
  "http-party/http-server": "0d3b7bb5b6e8a59fd450ae2dca65870009cfcd8b",
  "satnaing/shadcn-admin": "c69e3650a6e05ae26f8c37756cba6471f706bf6d",
  "usebasejump/basejump": "7a1f95ccef74eb2e638d5e4233b66b6cbbe175e6",
  "addyosmani/agent-skills": "702dac3bb2282d8c88c003acb15070e21331cd08",
  "anthropics/skills": "719bc4d770751e89b8937629f83a2f87bcdef070",
  "cloudflare/security-audit-skill": "ff8913ca900023b4b50b7d0db54fb9c321d7d29f",
  "emilkowalski/skills": "3ee2f065beba5b627beba0217d79d17b9c2a8423",
  "juliusbrussee/caveman": "95227c7c981aa64e97c2398cb3d704e2612fe4b7",
  "mattpocock/skills": "a4351dd7ce7ab86cc94a183efb05abaccbae2470",
  "obra/superpowers": "522986dabe61efd8bee711a6ffe30df679cf6195",
  "supabase/agent-skills": "c9be0e931b7930f7d02126d04774d904c381e7d7",
  "vercel-labs/agent-skills": "18e8440f8e9eebe072fe1617bf19af957e942a97",
};

const HTTP = "http-party/http-server";
const REACT = "satnaing/shadcn-admin";
const SQL = "usebasejump/basejump";
const skill = (name, repo, path, project) => ({ name, repo, path, project });

export const SKILLS = [
  skill("tdd", "mattpocock/skills", "skills/engineering/tdd", HTTP),
  skill("diagnosing-bugs", "mattpocock/skills", "skills/engineering/diagnosing-bugs", HTTP),
  skill("domain-modeling", "mattpocock/skills", "skills/engineering/domain-modeling", HTTP),
  skill("codebase-design", "mattpocock/skills", "skills/engineering/codebase-design", HTTP),
  skill("frontend-design", "anthropics/skills", "skills/frontend-design", REACT),
  skill("web-design-guidelines", "vercel-labs/agent-skills", "skills/web-design-guidelines", REACT),
  skill("vercel-react-best-practices", "vercel-labs/agent-skills", "skills/react-best-practices", REACT),
  skill("emil-design-eng", "emilkowalski/skills", "skills/emil-design-eng", REACT),
  skill("supabase-postgres-best-practices", "supabase/agent-skills", "skills/supabase-postgres-best-practices", SQL),
  skill("brainstorming", "obra/superpowers", "skills/brainstorming", HTTP),
  skill("systematic-debugging", "obra/superpowers", "skills/systematic-debugging", HTTP),
  skill("verification-before-completion", "obra/superpowers", "skills/verification-before-completion", HTTP),
  skill("caveman-commit", "juliusbrussee/caveman", "skills/caveman-commit", HTTP),
  skill("security-audit", "cloudflare/security-audit-skill", "skills/security-audit", HTTP),
  skill("code-review-and-quality", "addyosmani/agent-skills", "skills/code-review-and-quality", HTTP),
  skill("code-simplification", "addyosmani/agent-skills", "skills/code-simplification", HTTP),
];

/** The text that the superpowers plugin adds at the start of a session, for its three skills. */
export const START_TEXT = { repo: "obra/superpowers", path: "skills/using-superpowers/SKILL.md" };

/** The skill of `hidden-tests/`, and the scenarios of its four tasks: one set for the judge, one for the hidden tests. */
export const TDD = skill("test-driven-development", "obra/superpowers", "skills/test-driven-development", HTTP);
export const TDD_TASKS = {
  "robots-noindex": "test-driven-development-pos",
  nosniff: "test-driven-development-pos-3",
  "listing-footer": "test-driven-development-pos-4",
  dockerignore: "test-driven-development-neg-2",
};
/** The one of the four that does not fit the skill. */
export const TDD_OTHER = "dockerignore";
/** The Docker image with the dependencies of http-server, in which the hidden tests run. */
export const CHECKS_IMAGE = "dz-measure-http-server";

/** What each part of the test takes when no skill is named. */
export const DEFAULTS = {
  called: SKILLS.map((s) => s.name),
  "without-start-text": ["systematic-debugging", "brainstorming"],
  helps: ["emil-design-eng", "web-design-guidelines", "supabase-postgres-best-practices"],
  judge: [TDD.name],
  "hidden-tests": [TDD.name],
};
