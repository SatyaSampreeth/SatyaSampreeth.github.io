# Who checks what

A small project still needs every role. Some are people, some are tools.

| Role                     | What it looks after                                           | Who or what does it                                   | When                               |
| ------------------------ | ------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------- |
| Product owner            | What goes in, what waits, and whether it is true              | Me                                                    | Before the work starts             |
| UI/UX designer           | Every screen, on small and large windows                      | Me, with Claude. Real screenshots, not only a feeling | When the look changes              |
| Content editor           | Plain words, true claims, nothing that sounds like a machine  | Me, plus `checkWriting` in the build                  | Every change                       |
| Developer                | The code                                                      | Me, with Claude                                       | Every change                       |
| Code reviewer            | Reads the change before it is merged                          | A second AI that didn't write it, then me             | Every pull request                 |
| Tester                   | What a visitor must always be able to do                      | Browser tests                                         | Every change                       |
| Accessibility specialist | Keyboard, screen reader, zoom, contrast, motion               | Automatic checks, plus the list below by hand         | Every change, by hand each release |
| Security engineer        | Secrets, packages, code, and what the page may load           | Gitleaks, npm audit, dependency review, CodeQL        | Every change                       |
| Performance engineer     | Size, slow devices, and what browsers keep                    | Size limit in the tests                               | Every change                       |
| Privacy and legal        | No visitor data, licences, nothing from an employer or client | Me, with `NOTICE.md` and `SECURITY.md`                | Before each release                |
| Release manager          | Says yes to each deployment                                   | Me                                                    | Every release                      |
| Operations               | Is the site up, and do the links work                         | `watch.yml`                                           | Every day                          |

## Reviewing a pull request

GitHub doesn't let anyone approve their own pull request, and this project has one person. So the rule is: every check must pass, a second AI reads the change, and I merge it myself. If a friend or colleague can review, their approval replaces the second AI.

Give the reviewer this:

> Review this pull request as a strict senior engineer who didn't write it. Look for mistakes a visitor would notice, security problems, accessibility problems, and anything I couldn't explain in an interview. Rank what you find, and say where each problem is. If something is fine, don't list it.

## Accessibility, by hand, before a release

1. Put the mouse away. Use Tab, Enter and the arrow keys on all three pages.
2. Turn on a screen reader (VoiceOver: Cmd + F5) and listen to Home from top to bottom.
3. Zoom to 400% and read all three pages.
4. Press the pause button. Everything must stand still.
5. Hold the phone on its side.
