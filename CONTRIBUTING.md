# Contributing

## Workflow

`main` is protected. Every change goes through a pull request:

1. Branch off `main`: `git switch -c feat/short-name`
2. Commit using [Conventional Commits](#commit-messages).
3. Push and open a PR. Fill in the template.
4. Keep it to [one scope](#one-pr-one-scope). Wait for the **conventional-commits**, **build** and **test** checks to pass, and resolve any review threads.
5. **Squash and merge.** The PR title becomes the single commit on `main`.

Direct pushes, force pushes and deleting `main` are blocked for everyone, admins included.

## One PR, one scope

Each PR covers **one context**: one scope, one reason to change. If you're tempted to write "and" in
the PR title, it's probably two PRs.

- The PR title and all its commits may use **at most one scope**. CI fails the PR otherwise.
- Different **types** on the same scope are fine: `feat(mini)` + `test(mini)` + `docs(mini)`.
- Commits **without** a scope are allowed (e.g. a `docs:` touch-up), but if the commits have a scope,
  the PR title must name it too.
- Unrelated fixes you notice along the way go in their own PR, even if they're one line.
- If one change depends on another, open them as **stacked PRs**: the second branch starts from the first,
  and its PR targets the first branch until that one is merged. Once it is, the commits of the first PR
  that are still in the second branch aren't checked again, so "Update branch" is fine. Where both
  changed the same lines, rebase the second branch onto `main` instead.

Scopes we use:

| Scope   | Covers                                                    |
| ------- | --------------------------------------------------------- |
| `timer` | Rounds, countdown, alarm, session and rest logic          |
| `mini`  | The picture-in-picture mini timer                         |
| `ui`    | Main page layout, popups, styles, favicon, tab title      |
| `theme` | Light / dark / system theme and the colours               |
| `a11y`  | Accessibility                                             |
| `share` | Sharing a session as an image or text, and the app itself |
| `i18n`  | Text in the dictionary and translations                   |
| `repo`  | Repo rules, CI, templates, contributing docs              |

Add a new scope here when a new part of the app appears, rather than stretching an existing one.

## Project layout

```
index.html        markup
favicon.svg       the logo: tab icon, page header and mini timer
link-preview.jpg  the image shown for a link to Unstuck, drawn by scripts/link-preview.html
docs/             the images in README.md
fonts/            Inter and JetBrains Mono, with their licences (SIL Open Font License)
css/tokens.css    colours and fonts
css/app.css       the main page
css/mini.css      the mini timer window
js/main.js        entry point: wires up clicks and starts the clock
js/state.js       the session: work and rest blocks, counts
js/session.js     keeps the session in the browser and puts it back
js/timer.js       what each button does; rounds starting and ending
js/render.js      draws the page and the mini timer from the state
js/rounds.js      round durations and their panel
js/mini.js        the picture-in-picture mini timer
js/alarm.js       alarm sound and notifications
js/theme.js       System / Light / Dark and the five colours
js/config.js      round lengths and limits, extra time, the app's address, storage keys
js/format.js      time formatting helpers
js/help.js        the line under the buttons and the How it works guide
js/howto.js       the How to use popup: the user guide
js/share.js       sharing a session: what to say, the share sheet, download and copy
js/invite.js      the Share Unstuck popup: links to platforms, copy, the image
js/cards.js       draws the share images
js/showcase.js    the What you get popup: example results
js/i18n.js        every piece of text the app shows, by language
js/icons.js       button icons
test/             the tests: test/<name>.test.js tests js/<name>.js; test/helpers/ sets up the browser
scripts/          commit, test layout and coverage checks, the local server, the link preview image, and the build that versions asset URLs for GitHub Pages
```

The modules have to be served over HTTP, not opened as files, and the mini timer needs `localhost` or
HTTPS. See [Running locally](README.md#running-locally): `npm start` (`scripts/serve.mjs`) serves the
repo to your own computer only, so others on the same network can't browse the folder, and without
caching, so a reload always shows your latest change.

### What's stored

Everything is in the visitor's own `localStorage`:

| Key | Contents | When it's stored |
| --- | --- | --- |
| `unstuck-theme` | Theme choice | Only if you pick Light or Dark |
| `unstuck-rounds` | Round 1–3 durations | Only if they differ from the defaults |
| `unstuck-palette` | Colour palette | Only if you pick one other than Violet |
| `unstuck-mini` | `off` when you turn the mini timer off | Only while it's off |
| `unstuck-lang` | Language | Only if you pick one; until then it follows your browser |
| `unstuck-help-seen` | Which version of the How it works guide you've seen, so it only opens once and can flag what's new | After you close or open it |
| `unstuck-session` | The current session: its times, results, and the names you gave to problems and sets | From **Start session** until **Done**, or until the page is opened after more than 6 hours closed |

### Images

When a change shows in the images of `README.md`, update the files in `docs/` in the same PR, and
`link-preview.jpg` if the rounds, the tagline, the logo or the default colours change.

## Text in the app

Every piece of text the app shows lives in `js/i18n.js`, keyed by name: buttons, labels, the popups,
the share images. Code calls `t("key", { vars })`; static text in `index.html` carries
`data-i18n="key"` (or `data-i18n-attr="placeholder:key"`). To change wording, edit the dictionary,
not the markup or the code. Add new text there too, so it can be translated.

## Commit messages

We follow [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/):

```
<type>[optional scope][!]: <description>

[optional body]

[optional footer(s)]
```

| Type       | Use for                                           |
| ---------- | ------------------------------------------------- |
| `feat`     | A new feature (required by the spec for features) |
| `fix`      | A bug fix (required by the spec for bug fixes)    |
| `refactor` | Code change with no behaviour change              |
| `perf`     | Faster or lighter, same behaviour                 |
| `style`    | Formatting or visual polish only                  |
| `docs`     | Documentation only                                |
| `test`     | Adding or fixing tests                            |
| `build`    | Build tooling or dependencies                     |
| `ci`       | GitHub Actions and other CI config                |
| `chore`    | Repo housekeeping that fits nothing above         |
| `revert`   | Reverting an earlier commit (add a `Refs:` footer) |

`feat` and `fix` come from the spec. The other types are the set the spec recommends (commitlint's
config-conventional). The check only accepts the types in this table.

Rules (checked by CI and the local hook):

- **Type** first, then an optional **scope** in parentheses: a noun for a part of the app, with no spaces,
  from the [scope list](#one-pr-one-scope).
- Then `: ` (colon and space) and a short **description**.
- A **body** or **footers** start after **one blank line**.
- **Breaking change:** add `!` before the colon, or a footer `BREAKING CHANGE: <description>`, or both.
  The footer token must be uppercase (`BREAKING-CHANGE` also works).
- Footers use git-trailer style: `Token: value` or `Token #value`, with `-` instead of spaces
  (`Reviewed-by: Name`, `Refs: #12`).

House style (not enforced, keep it consistent):

- Lowercase type and scope, imperative description with no full stop: "add", not "added".
- Keep the first line short, around 72 characters, so it isn't cut off in GitHub and `git log --oneline`.

Examples:

```
feat(mini): reopen mini timer on first interaction
fix(timer): stop the alarm when a problem is solved
style(mini): pin header to the top and actions to the bottom
docs: add contributing guide
```

```
feat(timer)!: change round lengths to 20/10/10 minutes

Longer last round, based on how long the method actually takes.

BREAKING CHANGE: saved sessions from older versions show the old round lengths.
Refs: #12
```

## Local check

`npm install` turns on the commit-msg hook in `.githooks/` (the `prepare` script runs
`git config core.hooksPath .githooks`), so bad messages are caught before you push. To turn it on
without installing anything, run that `git config` line yourself.

The same check, `scripts/check-commit-msg.sh`, runs in CI on the PR title and on the full message of every commit in the PR, leaving out merge commits and commits of a PR that's already merged.

## Lint and format

```sh
npm run lint     # what CI checks: lint rules and formatting
npm run format   # formats the code and applies the fixes that are safe
```

[Biome](https://biomejs.dev) does both, with the settings in `biome.jsonc`: its recommended rules,
2 spaces, double quotes, lines up to 120 characters. Markdown and SVG are left alone. A rule that's
turned off has its reason next to it in `biome.jsonc`; to allow one line, put a
`biome-ignore <rule>: <reason>` comment above it. The [Biome extension](https://biomejs.dev/guides/editors/first-party-extensions/)
for VS Code formats on save with the same settings.

## Tests

```sh
npm install        # once: the test tools in package.json, nothing the site uses
npm test
npm run coverage   # the tests again, measuring which lines they run
```

They use Node's own test runner (20.19 or later). CI runs `npm run coverage` on every PR, and a push to
`main` is only deployed if it passes.

Each file in `js/` has its tests in `test/` under the same name: `js/timer.js` → `test/timer.test.js`.
A test goes in the file of the module whose behaviour it checks, even when it goes through another
one to get there: naming a set is in `state.test.js`, though the test presses the timer's buttons.
`npm test` also runs `scripts/check-test-layout.mjs`, which fails when a file in `js/` has no tests
or a test file is named after nothing, so a new file in `js/` comes with its tests.

| File                    | Covers                                                                  |
| ----------------------- | ----------------------------------------------------------------------- |
| `test/timer.test.js`    | What each button does, rounds, work and rest time, a set carrying over  |
| `test/render.test.js`   | What the page and mini timer show in each state; the history            |
| `test/main.test.js`     | Loading the page; clicks, typing and Enter; leaving; closing popups     |
| `test/alarm.test.js`    | The alarm's beeps, stopping them, and the time's up notification        |
| `test/state.test.js`    | Time on the problem, naming and renaming sets                           |
| `test/session.test.js`  | Keeping the session, putting it back, time away, two tabs, damaged data |
| `test/rounds.test.js`   | Round lengths: the fields, saving them, bad values, Reset, the note     |
| `test/share.test.js`    | What the images and text say; the Share, Download and Copy buttons      |
| `test/cards.test.js`    | The share images: size, what's on them, what's cut when it's long       |
| `test/i18n.test.js`     | Every text in every language; picking one; plurals and other numbers    |
| `test/theme.test.js`    | Theme and colour: picking them, storing them, before the page paints    |
| `test/mini.test.js`     | The mini timer: on and off, opening it, its theme, coming back          |
| `test/format.test.js`   | Countdown and durations                                                 |
| `test/showcase.test.js` | The example session in What you get adds up                             |
| `test/invite.test.js`   | Share Unstuck: the links, the story image, copy, share and download     |
| `test/help.test.js`     | The line under the buttons; How it works; closing a popup               |
| `test/howto.test.js`    | How to use: the buttons by their names, its language                    |
| `test/icons.test.js`    | The buttons' icons, and that each one asked for exists                  |
| `test/config.test.js`   | Round limits, the address, what's stored and under which names          |

`test/helpers/browser.js` sets up the browser for the tests: [happy-dom](https://github.com/capricorn86/happy-dom)
with the markup of `index.html`, put back before each test with `freshPage()`, and a clock the tests
move by hand. `test/helpers/canvas.js` gives the share images a canvas, with the app's fonts so text
is measured as in a browser and the logo loaded from the repo, and keeps what each image put on it. `test/helpers/pip.js` stands in for
the mini timer's window and the computer's light or dark setting; import it before the app's modules.
Nothing is laid out, so how the page and the images look, the sound and the mini timer's window still
need a look in a real browser. When you fix a bug in the timer or the saved session, add a test that
fails without the fix.

### Coverage

`npm run coverage` runs the tests under [c8](https://github.com/bcoe/c8) and then
`scripts/check-coverage.mjs`. Every file in `js/` needs **all** of its lines, branches and functions
run by the tests, and a file no test loads counts as 0%. The table it prints shows the lines no test
reaches, and `coverage/index.html` shows them in the code.

A new file needs 100% too, from the PR that adds it. A file can only be let off with a floor in
`FLOORS` at the top of the script, and a reason in the PR, like code a test can't reach in happy-dom.
It may not go below its floor, and when tests take it higher the check fails until the floor is
raised to match, in the same PR. A file that reaches 100% leaves the list.

So coverage only stays the same or goes up. A test that only runs lines, without checking what they
do, doesn't count as covering them.

CI also sends the coverage to [Codecov](https://app.codecov.io/github/tegarmndr/unstuck) (`codecov.yml`),
which compares each PR with `main` and adds a check and a comment to it:

- **codecov/patch**: every line the PR adds or changes is run by the tests.

`codecov.yml` also asks for **codecov/project** (the whole project against `main`), but Codecov only
posts it on its paid plans. On the free Developer plan the 100% bar above does that job.

## Releasing

Releases are cut from `main` after the PRs for them are merged. Each one is a GitHub release with a
`vX.Y.Z` tag and notes written for people who use the app.

### Version number

Versions follow [Semantic Versioning](https://semver.org/). Pick the bump from the commits on `main`
since the last release (`git log --oneline vLAST..main`):

| Since the last release                          | Bump          | Example         |
| ----------------------------------------------- | ------------- | --------------- |
| Any `!` or `BREAKING CHANGE`                    | **major**     | 1.1.0 → 2.0.0   |
| Any `feat`                                      | **minor**     | 1.1.0 → 1.2.0   |
| Only `fix` or `perf`                            | **patch**     | 1.1.0 → 1.1.1   |
| Only `docs`, `chore`, `ci`, `build`, `style`, `refactor`, `test` | no release needed | |

The highest row that applies wins: a `feat` plus a `fix` is a minor release.

### Notes

Start from [`.github/release-notes-template.md`](.github/release-notes-template.md):

- **What's new**, **Fixes**, **Breaking changes**: one bullet per change, linked to its PR.
  Delete the sections that have nothing in them.
- Describe the change from the user's side ("Problems finished with the solution are now recorded"),
  not the code's side ("add `done` counter to blocks").
- End with the **Live** link and the **Full changes** compare link between the two tags.

### Steps

1. Merge the PRs for the release and update `main`.
2. Choose the version with the table above.
3. Fill in a copy of the notes template.
4. Create the release from the latest commit on `main`:

   ```sh
   gh release create vX.Y.Z --target "$(git rev-parse origin/main)" \
     --title "Unstuck vX.Y.Z" --notes-file notes.md
   ```

5. Check the release page and that the live site shows the change.

### Deployment

Every push to `main` runs the **Deploy** workflow: `npm run build` (`scripts/build-site.mjs`) copies the app into
`_site` and adds `?v=<hash of the file>` to every CSS, JS, font and image reference (JS modules through an
import map), then the workflow publishes `_site` to GitHub Pages if the [tests](#tests) pass. GitHub Pages lets browsers cache
files for 10 minutes; the hashes make sure a new `index.html` never loads an old stylesheet or script.
Nothing in the repo needs a version number, and pull requests run the same build to catch mistakes.

The actions in `.github/workflows` are pinned to exact commits, with the version in a comment, because a
tag can be moved to other code. Dependabot opens one PR a month with the updates. `deploy` doesn't run on
PRs, so after merging one, check that the deploy succeeded. Pin any new action the same way.

If you add a new CSS or JS file that `index.html` or another file references by path, add it to
`scripts/build-site.mjs`; the build fails if `index.html` is left with an unversioned reference.
