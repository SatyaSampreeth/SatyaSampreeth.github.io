# Why it's built this way

| Decision                                                           | Why                                                                                                                                  | What it costs                                                       |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| **GitHub Pages**                                                   | Free for public repositories, fast, and nothing to keep running                                                                      | Only fixed files. Anything live, like a chat, needs another service |
| **No framework**                                                   | The site is mostly words. Less to update, less that can break, and I can explain every line                                          | I write a few things by hand that a framework would give me         |
| **One HTML file with three views**                                 | The dots can flow from one page to the next without a reload                                                                         | Search engines see one page. Addresses look like `#work/security`   |
| **Words in `content/site.json`**                                   | I can change the text without touching code, and rules can check it                                                                  | The layout needs a build step                                       |
| **Own copy of the fonts**                                          | No call to another company when someone opens the page                                                                               | 75 KB more in the repository                                        |
| **Strict Content Security Policy**                                 | Only this site's own files can run                                                                                                   | No quick add-ons, such as analytics or embedded videos              |
| **Build once, then test, sign and deploy that build**              | What I tested is what goes live                                                                                                      | The jobs pass a file along instead of building again                |
| **Styles and scripts live in a folder named after their contents** | GitHub Pages lets browsers keep files for ten minutes. With a new folder for each version, nobody gets the new page with old scripts | Visitors download them again after a release, about 200 KB          |
| **A person approves each deployment**                              | Nothing goes live by accident                                                                                                        | I have to press a button                                            |

## How the dots work

1. Each picture is a cloud of dots. `shapes.js` and `pictures.js` place them, using the helpers in `kit.js`.
2. Each dot has a position and a **part** number, for example "padlock" or "clouds", so one part can light up alone.
3. `scene.js` finds the section on screen and picks its picture.
4. `shaders.js` runs on the graphics card and moves every dot from the old picture to the new one.
5. When motion is paused, `scene.js` draws only after the visitor does something. On a slow device it draws fewer pixels, then fewer dots, except in a portrait.
6. `settings.js` holds the places, angles and colours. That is the file to change for small adjustments.
