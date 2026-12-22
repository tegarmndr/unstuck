// Every piece of text the app shows, by language. English is the default and the fallback.
//
// t(key, vars) looks a key up in the current language: a string with {placeholders}, or a function of
// vars for text that depends on numbers. Keys under "help." and "howto." may contain inline HTML
// (<b>, <i>); they are our own strings, never user input. Static text in index.html carries
// data-i18n="key" (text) or data-i18n-attr="attr:key;attr:key" (attributes) and is filled in by
// applyStatic().

import { STORAGE_KEYS } from "./config.js";

const en = {
  locale: "en-GB",

  // Header and guide
  tagline: "A timer for drilling problems without getting stuck.",
  "help.link": "How it works",
  "help.new": "New",
  "help.title": "How it works",
  "help.gotIt": "Got it",
  "help.langNote": "You can change the language and theme any time in Settings.",

  // Timer card
  "top.session": "Session",
  "top.paused": " · paused",
  "top.noProblem": "Timer not started",
  "top.problem": "Problem {problem} · ",
  "top.resting": "Resting",
  // The field over the buttons: the set the next problems go in
  "set.label": "Problem set",
  "set.placeholder": "Optional, e.g. Chapter 3",
  "phase.notStarted": "Not started",
  "phase.ready": "Ready to start",
  "phase.round": "Round {round}{ext}",
  "phase.timesUp": "Time's up",
  "phase.outOfRounds": "Time for the solution",
  "phase.resting": "Resting",
  "phase.complete": "Session complete",
  // The three chips under the ring: "Round 1" over "10 min"
  "pip.round": "Round {n}",
  "pip.time": "{min} min{ext}",
  /** " · +5 min" after the first extra 5 minutes in a round, " · +5 ×3" after the third.
   *  Non-breaking spaces keep "+5 ×3" together if the label wraps. */
  ext: ({ count, min }) => (count ? ` · +${min}${count > 1 ? ` ×${count}` : " min"}` : ""),
  /** "3 problems · 2 solved", plus " · 1 with solution" where there's room */
  tally: ({ done, solved, withSolution }) =>
    `${done} ${done === 1 ? "problem" : "problems"} · ${solved} solved` +
    (withSolution ? ` · ${done - solved} with solution` : ""),

  // Buttons
  "btn.startSession": "Start session",
  "btn.startTimer": "Start timer",
  "btn.rest": "Rest",
  "btn.endSession": "End session",
  "btn.solved": "Solved",
  "btn.thinkMore": "Think {min} more min",
  "btn.thinkMoreShort": "+{min} min",
  "btn.nextRound": "Go to round {round}",
  "btn.nextRoundShort": "Next round",
  "btn.finish": "Finish problem",
  "btn.giveUp": "See the solution",
  "btn.keepTrying": "Keep trying",
  "btn.seeSolution": "Yes, see the solution",
  "btn.seeSolutionShort": "Yes, see it",
  "btn.backToWork": "Back to work",
  "btn.done": "Done",
  // The question after "See the solution"
  "giveUp.ask": "Stop here and see the solution?",
  "giveUp.askShort": "See the solution?",
  "giveUp.note": "That's fine. Your history will show this problem as With solution.",
  "confirm.endSession": "End this session? You'll see a summary of it next.",
  "confirm.finishSession":
    "Clear this session? The summary, the names of problems and sets, and the times will be deleted. To keep them, cancel and download the image or copy the text first.",

  // Browser tab title
  "title.idle": "Unstuck",
  "title.running": "{cd} · Round {round} · Unstuck",
  "title.timesUp": "⏰ Time's up · Unstuck",
  "title.solution": "Time for the solution · Unstuck",
  "title.rest": "Resting · {cd} · Unstuck",
  "title.done": "Session complete · Unstuck",

  // Mini timer
  "mini.session": "Session {time}{paused}",
  "mini.problemTime": "Problem {problem} · {time}",
  "mini.round": "Round {round}/3{ext}",
  "mini.timesUp": "Round {round}/3 · Time's up",
  "mini.outOfRounds": "Round {round}/3 · See the solution",
  "mini.resting": "Resting",

  // Notifications
  "notify.title": "Time's up",
  "notify.roundOver": "Round {round} is over. Still stuck? That's fine, you can look a little further now.",
  "notify.outOfRounds": "You gave it a fair try. Now read the solution and move on.",

  // Bottom bar
  "bar.settings": "Settings",
  "bar.log": "History",
  "bar.mini": "Mini timer",
  "bar.miniOn": "On",
  "bar.miniOff": "Off",
  "bar.miniClosed": "The mini timer is closed. Click anywhere on this page to show it again.",

  // Small print at the bottom of the page
  notAi: "Unstuck is not an AI and can't answer problems for you. It's only a timer.",
  sourceCode: "Source code on GitHub",

  // "Share Unstuck": telling someone about the app. invite.text is a friend talking, so it's more casual.
  "invite.title": "Share Unstuck",
  "invite.note": "Send it to someone who's practising a lot of problems.",
  "invite.text":
    "Ever spend way too long on one problem? Try Unstuck. The timer tells you when to look for a hint and when to check the solution. Free, no sign-up.",
  "invite.copy": "Copy text and link",
  "invite.more": "Other apps",
  "invite.copyFailed": "Couldn't copy here. Select the text above and copy it yourself.",
  "invite.shareFailed": "Sharing isn't available here. Try Copy text and link.",
  "invite.asImage": "Share as an image",
  "invite.asImageNote": "Sized for stories and statuses. The address on it can't be tapped, so add the link too.",
  "invite.copyLink": "Copy link",
  "invite.imageFailed": "Couldn't make the image here. Try Copy text and link.",
  "invite.imageShareFailed": "Sharing isn't available here. Try Download image.",
  // On the image
  "invite.imageTitle": "Goal: 10 problems.\nAn hour later:\nstill on number 1.",
  "invite.imageAbout": "Unstuck is a timer for drilling problems.\nTime's up? Time to move on.",
  "invite.imageFree": "Try it free. No sign-up.",

  // "What you get": example results
  "showcase.title": "What you get",
  "showcase.open": "See what you get",
  "showcase.close": "Close",
  "showcase.note": "Examples from a finished session, in your language and colours.",
  "showcase.shareTitle": "Share your result",
  "showcase.share": "When a session ends, you can share it as an image: a summary, every problem, or a timeline.",
  "showcase.historyTitle": "See where your time went",
  "showcase.history":
    "The history lists every problem: how long it took, and whether you solved it or needed the solution.",
  "showcase.miniTitle": "Keep the time in view",
  "showcase.mini": "In Chrome and Edge, a mini timer stays on top of your other windows.",
  "example.topic": "Exam prep",
  "example.problem1": "Triangle angles",
  "example.problem2": "Quadratic word problem",
  "example.problem3": "Compound interest",
  "example.problem4": "Past tense, exercise 4",
  "example.problem5": "Passive voice, exercise 2",

  // Settings
  "settings.title": "Settings",
  "settings.rounds": "Round durations",
  "settings.inMinutes": "in minutes",
  "settings.round": "Round {n}",
  "settings.reset": "Reset to defaults",
  "settings.invalid": "Use a whole number from {min} to {max}.",
  "settings.nextRound": "Changes apply from the next round.",
  "settings.default": "Default: {defaults} min.",
  "settings.defaultWas": "Default was {defaults} min.",
  "settings.theme": "Theme",
  "theme.system": "System",
  "theme.light": "Light",
  "theme.dark": "Dark",
  "settings.colour": "Colour",
  "palette.violet": "Violet",
  "palette.rose": "Rose",
  "palette.peach": "Peach",
  "palette.teal": "Teal",
  "palette.sky": "Sky",
  "settings.language": "Language",

  // Session log
  "log.title": "Session summary",
  "log.started": "Started {time}",
  "log.workTime": "Work time",
  "log.restTime": "Rest time",
  "log.problems": "Problems",
  "log.solved": "Solved",
  "log.withSolution": "With solution",
  "log.work": "Work {n}",
  "log.rest": "Rest {n}",
  "log.problem": "Problem {n}",
  "log.nameOf": "Name of problem {n}",
  "log.rename": "Click to rename",
  "log.setName": "Name of the set",
  "log.renameSet": "Click to rename the set",
  "log.noSet": "No set",
  "log.inRound": "Round {round} · now",
  "log.solvedInRound": "Solved · round {round}",
  "log.usedSolution": "With solution",
  "log.now": "now",
  "log.extra": "+{min} min extra time",
  "log.away": "{time} away, not counted",
  "log.empty": "Your session history appears here once you start a session.",

  // Share
  "share.topic": "What did you practise?",
  "share.topicHint": "Optional, shown on the image",
  "share.topicPlaceholder": "e.g. Trigonometry",
  "share.format": "Image",
  "share.summary": "Summary",
  "share.summaryNote": "Total time, problem counts and topic. Portrait, 4:5.",
  "share.problems": "Problems",
  "share.problemsNote": "Every problem's name, time and result. Story, 9:16.",
  "share.timeline": "Timeline",
  "share.timelineNote": "Your work and rest blocks in order. Square, 1:1.",
  "share.problemCount": ({ done }) => `${done} ${done === 1 ? "problem" : "problems"}`,
  "share.more": "+{count} more",
  "share.otherProblems": "Other problems",
  "share.share": "Share",
  "share.download": "Download image",
  "share.copy": "Copy text",
  "share.saved": "Image saved.",
  "share.copied": "Copied. Paste it anywhere.",
  "share.copyFailed": "Couldn't copy here. Try Download image instead.",
  "share.shareFailed": "Sharing isn't available here. Try Download image or Copy text.",
  /** 7500000 → "2h 05m", 2700000 → "45m" */
  "share.duration": ({ h, m }) => (h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`),
  "share.focused": "of focused practice",
  "share.topicPill": "Topic · {topic}",
  /** Something to be proud of, whatever the result. */
  "share.headline": ({ done, solved }) => {
    if (!done) return "Put in the practice today";
    if (solved === done) return done === 1 ? "Solved it on my own" : `${done} for ${done}, all solved on my own`;
    if (solved > 0) return `Solved ${solved} of ${done} problems on my own`;
    return done === 1
      ? "Worked through a problem and learned from the solution"
      : `Worked through ${done} problems and learned every solution`;
  },
  "share.text": ({ topic, duration, done, solved }) => {
    const parts = [`${duration} of focused practice`];
    if (done) parts.push(`${done} ${done === 1 ? "problem" : "problems"}`, `${solved} solved on my own`);
    return `Today on Unstuck${topic ? ` (${topic})` : ""}: ${parts.join(" · ")} 💪`;
  },

  // The line under the buttons, per state
  "guide.idle": "Get your first problem ready, then press Start session. You do the work, Unstuck watches the time.",
  "guide.ready":
    "Pick a problem, then press Start timer. Try it on your own for {r1} minutes. You don't have to solve it.",
  "guide.extra": "{min} more minutes. Press Solved when you have the answer.",
  "guide.round1": "Try it without your book or notes. If you don't get it, that's fine: a hint comes next.",
  "guide.round2":
    "Look for a hint, like the topic or the first step, and try again. Needing one is part of the method.",
  "guide.round3":
    "Look up the method, but not the answer yet, and try once more. If it doesn't work out, the solution comes next.",
  "guide.timesUp1":
    "Stuck? That's fine. Look for a hint in round 2 ({mins} min), or take {min} more minutes if you're close.",
  "guide.timesUp2":
    "Still stuck? That's fine too. Look up the method in round 3 ({mins} min), or take {min} more minutes if you're close.",
  "guide.outOfRounds":
    "You gave it a fair try, so it's OK to give up here. Read the solution, take what you can from it, then press Finish problem and go on to the next one.",
  "guide.solution":
    "Read the solution, take what you can from it, then press Finish problem and go on to the next one.",
  "guide.rest": "Your work time is paused. Press Back to work when you're ready.",
  "guide.done": "Done clears this summary. To keep it, download the image or copy the text first.",
  // Instead of the line above, right after a session was put back
  "restored.running": "Your round is still running. Click or tap the page so the alarm can ring.",
  "restored.runningAway":
    "You were away for a while, so that time isn't counted. Click or tap the page so the alarm can ring.",
  "restored.away": "You were away for a while, so that time isn't counted.",
  "restored.expired": "Your last session was more than 6 hours ago, so this is a new start.",

  // How it works dialog (inline HTML allowed)
  "help.focusTitle": "Why use it?",
  "help.focus":
    "You only have to work on the problem. You don't need to check the clock, or wonder how long it's been and when to stop. Unstuck keeps track of that, and the alarm tells you when to move on, so you don't sink hours into one problem.",
  "help.whatTitle": "What is Unstuck?",
  "help.what":
    "Unstuck is a timer for <b>drilling</b>: practising by working through many problems, one after another. Each problem has a time limit, so a hard one doesn't use up your study time.",
  "help.roundsTitle": "How the rounds work",
  "help.lead":
    "Each problem gets up to three rounds. When a round ends and you're still stuck, stop and look up a little more. After the last one, read the solution and go on to the next problem. <b>You can also give up sooner, and that's fine. It's how the method works.</b>",
  "help.colRound": "Round",
  "help.colUse": "What you can look at",
  "help.minutes": "{min} min",
  "help.use1": "Nothing. Try it on your own.",
  "help.use2": "A hint, like a note in the book or the first step.",
  "help.use3": "The method, like a similar worked example, but not the answer.",
  "help.after": "After that",
  "help.useAfter": "The full solution.",
  "help.own": "You bring the problems and the materials. Unstuck keeps the time.",
  "help.sound": "Turn your <b>sound</b> on. The alarm beeps for about 30 seconds.",
  "help.notifications":
    "Allow <b>notifications</b> when your browser asks, so you know time is up while you're in another tab.",
  "help.phone":
    "<b>On a phone</b>, keep the screen on and stay on this page, or the alarm may not ring. A computer works best.",
  "help.logTitle": "Reading your history",
  "help.logProblems": "A problem's time runs from Start timer until you finish it. Click its name to change it.",
  "help.logSolved": "<b>Solved</b> means you found the answer yourself, with or without a hint.",
  "help.logWithSolution":
    "<b>With solution</b> means you read the full solution. That's practice too. Try the problem again another day.",
  "help.knowMini":
    "The <b>mini timer</b> (Chrome and Edge) stays on top of other apps. If you close it, click the page to bring it back. Press <b>Mini timer</b> to turn it off.",
  "help.knowTab":
    "Your session stays in <b>this browser</b> until you press Done, even if you close the tab. If the page stays closed for more than 6 hours, it starts over. The alarm can't ring while the tab is closed.",
  "help.knowShare": "<b>Share images</b> are made in your browser. Nothing is uploaded.",
  "help.habitTitle": "It comes with practice",
  "help.habit":
    "Looking at the solution doesn't mean you're not good enough. It's part of the process. A problem that needed the solution today can feel familiar the next time you meet one like it.",
  "help.whyTitle": "Why Unstuck exists",
  "help.why":
    "Unstuck started as a timer for coding practice. I used to force myself to understand every problem on my own. In time I learned to accept that I sometimes couldn't yet, and that understanding can come after seeing the answer. So Unstuck gives you time to try, then tells you when to look. It works the same way for any subject.",

  // "How to use": the user guide (inline HTML allowed)
  "howto.title": "How to use",
  "howto.note": "Every button, from starting a session to sharing it.",
  "howto.mention": "Ready to try it?",
  "howto.open": "See how to use it, step by step",
  "howto.prepareTitle": "1. Get ready",
  "howto.prepareProblems":
    "Pick a few problems that come with solutions, and keep your book or notes within reach. You won't need those until round 2.",
  "howto.workTitle": "2. Work on a problem",
  "howto.startSession": "Press <b>Start session</b> when you sit down to practise. Your work time starts here.",
  "howto.sets":
    "Working through a set, like a chapter or an exercise with several parts? Type its name in <b>Problem set</b>. Each part gets its own timer, and the next problems go in the set too, until you change it.",
  "howto.startTimer":
    "With the problem in front of you, press <b>Start timer</b>. Round 1 begins, and you can switch to another tab or window.",
  "howto.solved": "If you find the answer, press <b>Solved</b>. You don't have to wait for the alarm.",
  "howto.giveUp":
    "If you'd rather stop, press <b>See the solution</b>. You can do that in any round, and it asks first in case you pressed it by accident.",
  "howto.alarmTitle": "3. When the alarm rings",
  "howto.alarm": "The round is over. Press the button that fits, and the alarm stops.",
  "howto.colButton": "Button",
  "howto.colWhen": "When to press it",
  "howto.nextRound": "You're stuck. In the next round you can look up a little more.",
  "howto.thinkMore": "You're close. You can use it more than once.",
  "howto.solvedLate": "You have the answer.",
  "howto.giveUpLate": "You'd rather skip the rounds that are left and read the solution now.",
  "howto.finish":
    "Shown after round 3, or after <b>See the solution</b>. Read the solution first, then press it to go on.",
  "howto.betweenTitle": "4. Between problems",
  "howto.nextProblem": "You're ready for the next problem. It starts at round 1 again.",
  "howto.rest": "You need a break. Your work time pauses until you press <b>Back to work</b>.",
  "howto.endSession": "You're done for now. You'll see a summary of the session.",
  "howto.shareTitle": "Sharing your session",
  "howto.shareTopic": "After <b>End session</b>, scroll down the summary. You can add a topic to show on the image.",
  "howto.shareImage":
    "Pick an image: <b>Summary</b> for the totals, <b>Problems</b> for each problem, or <b>Timeline</b> for your work and rest.",
  "howto.shareSend": "Press <b>Download image</b> or <b>Copy text</b>. Some browsers also have a <b>Share</b> button.",
  "howto.shareDone": "<b>Done</b> deletes the session, so save what you want to keep first.",
  "howto.names": "Names can be up to {chars} characters. They also show on the <b>Problems</b> image.",
  "help.logSets":
    "Problems in a set are listed under its name, numbered from 1. Click the set's name to rename it, or to put problems that have no set in one.",
  "howto.miniTitle": "The mini timer",
  "howto.miniButtons": "It has the same buttons, so you can go on to the next round without coming back here.",
  "howto.settingsTitle": "Changing the settings",
  "howto.settingsRounds":
    "A round can be {min} to {max} minutes long. If one is running, the change applies from the next round.",
  "howto.settingsLook": "Theme, colour and language change right away. The share images use them too.",
  "howto.leaveTitle": "Closing or refreshing the page",
  "howto.away":
    "If you're away for more than about 30 minutes, that time isn't counted as work, and the round goes on from where it was.",
  "howto.oneTab": "Use one tab at a time. Only the first one you open keeps the session.",
  "howto.troubleTitle": "If something doesn't work",
  "howto.noAlarm":
    "<b>No alarm:</b> check that the tab isn't muted. After a refresh, click the page once so your browser lets it play sound.",
  "howto.noNotification": "<b>No notification:</b> allow notifications for this site in your browser's settings.",
  "howto.noMini":
    "<b>No mini timer:</b> it needs Chrome or Edge on a computer. Press <b>Mini timer</b> below the timer to turn it on.",
  "howto.miniTabs":
    "<b>The mini timer doesn't open when you switch tabs:</b> browsers only let it open after a click on this page. Leave it open: it stays on top of other apps.",
};

const id = {
  locale: "id-ID",

  tagline: "Timer drilling soal, biar tidak kelamaan di satu soal.",
  "help.link": "Cara kerja",
  "help.new": "Baru",
  "help.title": "Cara kerja",
  "help.gotIt": "Mengerti",
  "help.langNote": "Bahasa dan tema bisa diganti kapan saja di Pengaturan.",

  "top.session": "Sesi",
  "top.paused": " · dijeda",
  "top.noProblem": "Timer belum jalan",
  "top.problem": "Soal {problem} · ",
  "top.resting": "Istirahat",
  "set.label": "Set soal",
  "set.placeholder": "Opsional, mis. Bab 3",
  "phase.notStarted": "Belum mulai",
  "phase.ready": "Siap mulai",
  "phase.round": "Ronde {round}{ext}",
  "phase.timesUp": "Waktu habis",
  "phase.outOfRounds": "Saatnya lihat pembahasan",
  "phase.resting": "Istirahat",
  "phase.complete": "Sesi selesai",
  "pip.round": "Ronde {n}",
  "pip.time": "{min} menit{ext}",
  ext: ({ count, min }) => (count ? ` · +${min}${count > 1 ? ` ×${count}` : " mnt"}` : ""),
  tally: ({ done, solved, withSolution }) =>
    `${done} soal · ${solved} berhasil${withSolution ? ` · ${done - solved} pembahasan` : ""}`,

  "btn.startSession": "Mulai sesi",
  "btn.startTimer": "Mulai timer",
  "btn.rest": "Istirahat",
  "btn.endSession": "Akhiri sesi",
  "btn.solved": "Berhasil",
  "btn.thinkMore": "Tambah {min} menit",
  "btn.thinkMoreShort": "+{min} mnt",
  "btn.nextRound": "Lanjut ke ronde {round}",
  "btn.nextRoundShort": "Lanjut",
  "btn.finish": "Soal selesai",
  "btn.giveUp": "Lihat pembahasan",
  "btn.keepTrying": "Lanjut mencoba",
  "btn.seeSolution": "Ya, lihat pembahasan",
  "btn.seeSolutionShort": "Ya, lihat",
  "btn.backToWork": "Lanjut latihan",
  "btn.done": "Selesai",
  "giveUp.ask": "Berhenti di sini dan lihat pembahasannya?",
  "giveUp.askShort": "Lihat pembahasan?",
  "giveUp.note": "Tidak apa-apa. Di riwayat, soal ini ditandai Pakai pembahasan.",
  "confirm.endSession": "Akhiri sesi ini? Setelah ini kamu akan melihat ringkasannya.",
  "confirm.finishSession":
    "Hapus sesi ini? Ringkasan, judul soal, nama set, dan durasinya akan terhapus. Kalau ingin menyimpannya, batalkan, lalu unduh gambar atau salin teksnya dulu.",

  "title.idle": "Unstuck",
  "title.running": "{cd} · Ronde {round} · Unstuck",
  "title.timesUp": "⏰ Waktu habis · Unstuck",
  "title.solution": "Saatnya lihat pembahasan · Unstuck",
  "title.rest": "Istirahat · {cd} · Unstuck",
  "title.done": "Sesi selesai · Unstuck",

  "mini.session": "Sesi {time}{paused}",
  "mini.problemTime": "Soal {problem} · {time}",
  "mini.round": "Ronde {round}/3{ext}",
  "mini.timesUp": "Ronde {round}/3 · Waktu habis",
  "mini.outOfRounds": "Ronde {round}/3 · Lihat pembahasan",
  "mini.resting": "Istirahat",

  "notify.title": "Waktu habis",
  "notify.roundOver": "Ronde {round} selesai. Masih buntu? Tidak apa-apa, di ronde berikutnya kamu boleh cari bantuan.",
  "notify.outOfRounds": "Kamu sudah cukup mencoba. Sekarang baca pembahasannya, lalu lanjut.",

  "bar.settings": "Pengaturan",
  "bar.log": "Riwayat",
  "bar.mini": "Timer mini",
  "bar.miniOn": "Aktif",
  "bar.miniOff": "Mati",
  "bar.miniClosed": "Timer mini tertutup. Klik di mana saja di halaman ini untuk menampilkannya lagi.",

  notAi: "Unstuck bukan AI dan tidak bisa menjawab soal untukmu. Ini hanya timer.",
  sourceCode: "Kode sumber di GitHub",

  "invite.title": "Bagikan Unstuck",
  "invite.note": "Kirim ke teman yang lagi banyak latihan soal.",
  "invite.text":
    "Suka kelamaan di satu nomor pas latihan soal? Cobain Unstuck deh. Timernya ngasih tahu kapan waktunya cari petunjuk dan kapan buka pembahasan. Gratis, nggak perlu daftar.",
  "invite.copy": "Salin teks dan link",
  "invite.more": "Aplikasi lain",
  "invite.copyFailed": "Tidak bisa menyalin di sini. Blok teks di atas, lalu salin sendiri.",
  "invite.shareFailed": "Tidak bisa membagikan dari sini. Coba Salin teks dan link.",
  "invite.asImage": "Bagikan sebagai gambar",
  "invite.asImageNote": "Pas untuk Story atau Status. Alamat di gambar tidak bisa diklik, jadi sertakan link juga.",
  "invite.copyLink": "Salin link",
  "invite.imageFailed": "Gambarnya tidak bisa dibuat di sini. Coba Salin teks dan link.",
  "invite.imageShareFailed": "Tidak bisa membagikan dari sini. Coba Unduh gambar.",
  "invite.imageTitle": "Niatnya 10 soal.\nSejam kemudian,\nmasih nomor 1.",
  "invite.imageAbout": "Unstuck itu timer buat drilling soal.\nWaktunya habis? Saatnya lanjut.",
  "invite.imageFree": "Coba gratis, tanpa daftar.",

  // "What you get": example results
  "showcase.title": "Contoh hasil",
  "showcase.open": "Lihat contoh hasilnya",
  "showcase.close": "Tutup",
  "showcase.note": "Dari satu contoh sesi, mengikuti bahasa dan warna pilihanmu.",
  "showcase.shareTitle": "Bagikan hasilmu",
  "showcase.share":
    "Setelah sesi berakhir, hasilnya bisa dibagikan sebagai gambar: ringkasan, semua soal, atau linimasa.",
  "showcase.historyTitle": "Tahu waktumu habis di soal mana",
  "showcase.history":
    "Riwayat mencatat setiap soal: berapa lama dikerjakan, dan apakah kamu bisa mengerjakannya sendiri atau perlu pembahasan.",
  "showcase.miniTitle": "Waktu selalu terlihat",
  "showcase.mini": "Di Chrome dan Edge, timer mini tetap tampil di atas jendela lain.",
  "example.topic": "Persiapan ujian",
  "example.problem1": "Sudut segitiga",
  "example.problem2": "Persamaan kuadrat",
  "example.problem3": "Bunga majemuk",
  "example.problem4": "Past tense, latihan 4",
  "example.problem5": "Kalimat pasif, latihan 2",

  "settings.title": "Pengaturan",
  "settings.rounds": "Durasi ronde",
  "settings.inMinutes": "dalam menit",
  "settings.round": "Ronde {n}",
  "settings.reset": "Kembalikan ke default",
  "settings.invalid": "Isi angka bulat dari {min} sampai {max}.",
  "settings.nextRound": "Perubahan berlaku mulai ronde berikutnya.",
  "settings.default": "Default: {defaults} menit.",
  "settings.defaultWas": "Default-nya {defaults} menit.",
  "settings.theme": "Tema",
  "theme.system": "Sistem",
  "theme.light": "Terang",
  "theme.dark": "Gelap",
  "settings.colour": "Warna",
  "palette.violet": "Ungu",
  "palette.rose": "Merah muda",
  "palette.peach": "Peach",
  "palette.teal": "Toska",
  "palette.sky": "Biru",
  "settings.language": "Bahasa",

  "log.title": "Ringkasan sesi",
  "log.started": "Mulai {time}",
  "log.workTime": "Waktu latihan",
  "log.restTime": "Waktu istirahat",
  "log.problems": "Soal",
  "log.solved": "Berhasil",
  "log.withSolution": "Pembahasan",
  "log.work": "Latihan {n}",
  "log.rest": "Istirahat {n}",
  "log.problem": "Soal {n}",
  "log.nameOf": "Judul soal {n}",
  "log.rename": "Klik untuk mengganti judul",
  "log.setName": "Nama set soal",
  "log.renameSet": "Klik untuk mengganti nama set",
  "log.noSet": "Tanpa set",
  "log.inRound": "Ronde {round} · sekarang",
  "log.solvedInRound": "Berhasil · ronde {round}",
  "log.usedSolution": "Pakai pembahasan",
  "log.now": "sekarang",
  "log.extra": "+{min} menit tambahan",
  "log.away": "Ditinggal {time}, tidak dihitung",
  "log.empty": "Riwayat sesimu akan muncul di sini setelah kamu memulai sesi.",

  "share.topic": "Tadi latihan apa?",
  "share.topicHint": "Opsional, tampil di gambar",
  "share.topicPlaceholder": "Contoh: Trigonometri",
  "share.format": "Gambar",
  "share.summary": "Ringkasan",
  "share.summaryNote": "Total waktu, jumlah soal, dan topik. Potret, 4:5.",
  "share.problems": "Per soal",
  "share.problemsNote": "Judul, durasi, dan hasil setiap soal. Story, 9:16.",
  "share.timeline": "Linimasa",
  "share.timelineNote": "Urutan waktu latihan dan istirahatmu. Persegi, 1:1.",
  "share.problemCount": "{done} soal",
  "share.more": "+{count} lagi",
  "share.otherProblems": "Soal lainnya",
  "share.share": "Bagikan",
  "share.download": "Unduh gambar",
  "share.copy": "Salin teks",
  "share.saved": "Gambar tersimpan.",
  "share.copied": "Tersalin. Tempel di mana saja.",
  "share.copyFailed": "Tidak bisa menyalin di sini. Coba Unduh gambar.",
  "share.shareFailed": "Tidak bisa membagikan dari sini. Coba Unduh gambar atau Salin teks.",
  "share.duration": ({ h, m }) => (h ? `${h}j ${String(m).padStart(2, "0")}m` : `${m}m`),
  "share.focused": "total latihan",
  "share.topicPill": "Topik · {topic}",
  "share.headline": ({ done, solved }) => {
    if (!done) return "Hari ini tetap latihan";
    if (solved === done)
      return done === 1 ? "1 soal berhasil kukerjakan sendiri" : `${done} soal, semuanya berhasil kukerjakan sendiri`;
    if (solved > 0) return `${solved} dari ${done} soal berhasil kukerjakan sendiri`;
    return done === 1
      ? "Mengerjakan satu soal dan belajar dari pembahasannya"
      : `Mengerjakan ${done} soal dan belajar dari setiap pembahasannya`;
  },
  "share.text": ({ topic, duration, done, solved }) => {
    const parts = [`latihan ${duration}`];
    if (done) parts.push(`${done} soal`, `${solved} berhasil kukerjakan sendiri`);
    return `Hari ini di Unstuck${topic ? ` (${topic})` : ""}: ${parts.join(" · ")} 💪`;
  },

  "guide.idle":
    "Siapkan soal pertamamu, lalu tekan Mulai sesi. Kamu kerjakan soalnya, Unstuck yang menghitung waktunya.",
  "guide.ready":
    "Pilih satu soal, lalu tekan Mulai timer. Coba sendiri selama {r1} menit. Tidak harus sampai ketemu jawabannya.",
  "guide.extra": "Tambahan {min} menit. Tekan Berhasil kalau jawabannya sudah ketemu.",
  "guide.round1":
    "Coba dulu tanpa buku atau catatan. Kalau belum ketemu, tidak apa-apa: setelah ini kamu boleh cari petunjuk.",
  "guide.round2":
    "Cari petunjuk, misalnya topik atau langkah pertamanya, lalu coba lagi. Butuh petunjuk itu wajar, memang bagian dari metodenya.",
  "guide.round3":
    "Lihat caranya, tapi jangan jawabannya dulu, lalu coba sekali lagi. Kalau belum berhasil, setelah ini kamu boleh baca pembahasannya.",
  "guide.timesUp1":
    "Buntu? Tidak apa-apa. Cari petunjuk di ronde 2 ({mins} menit), atau tambah {min} menit kalau sudah hampir ketemu.",
  "guide.timesUp2":
    "Masih buntu? Tetap tidak apa-apa. Lihat caranya di ronde 3 ({mins} menit), atau tambah {min} menit kalau sudah hampir ketemu.",
  "guide.outOfRounds":
    "Kamu sudah cukup mencoba, jadi boleh menyerah di sini. Baca pembahasannya, pahami sebisamu, lalu tekan Soal selesai dan lanjut ke soal berikutnya.",
  "guide.solution": "Baca pembahasannya, pahami sebisamu, lalu tekan Soal selesai dan lanjut ke soal berikutnya.",
  "guide.rest": "Waktu latihanmu dijeda. Tekan Lanjut latihan kalau sudah siap.",
  "guide.done":
    "Tombol Selesai menghapus ringkasan ini. Kalau ingin menyimpannya, unduh gambar atau salin teksnya dulu.",
  "restored.running": "Rondemu masih berjalan. Klik atau ketuk halaman ini supaya alarmnya bisa berbunyi.",
  "restored.runningAway":
    "Kamu sempat pergi cukup lama, jadi waktunya tidak dihitung. Klik atau ketuk halaman ini supaya alarmnya bisa berbunyi.",
  "restored.away": "Kamu sempat pergi cukup lama, jadi waktunya tidak dihitung.",
  "restored.expired": "Sesi terakhirmu sudah lebih dari 6 jam yang lalu, jadi kamu mulai dari awal lagi.",

  "help.focusTitle": "Kenapa pakai Unstuck?",
  "help.focus":
    "Kamu tinggal fokus mengerjakan soal. Tidak perlu melirik jam, atau memikirkan sudah berapa lama dan kapan harus berhenti. Unstuck yang menghitung waktunya, dan alarmnya memberi tahu kapan saatnya lanjut, jadi kamu tidak kelamaan di satu soal.",
  "help.whatTitle": "Apa itu Unstuck?",
  "help.what":
    "Unstuck adalah timer untuk <b>drilling</b>, yaitu berlatih dengan mengerjakan banyak soal satu per satu. Setiap soal punya batas waktu, jadi satu soal yang sulit tidak menghabiskan waktu belajarmu.",
  "help.roundsTitle": "Tiga ronde untuk setiap soal",
  "help.lead":
    "Setiap soal dikerjakan dalam paling banyak tiga ronde. Kalau waktunya habis dan kamu masih buntu, lanjut ke ronde berikutnya. Di setiap ronde, bantuan yang boleh kamu lihat bertambah. Setelah ronde terakhir, baca pembahasannya, lalu lanjut ke soal berikutnya. <b>Kamu juga boleh menyerah lebih cepat, dan itu tidak apa-apa. Memang begitu metodenya.</b>",
  "help.colRound": "Ronde",
  "help.colUse": "Yang boleh dilihat",
  "help.minutes": "{min} menit",
  "help.use1": "Belum ada. Coba sendiri dulu.",
  "help.use2": "Petunjuk, misalnya catatan di buku atau langkah pertamanya.",
  "help.use3": "Cara pengerjaannya, misalnya dari contoh soal yang mirip, tapi belum jawabannya.",
  "help.after": "Setelah itu",
  "help.useAfter": "Pembahasan lengkapnya.",
  "help.own": "Soal dan materinya kamu siapkan sendiri. Unstuck yang menghitung waktunya.",
  "help.sound": "Nyalakan <b>suara</b>. Alarmnya berbunyi sekitar 30 detik.",
  "help.notifications":
    "Izinkan <b>notifikasi</b> saat browser memintanya, supaya kamu tahu waktunya habis saat sedang di tab lain.",
  "help.phone":
    "<b>Di HP</b>, biarkan layar menyala dan tetap di halaman ini. Kalau tidak, alarmnya mungkin tidak berbunyi. Paling enak dipakai di komputer.",
  "help.logTitle": "Membaca riwayat",
  "help.logProblems": "Durasi soal dihitung dari Mulai timer sampai soalnya selesai. Klik judulnya untuk menggantinya.",
  "help.logSolved": "<b>Berhasil</b> berarti kamu menemukan jawabannya sendiri, dengan atau tanpa petunjuk.",
  "help.logWithSolution":
    "<b>Pakai pembahasan</b> berarti kamu membaca pembahasan lengkapnya. Itu juga latihan. Coba lagi soalnya di hari lain.",
  "help.knowMini":
    "<b>Timer mini</b> (Chrome dan Edge) selalu tampil di atas aplikasi lain. Kalau tertutup, klik halaman ini untuk memunculkannya lagi. Untuk mematikannya, tekan tombol <b>Timer mini</b>.",
  "help.knowTab":
    "Sesimu tersimpan di <b>browser ini</b> sampai kamu menekan Selesai, walaupun tab-nya ditutup. Kalau halamannya tertutup lebih dari 6 jam, kamu mulai dari awal lagi. Alarm tidak bisa berbunyi selama tab tertutup.",
  "help.knowShare": "<b>Gambar untuk dibagikan</b> dibuat di browsermu. Tidak ada yang diunggah.",
  "help.habitTitle": "Bisa karena biasa",
  "help.habit":
    "Melihat jawaban bukan tanda kamu tidak mampu. Itu memang bagian dari prosesnya. Soal yang hari ini perlu pembahasan bisa terasa tidak asing lagi saat kamu bertemu soal yang mirip.",
  "help.whyTitle": "Kenapa ada Unstuck",
  "help.why":
    "Unstuck awalnya timer untuk latihan coding. Dulu saya memaksakan diri harus paham setiap soal sendiri. Lama-lama saya belajar menerima kalau memang belum bisa, dan ternyata paham bisa datang setelah melihat jawabannya dulu. Jadi Unstuck memberi waktu untuk mencoba, lalu memberi tahu kapan waktunya melihat jawaban. Cara ini berlaku untuk pelajaran apa saja.",

  // "How to use": the user guide (inline HTML allowed)
  "howto.title": "Cara pakai",
  "howto.note": "Penjelasan semua tombol, dari memulai sesi sampai membagikan hasilnya.",
  "howto.mention": "Siap mencoba?",
  "howto.open": "Lihat cara pakainya langkah demi langkah",
  "howto.prepareTitle": "1. Siapkan dulu",
  "howto.prepareProblems":
    "Pilih beberapa soal yang ada pembahasannya, lalu taruh buku atau catatan di dekatmu. Keduanya baru dipakai mulai ronde 2.",
  "howto.workTitle": "2. Kerjakan satu soal",
  "howto.startSession": "Tekan <b>Mulai sesi</b> saat mulai berlatih. Waktu latihanmu dihitung dari sini.",
  "howto.sets":
    "Mengerjakan satu set soal, misalnya satu bab atau satu latihan yang terdiri dari beberapa bagian? Tulis namanya di <b>Set soal</b>. Setiap bagian punya timer sendiri, dan soal-soal berikutnya ikut masuk ke set itu sampai kamu menggantinya.",
  "howto.startTimer":
    "Kalau soalnya sudah di depanmu, tekan <b>Mulai timer</b>. Ronde 1 dimulai, dan kamu boleh pindah ke tab atau jendela lain.",
  "howto.solved": "Kalau jawabannya ketemu, tekan <b>Berhasil</b>. Tidak perlu menunggu alarm.",
  "howto.giveUp":
    "Kalau ingin berhenti, tekan <b>Lihat pembahasan</b>. Boleh di ronde mana pun, dan Unstuck akan bertanya dulu, siapa tahu tombolnya tidak sengaja tertekan.",
  "howto.alarmTitle": "3. Saat alarm berbunyi",
  "howto.alarm": "Rondenya sudah habis. Tekan tombol yang sesuai, dan alarmnya berhenti.",
  "howto.colButton": "Tombol",
  "howto.colWhen": "Kapan ditekan",
  "howto.nextRound": "Kamu buntu. Di ronde berikutnya kamu boleh cari bantuan lebih banyak.",
  "howto.thinkMore": "Sudah hampir ketemu. Boleh dipakai lebih dari sekali.",
  "howto.solvedLate": "Jawabannya sudah ketemu.",
  "howto.giveUpLate": "Kamu ingin melewati sisa rondenya dan langsung baca pembahasannya.",
  "howto.finish":
    "Muncul setelah ronde 3, atau setelah <b>Lihat pembahasan</b>. Baca pembahasannya dulu, lalu tekan ini untuk lanjut.",
  "howto.betweenTitle": "4. Setelah satu soal selesai",
  "howto.nextProblem": "Kamu siap lanjut ke soal berikutnya. Soal baru mulai lagi dari ronde 1.",
  "howto.rest": "Kamu mau istirahat sebentar. Waktu latihanmu berhenti sampai kamu menekan <b>Lanjut latihan</b>.",
  "howto.endSession": "Kamu sudah selesai latihan. Ringkasan sesinya akan muncul.",
  "howto.shareTitle": "Membagikan sesi",
  "howto.shareTopic":
    "Setelah <b>Akhiri sesi</b>, gulir ringkasannya ke bawah. Kamu bisa menambahkan topik untuk ditampilkan di gambar.",
  "howto.shareImage":
    "Pilih gambarnya: <b>Ringkasan</b> untuk totalnya, <b>Per soal</b> untuk setiap soal, atau <b>Linimasa</b> untuk waktu latihan dan istirahat.",
  "howto.shareSend":
    "Tekan <b>Unduh gambar</b> atau <b>Salin teks</b>. Di beberapa browser ada juga tombol <b>Bagikan</b>.",
  "howto.shareDone": "Tombol <b>Selesai</b> menghapus sesinya, jadi simpan dulu hasilnya kalau masih perlu.",
  "howto.names": "Judul soal maksimal {chars} karakter, dan ikut tampil di gambar <b>Per soal</b>.",
  "help.logSets":
    "Soal dalam satu set dikelompokkan di bawah nama setnya dan dinomori mulai dari 1. Klik nama setnya untuk menggantinya, atau untuk memasukkan soal yang belum punya set ke dalam satu set.",
  "howto.miniTitle": "Timer mini",
  "howto.miniButtons": "Tombolnya sama, jadi kamu bisa lanjut ke ronde berikutnya tanpa kembali ke halaman ini.",
  "howto.settingsTitle": "Mengubah pengaturan",
  "howto.settingsRounds":
    "Satu ronde bisa {min} sampai {max} menit. Kalau ada ronde yang sedang berjalan, perubahannya berlaku mulai ronde berikutnya.",
  "howto.settingsLook": "Tema, warna, dan bahasa langsung berubah, termasuk di gambar untuk dibagikan.",
  "howto.leaveTitle": "Menutup atau memuat ulang halaman",
  "howto.away":
    "Kalau kamu pergi lebih dari sekitar 30 menit, waktunya tidak dihitung sebagai waktu latihan, dan rondenya lanjut dari posisi terakhir.",
  "howto.oneTab": "Pakai satu tab saja. Hanya tab pertama yang kamu buka yang menyimpan sesinya.",
  "howto.troubleTitle": "Kalau ada yang tidak berfungsi",
  "howto.noAlarm":
    "<b>Alarm tidak berbunyi:</b> pastikan tab-nya tidak dibisukan. Setelah memuat ulang halaman, klik halamannya sekali supaya browser mengizinkan suara.",
  "howto.noNotification": "<b>Notifikasi tidak muncul:</b> izinkan notifikasi untuk situs ini di pengaturan browser.",
  "howto.noMini":
    "<b>Timer mini tidak muncul:</b> timer mini butuh Chrome atau Edge di komputer. Tekan <b>Timer mini</b> di bawah timer untuk mengaktifkannya.",
  "howto.miniTabs":
    "<b>Timer mini tidak muncul saat pindah tab:</b> browser hanya mengizinkannya terbuka setelah kamu mengklik halaman ini. Biarkan tetap terbuka, karena ia selalu tampil di atas aplikasi lain.",
};

export const STRINGS = { en, id };
export const LANGUAGES = ["en", "id"];

const STORAGE_KEY = STORAGE_KEYS.lang;

/** Indonesian if it's anywhere in the browser's language list, otherwise English. */
function browserLanguage() {
  const preferred = navigator.languages?.length ? navigator.languages : [navigator.language || ""];
  return preferred.some((l) => /^(id|in)\b/i.test(l)) ? "id" : "en";
}

/** The language the visitor picked, or the browser's until they pick one. Only a pick is stored. */
export function startingLanguage() {
  try {
    const picked = localStorage.getItem(STORAGE_KEY);
    if (LANGUAGES.includes(picked)) return picked;
  } catch {}
  return browserLanguage();
}

let lang = startingLanguage();
export const currentLanguage = () => lang;

const listeners = [];
/** Called after the language changes, so the page can re-render its dynamic text. */
export const onLanguageChange = (fn) => listeners.push(fn);

/** Applies a language; remember: false applies it without counting as the visitor's choice. */
export function setLanguage(next, { remember = true } = {}) {
  lang = LANGUAGES.includes(next) ? next : "en";
  if (remember) {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {}
  }
  document.documentElement.lang = lang;
  document
    .querySelectorAll("[data-lang-choice]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.langChoice === lang)));
  applyStatic();
  listeners.forEach((fn) => fn(lang));
}

/** The text for `key` in the current language, with {placeholders} filled from `vars`. */
export function t(key, vars = {}) {
  const value = STRINGS[lang][key] ?? en[key];
  if (value === undefined) {
    console.warn(`i18n: missing key "${key}"`);
    return key;
  }
  if (typeof value === "function") return value(vars);
  return value.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? vars[name] : match));
}

/** Locale for dates and times, e.g. "en-GB". */
export const locale = () => t("locale");

/** Fills in the static text in the page (or in another root, like the mini timer). */
export function applyStatic(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll("[data-i18n-attr]").forEach((el) => {
    for (const pair of el.dataset.i18nAttr.split(";")) {
      const [attr, key] = pair.split(":");
      el.setAttribute(attr, t(key));
    }
  });
}
