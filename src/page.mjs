// Turns the words in content/site.json into the page. Plain functions, no framework.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ESCAPES[c]);
const e = escape;
const each = (list, fn) => list.map(fn).join('\n');
const OUT = '<svg class="out" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8.5 7H17v8.5"/></svg>';
/** A link to another site. It opens in a new tab, and says so to the eye and to a screen reader. */
const outside = (href, label, look) =>
  `<a class="${look}" href="${e(href)}" target="_blank" rel="noopener">${e(label)}${OUT}<span class="sr-only"> (opens in a new tab)</span></a>`;

const ARROW_DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M5.5 13.5 12 20l6.5-6.5"/></svg>';
const SUN =
  '<svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>';
const MOON =
  '<svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.2A8.3 8.3 0 0 1 9.8 4 8.3 8.3 0 1 0 20 14.2z"/></svg>';
const PAUSE = '<svg class="pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14"/></svg>';
const PLAY = '<svg class="play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
const MENU = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>';

/**
 * The browser may only load what this site serves itself. No outside scripts, styles, fonts or calls.
 * The last two lines also forbid scripts from turning text into code (Trusted Types).
 */
const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "require-trusted-types-for 'script'",
  "trusted-types 'none'",
].join('; ');

const head = ({ site, contact, skills, about: a }, { assets, modules }) => {
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: site.fullName,
    alternateName: site.otherNames,
    jobTitle: site.role,
    url: site.url,
    sameAs: [contact.linkedin, contact.github, contact.researchgate],
    homeLocation: { '@type': 'Place', name: site.place },
    alumniOf: a.schools.map((name) => ({ '@type': 'CollegeOrUniversity', name })),
    knowsAbout: skills.list.map((skill) => skill.name),
    hasCredential: a.groups
      .find((group) => group.id === 'certificates')
      .rows.slice(0, 2)
      .map((row) => ({ '@type': 'EducationalOccupationalCredential', name: row.title })),
  };
  return `<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(site.title)}</title>
<meta name="description" content="${e(site.description)}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="theme-color" content="#070b22">
<link rel="canonical" href="${e(site.url)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${e(site.url)}">
<meta property="og:title" content="${e(site.title)}">
<meta property="og:description" content="${e(site.description)}">
<meta property="og:image" content="${e(site.url)}images/share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Portrait of ${e(site.fullName)} made of dots of light">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.ico" sizes="32x32">
<link rel="icon" href="images/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="images/apple-touch-icon.png">
<link rel="preload" href="${assets}/fonts/unbounded-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${assets}/fonts/figtree-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${assets}/styles/site.css">
<script src="${assets}/scripts/theme.js"></script>
${each(modules, (module) => `<link rel="modulepreload" href="${assets}/scripts/${module}">`)}
<script type="module" src="${assets}/scripts/main.js"></script>
<script type="application/ld+json">${JSON.stringify(person).replace(/</g, '\\u003c')}</script>`;
};

const header = ({ site }) => `<div id="progress" aria-hidden="true"></div>
<header id="header"><div class="wrap">
<a class="brand" href="#home">${e(site.name)}</a>
<nav id="links" aria-label="Main">
<a data-page="home" href="#home">Home</a>
<a data-page="work" href="#work">Work</a>
<a data-page="about" href="#about">About</a>
<a id="contact-link" href="#home/contact">Contact</a>
</nav>
<button id="motion" type="button" aria-label="Pause motion">${PAUSE}${PLAY}</button>
<button id="mode" type="button" aria-label="Switch to light mode">${SUN}${MOON}</button>
<button id="menu" type="button" aria-label="Menu" aria-expanded="false" aria-controls="links">${MENU}</button>
</div></header>`;

/** The same contact section closes every page. */
const contactSection = ({
  site,
  contact,
}) => `<section class="contact" data-place="contact" data-scene="face" data-spot="faceLeft" data-warmth="1"><div class="wrap"><div class="text">
<h2>${e(contact.title)}</h2>
<p>${e(contact.text)}</p>
<div class="buttons">
<a class="button main" href="mailto:${e(contact.email)}">Email me</a>
${outside(contact.linkedin, 'LinkedIn', 'button')}
${outside(contact.github, 'GitHub', 'button')}
</div>
<p class="mail">${e(contact.email)}</p>
</div></div>
<p class="place wrap">${e(site.name)}, ${e(site.place)}</p></section>`;

const nextPage = (href, label) =>
  `<div class="wrap"><a class="next" href="${href}"><span>Next</span> <b>${e(label)}</b></a></div>`;

/** A list of rows that open. All start closed. An open row shows its text and its picture, drawn in dots. */
const rows = (id, items) =>
  each(items, (item, i) => {
    const facts = (item.facts ?? []).map(([label, text]) => `<div><dt>${e(label)}</dt><dd>${e(text)}</dd></div>`);
    return `<div class="row" data-picture="${item.picture}" data-skills="${(item.skills ?? []).join(' ')}">
<h3><button type="button" aria-expanded="false" aria-controls="${id}-${i}">${e(item.title)}<i aria-hidden="true"></i></button></h3>
<div class="panel" id="${id}-${i}"><div><div class="stage"></div>
<div class="panel-text">${item.text ? `<p>${e(item.text)}</p>` : ''}${facts.length ? `<dl>${facts.join('')}</dl>` : ''}</div>
</div></div></div>`;
  });

const group = ({
  id,
  title,
  where,
  items,
  more = '',
}) => `<section class="group" id="${id}" data-scene="picture" data-warmth=".25"><div class="wrap">
<div><h2>${e(title)}</h2>${where ? `<p class="where">${e(where)}</p>` : ''}
<div class="rows">${rows(id, items)}</div>${more}</div>
</div></section>`;

const home = (content) => {
  const { hello, summary, skills } = content;
  return `<div class="view" data-view="home">
<section id="hello" data-scene="face" data-spot="faceRight" data-warmth=".55"><div class="wrap">
<h1>${e(hello.greeting)} <br>${e(hello.name)}</h1>
<p class="role">${e(hello.role)}</p>
<p class="line">${e(hello.line)}</p>
<button class="down" type="button" data-scroll-to="summary">${e(hello.next)} ${ARROW_DOWN}</button>
</div></section>

<section id="summary" data-scene="picture" data-picture="steps" data-warmth=".3"><div class="wrap">
<div><h2>${e(summary.title)}</h2>
<p class="line">${e(summary.line)}</p>
<ol class="jobs">${each(
    summary.steps,
    (step, i) => `<li><a href="#work/${step.job}" data-step="${summary.steps.length - 1 - i}">
<span class="when">${e(step.when)}</span> <span><b>${e(step.title)}</b> <span class="note">${e(step.note)}</span></span></a></li>`,
  )}</ol>
<div class="buttons"><a class="button main" href="#work">See my work</a><a class="button" href="#about">More about me</a></div></div>
<div class="stage"></div></div>
${each([...summary.steps].reverse(), (step) => `<span class="pin step-pin" aria-hidden="true">${e(step.pin)}</span>`)}
</section>

<section id="skills" data-scene="loop" data-spot="loop" data-warmth=".45">
<div class="wrap heading"><div><h2>${e(skills.title)}</h2><p class="line">${e(skills.line)}</p><p class="hint">${e(skills.hint)}</p><p class="tap-hint">${e(skills.tapHint)}</p></div>
<div id="skill-buttons" role="group" aria-label="My skills. Press one to read about it.">${each(
    skills.list,
    (skill, i) =>
      `<button type="button" data-skill="${skill.id}" data-line="${e(skill.line)}" data-tools="${e(skill.tools)}" aria-pressed="${i === 0}">${e(skill.name)}</button>`,
  )}</div>
<div id="skill"><h3 id="skill-name">${e(skills.list[0].name)}</h3><p id="skill-line">${e(skills.list[0].line)}</p><p id="skill-tools">${e(skills.list[0].tools)}</p><a class="text-link" id="skill-link" href="#work/${skills.list[0].id}">See this in my work</a></div>
</div></section>

${contactSection(content)}
</div>`;
};

const work = (content) => {
  const { work: w, skills, contact } = content;
  const { proof, exploring } = w;
  return `<div class="view" data-view="work">
<div class="page-head"><div class="wrap"><h1>${e(w.title)}</h1><p>${e(w.line)}</p>
<div id="filters" role="group" aria-label="Show projects by skill"><button class="button" type="button" data-filter="" aria-pressed="true">All projects</button>
${each(skills.list, (skill) => `<button class="button" type="button" data-filter="${skill.id}" aria-pressed="false">${e(skill.name)}</button>`)}</div>
<p class="sr-only" id="filter-status" role="status"></p></div></div>

${each(w.jobs, (job) =>
  group({
    ...job,
    items: job.projects.map((p) => ({
      ...p,
      facts: [
        ['The problem', p.problem],
        ['What I did', p.did],
        ['Tools', p.tools],
      ],
    })),
  }),
)}

<p class="proof wrap">${e(proof.text)} ${outside(contact.code, proof.link, 'text-link')}</p>

<section id="exploring" data-scene="picture" data-picture="gate" data-warmth=".7"><div class="wrap"><div>
<p class="label">${e(exploring.label)}</p><h2>${e(exploring.question)}</h2>
<div class="buttons" role="group" aria-label="Your answer">${each(
    exploring.answers,
    ([label, reply], i) =>
      `<button class="button" type="button" data-answer="${i}" data-reply="${e(reply)}" aria-pressed="false">${e(label)}</button>`,
  )}</div>
<p id="reply" aria-live="polite">${e(exploring.prompt)}</p></div>
<div class="stage"></div></div>
${each(exploring.places, (place) => `<span class="pin gate-pin" aria-hidden="true">${e(place)}</span>`)}</section>
${nextPage('#about', 'About me')}
${contactSection(content)}
</div>`;
};

const about = (content) => {
  const { about: a, contact } = content;
  return `<div class="view" data-view="about">
<section id="story" data-scene="globe" data-spot="globe" data-warmth=".5"><div class="wrap"><div class="text"><h1>${e(a.title)}</h1>${each(a.story, (p) => `<p>${e(p)}</p>`)}</div></div>
<span class="pin" id="pin-india" aria-hidden="true">India</span><span class="pin" id="pin-texas" aria-hidden="true">Texas</span></section>
${each(a.groups, ({ id, title, where, rows: items, more }) =>
  group({
    id,
    title,
    where,
    items,
    more: more ? outside(contact[more[1]], more[0], 'text-link more') : '',
  }),
)}
<section id="press"><div class="wrap"><h2>${e(a.press.title)}</h2><ul>${each(a.press.articles, (article) => `<li>${outside(article.url, article.name, 'text-link')}<span>${e(article.where)}</span></li>`)}</ul></div></section>
${nextPage('#work', 'My work')}
${contactSection(content)}
</div>`;
};

export const renderPage = (content, files) => `<!DOCTYPE html>
<html lang="en" data-mode="dark" class="no-dots plain-skills">
<head>
${head(content, files)}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<canvas id="sky" aria-hidden="true"></canvas>
${header(content)}
<main id="main" tabindex="-1">
${home(content)}
${work(content)}
${about(content)}
</main>
</body>
</html>
`;

export const renderNotFound = ({ site }, { assets }) => `<!DOCTYPE html>
<html lang="en" data-mode="dark">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Page not found, ${e(site.fullName)}</title>
<link rel="icon" href="/images/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/${assets}/styles/site.css">
<script src="/${assets}/scripts/theme.js"></script>
</head>
<body>
<main class="not-found wrap"><h1>This page doesn't exist</h1><p>The link may be old or mistyped.</p><a class="button main" href="/">Go to the home page</a></main>
</body>
</html>
`;
