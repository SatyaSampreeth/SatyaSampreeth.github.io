# My portfolio site

**Live at [satyasampreeth.github.io](https://satyasampreeth.github.io/)**

I'm a DevSecOps Platform Engineer, and this is my living résumé. It is also a small example of how I like to deliver software: build once, check it, sign it, have a person approve it, deploy it, then look again.

![Hi, I'm Satya. A portrait made of dots of light.](src/images/share.jpg)

## How a change reaches the site

```mermaid
flowchart LR
  A[Pull request] --> B[Build once]
  B --> C[Test in a browser]
  A --> D[Secret scan]
  A --> E[Code and dependency scan]
  C --> F[Merge and sign]
  D --> F
  E --> F
  F --> G{I approve}
  G --> H[Deploy]
  H --> I[Check the live site]
```

The file that was built and tested is the exact file that goes live. The steps are in [`delivery.yml`](.github/workflows/delivery.yml), and [SECURITY.md](SECURITY.md) says what each check is for.

## What it's made of

- Plain HTML, CSS and JavaScript. There is no framework, and nothing is loaded from other sites. The tools in `package.json` are only for checking.
- 42,000 dots (20,000 on a phone), drawn with WebGL, that move from one picture to the next. Slow devices get fewer.
- All words in one file, [`content/site.json`](content/site.json), so I can change the text without touching code.
- A pause button for everything that moves. The site also works with a keyboard, at 400% zoom, without WebGL, and you can read it without JavaScript.

## Run it

You need [Node.js](https://nodejs.org/) 22 or newer.

```bash
npm ci
npm start                               # http://localhost:4173
npx playwright install chromium         # once, for the tests
npm test
```

## Where things are

| Folder                        | What's in it                                                                                                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `content/`                    | The words                                                                                                                                                          |
| `src/page.mjs`                | Turns the words into the page                                                                                                                                      |
| `src/styles/`, `src/scripts/` | How it looks and behaves. `scripts/dots/` draws the pictures                                                                                                       |
| `tools/`                      | The build, the content rules and a small local server                                                                                                              |
| `tests/`                      | What a visitor should always be able to do                                                                                                                         |
| `docs/`                       | [The plan](docs/plan.md), [why it's built this way](docs/architecture.md), [who checks what](docs/roles.md) and [how to change, release and undo](docs/runbook.md) |

I built this with Claude as my coding assistant. I decide what goes in, and nothing goes live until I approve it.

Code: MIT. My words and portrait are not included, see [NOTICE.md](NOTICE.md).
