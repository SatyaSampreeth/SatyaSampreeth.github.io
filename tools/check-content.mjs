// Guards the rules for what may be published. The build stops if one is broken.

const SKILL_FREE = new Set(['cap', 'papers', 'badge']);

/** Things that must never appear on the site. Patterns only, so this file gives nothing away. */
const FORBIDDEN = [
  [/\b(?:\+?1[ .-]?)?\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}\b/, 'a phone number'],
  [/\b\d{3}-\d{2}-\d{4}\b/, 'a social security number'],
  [/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/, 'an AWS key'],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}\b/, 'a GitHub token'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'],
];

/** Words and habits that make writing sound like a machine or an advert. Used for the site and the documents. */
const STIFF = [
  [/[\u2013\u2014]/, 'a long dash'],
  [/\b(?:not|isn't|aren't|it's not) (?:just|only|merely|simply)\b/i, '"not just ..."'],
  [
    /\b(?:leverag|seamless|cutting-edge|delv|elevat(?:e|ing)|empower|unlock|passionate|results-driven|synerg|game.chang|testament|holistic|world-class|state-of-the-art|ever-evolving|landscape|tapestry|meticulous|pivotal|spearhead|utili[sz])\w*/i,
    'a stock word',
  ],
  [/\b(?:let's dive|in today's|at its core|the real question|look no further|needless to say)\b/i, 'a stock phrase'],
  [/!(?:\s|$)/, 'an exclamation mark'],
];
const LONGEST_SENTENCE = 32; // words
const OFFICIAL_NAMES = /AWS Certified Solutions Architect \u2013 Professional/g; // names keep their own dash

/** Returns what sounds stiff in a text, with the sentence, so a person can rewrite it. */
export const checkWriting = (text) => {
  const found = [];
  for (const sentence of text.replace(OFFICIAL_NAMES, 'certificate').split(/(?<=[.!?])\s+|\n+/)) {
    for (const [pattern, name] of STIFF) if (pattern.test(sentence)) found.push(`${name} in: "${sentence.trim()}"`);
    const words = sentence.trim().split(/\s+/).length;
    if (words > LONGEST_SENTENCE) found.push(`a sentence of ${words} words: "${sentence.trim()}"`);
  }
  return found;
};

const textsIn = (value) => {
  if (typeof value === 'string') return [value];
  if (value && typeof value === 'object') return Object.values(value).flatMap(textsIn);
  return [];
};

/** Returns a list of problems in plain words. An empty list means the content is fine. */
export const checkContent = (content) => {
  const problems = [];
  const skills = new Set(content.skills.list.map((skill) => skill.id));
  const jobs = new Set(content.work.jobs.map((job) => job.id));

  if (!/^https:\/\/.+\/$/.test(content.site.url)) problems.push('site.url must start with https:// and end with /');
  if (skills.size !== 6) problems.push('The skills picture has six parts, so there must be exactly six skills');
  for (const step of content.summary.steps) {
    if (!jobs.has(step.job)) problems.push(`The summary points to a job that doesn't exist: ${step.job}`);
  }
  for (const job of content.work.jobs) {
    for (const project of job.projects) {
      if (SKILL_FREE.has(project.picture) === false && !project.skills?.length)
        problems.push(`"${project.title}" has no skill`);
      for (const skill of project.skills ?? []) {
        if (!skills.has(skill)) problems.push(`"${project.title}" has an unknown skill: ${skill}`);
      }
    }
  }
  for (const skill of skills) {
    const used = content.work.jobs.some((job) => job.projects.some((p) => p.skills?.includes(skill)));
    if (!used) problems.push(`No project shows the skill "${skill}"`);
  }
  for (const text of textsIn(content)) {
    problems.push(...checkWriting(text).map((problem) => `Found ${problem}`));
    for (const [pattern, name] of FORBIDDEN) if (pattern.test(text)) problems.push(`Found ${name} in the text`);
  }
  return problems;
};
