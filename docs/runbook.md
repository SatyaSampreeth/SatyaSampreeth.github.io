# How to change, release and undo

## Change some words

1. Make a branch and edit `content/site.json`.
2. Run `npm start` and look at it, also on a phone-sized window.
3. Open a pull request. The checks take a few minutes.
4. Merge it. The pipeline builds, tests and signs, then waits.
5. Open the run under **Actions**, choose **Review deployments**, and approve.
6. The last job checks that the live site is the new version.

## Add a project

Copy an entry in `work.jobs[].projects`. `picture` is the name of a drawing in `src/scripts/dots/pictures.js`. `skills` decides which filters show it.

## Add my résumé

Put the PDF in `content/`, then set `contact.resume` to its file name. The buttons appear by themselves. Check first that the PDF has no phone number, home address or client names.

## Add a paper

Add an entry under Research in `about.groups`. Only add papers that people can find and read online.

## Undo a release

Open the pull request that caused it, press **Revert**, merge, and approve the deployment. In a hurry: open the last good run under **Actions** and choose **Re-run all jobs**.

## When a check fails

| Check               | Usually means                                                                     |
| ------------------- | --------------------------------------------------------------------------------- |
| Build and check     | A rule about the words was broken, or the formatting is off. Run `npm run format` |
| Test in a browser   | Something a visitor needs stopped working. The message says which                 |
| Secret scan         | Stop. Cancel that key or password first, then clean it up                         |
| Dependency review   | A new package has a known problem. Choose another version                         |
| Check the live site | GitHub may be slow. Run the job again. If it still fails, undo the release        |

## Every month

Merge the Dependabot updates that pass. Click every link once.
