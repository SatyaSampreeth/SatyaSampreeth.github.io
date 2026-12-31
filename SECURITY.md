# Security

Found a problem? Please use **Report a vulnerability** in this repository's Security tab. It reaches only me.

## What protects this site

| Risk                                    | What stops it                                                                                                        |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Someone else's script runs on the page  | The page may only load files from this site itself (Content Security Policy). No analytics, no ads, no outside fonts |
| A password or key gets committed        | Every change and the whole history are scanned for secrets. GitHub also blocks known secrets when they are pushed    |
| A poisoned package or action            | Versions are locked, actions are pinned to an exact commit, install scripts are off, and updates wait seven days     |
| Bad code reaches `main`                 | `main` only takes pull requests that pass every check                                                                |
| Something goes live by mistake          | Every deployment waits until I approve it                                                                            |
| The live files are not the ones I built | The build is signed, and the pipeline checks the live version after each deployment                                  |
| Private details end up on the page      | The build stops if it finds a phone number, an ID number or a key in the text                                        |

## What is left

- GitHub Pages doesn't let me set response headers, so I can't stop another site from showing this one inside a frame. There is nothing here to log in to or pay for, so I accept that risk.
- My email address is on the page, so robots can collect it.
- Whoever controls my GitHub account controls this site. That's why the account needs a passkey or two-factor login.

The site collects nothing about visitors. It remembers two things in your own browser: light or dark mode, and whether motion is paused. GitHub, which hosts it, [logs visitor IP addresses](https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages#data-collection) for security.

## Check the signature yourself

```bash
curl -sO https://satyasampreeth.github.io/index.html
gh attestation verify index.html --repo SatyaSampreeth/SatyaSampreeth.github.io
```
