<p align="center"><img src="favicon.svg" width="72" alt=""></p>

<h1 align="center">Unstuck</h1>

<p align="center">A timer for drilling problems without getting stuck.</p>

<p align="center">
  <a href="https://tegarmndr.github.io/unstuck/"><b>Open Unstuck</b></a><br>
  Free for personal use · No account · English and Bahasa Indonesia
</p>

![A round in progress, the choices when time is up, and the mini timer](docs/screenshot.png)

Unstuck keeps one hard problem from taking over your study session. You try it on your own for fifteen minutes. If you're still stuck, you look for a hint, then for the method, and then you read the solution and move on. You can also go to the solution sooner. That's part of the method.

It works for anything you learn by doing exercises, like maths, physics, a language or coding. You bring the problems and the materials. Unstuck only keeps the time.

## How it works

| Round | Time | What you can look at |
| --- | --- | --- |
| 1 | 15 min | Nothing. Try it on your own. |
| 2 | 10 min | A hint, like a note in the book or the first step. |
| 3 | 5 min | The method, like a similar worked example, but not the answer. |
| After that | | The full solution. |

When a round ends, an alarm rings. You go to the next round, take five more minutes if you're close, or mark the problem as solved. You can change the length of each round in Settings.

The app has a step-by-step guide too: open **How to use** at the top of the page. **What you get** shows example results.

## Features

### Giving up is allowed, in any round

Press **See the solution** whenever you've had enough. Unstuck asks first, in case you pressed it by accident, and the round keeps running until you say yes. Then the timer stops, so you can read the solution and go on to the next problem.

<img src="docs/see-solution.png" width="760" alt="Unstuck asks whether to stop and see the solution. After a yes, it says it's time for the solution">

### A mini timer on top of your other apps

In Chrome and Edge, a small window opens when you start the timer. It stays in view while you read or write somewhere else, and it has its own buttons.

### A history of every problem

See how long each problem took, which round you solved it in, and which ones needed the solution. Give them names so you can find them again.

Working through a set, like a chapter or an exercise with several parts? Type its name in **Problem set**. Each part gets its own timer, and the history and the share images list them under the set's name.

<img src="docs/history.png" width="520" alt="A session summary with five named problems in two sets, their results and times">

### Images to share

Share a session as a summary, a list of problems or a timeline. The images are made in your browser and nothing is uploaded.

![The three share images: summary, problems grouped by set, and timeline](docs/share.webp)

### Five colours, light and dark

![The timer in violet, rose, peach, teal and sky](docs/themes.png)

### And the small things

- The alarm rings even when you're in another tab.
- Your session is still there after a refresh or a closed tab. After more than 6 hours away, you start fresh.
- **Share Unstuck** at the bottom of the page opens WhatsApp, Telegram, X and others with a short text ready. You can also share it as an image.
- Rest between problems and your work time pauses.
- If you're away for more than about 30 minutes, that time isn't counted as work.

## Why Unstuck exists

Unstuck started as a timer for coding practice. I used to force myself to understand every problem on my own, however long it took. In time I learned to accept that sometimes I couldn't solve it yet, and that understanding can also come from seeing the answer first and working back from it.

So Unstuck gives you a fair amount of time to try, then tells you when to look. Reading the solution is part of practising, not a failure.

None of this is specific to coding, so it works for any subject. If you do use it for coding, a hint could be the problem's topic tag, and the method could be the idea in the editorial without its code.

## Good to know

- The mini timer needs Chrome or Edge. The rest works in other browsers too.
- The alarm can't ring while the tab is closed. On a phone, it may not ring while the screen is locked.
- After a refresh, click the page once so your browser lets the alarm play.
- Unstuck keeps one session at a time, in the first tab you open.

## Privacy

There is no account and no tracking, and the page makes no requests to other sites. The links under **Share Unstuck** only open when you press them. Your settings and your current session are stored in your own browser. Pressing **Done** deletes the session, after asking you first.

## Running locally

Unstuck is plain HTML, CSS and JavaScript, with nothing to install or build.

```sh
git clone https://github.com/tegarmndr/unstuck.git
cd unstuck
python3 -m http.server 5500 --bind 127.0.0.1
```

Then open [http://localhost:5500](http://localhost:5500). To run the tests, use `npm install` once and then `npm test`, with [Node.js](https://nodejs.org) 20.19 or later.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow, the project layout and how releases are made.

## License

You can use, study and change Unstuck for personal, educational and other non-commercial purposes, under the [PolyForm Noncommercial License 1.0.0](LICENSE.md). Selling it or using it commercially needs written permission. If you share a copy, keep the license and the `Required Notice` line with it.

The fonts in `fonts/` have their own license, the SIL Open Font License.

For commercial use, contact [@tegarmndr](https://github.com/tegarmndr).

Copyright (c) 2026 Tegar Mandiri.
