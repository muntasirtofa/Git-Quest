# GIT QUEST — a 22-level version-control adventure

You play by typing **real Git commands** into an in-game terminal — but not
every level is a movement puzzle. There are logic/deduction games, real-time
arcade action (mouse-aim shooting, Temple-Run-style dodging, racing,
rhythm), a classic Nokia-style Snake, and a Hill-Climb-Racing-style physics
climb — each mapped to a different real git concept.

## Before you play: identity

**Level 1 requires you to set your identity first**, using the real git
identity command:

```
git config user.name "Your ID"
```

This captures your ID for the rest of the session — it's used to name your
final downloaded file, so use your real student ID or name here.

## How to run it

You need PHP installed (just PHP — no database, no installs beyond that).

**Mac/Linux:** unzip, then double-click `run.sh` (or `./run.sh` in a terminal).
**Windows:** unzip, then double-click `run.bat`.

Your browser opens automatically at `http://localhost:8000`.

Don't have PHP? The game still runs fully if you just open `index.html`
directly — you'll only lose the server-verified timer (falls back to a local
one) and the automatic copy saved into `/save`.

## Playing

Start with `git init` on the boot screen, then follow each level's objective.
Full command list:

```
git config user.name "ID"                (set your identity — level 1 first)
git status
git add up | down | left | right          (movement)
git add <dir> <dir> ...                    (stage several moves in one line)
git add <dir> <count>                      (shorthand, e.g. git add right 6)
git add <file>                             (stage a build order, where craftable)
git commit -m "your message"
git branch                                 (lists every path available from here)
git branch <name>                          (opens a path AND reveals what it holds)
git checkout <name>
git checkout --force                       (Temple-Run style escape, where present)
git merge <name>
git mv <item> <destination>                (relocate cargo)
git cherry-pick <item>                     (grab one item from a created branch)
git rebase <name>                          (replay a branch's moves onto it)
git rebase --squash                        (2048-style commit squashing, where present)
git diff                                   (spot-the-difference, where present)
git blame                                  (deduction puzzle, where present)
git rm                                     (shooting gallery, where present)
git clone                                  (racing minigame, where present)
git tag                                    (rhythm minigame, where present)
git reflog                                 (Snake, where present)
git push --force                           (Hill Climb Racing, where present)
git fetch                                  (catch remote data — merge to apply it)
git pull
git push
git stash / git stash pop
git log
git reset --hard <commit-id>
git help
```

## The 22 levels

1.  **Boot Camp** — `config`, `status`, `commit` (sets your identity)
2.  **First Steps** — `add`, `commit` (stage-then-apply movement)
3.  **The Quarry** — push crates onto plates
4.  **Fork in the Road** — `branch`, `checkout`
5.  **Conflict Zone** — `merge` (match-3 minigame to resolve the conflict)
6.  **Spot the Diff** — `diff` (click every tile that changed between two rooms)
7.  **The Forge** — gather materials, `git add bridge.md` + `commit` to **build** a bridge
8.  **Cargo Bay** — `git mv` to **relocate** cargo directly onto target pads
9.  **Fetch Frenzy** — `fetch` (real-time catch/dodge reflex game), `merge origin/main` to apply it
10. **Outpost Sync** — `pull`, `push`
11. **Cherry Orchard** — `cherry-pick` a single item from a branch without checking it out
12. **Blame Trail** — `blame` (deduction puzzle: read the clues, accuse the right suspect)
13. **The Vault** — `stash`, `stash pop`
14. **Squash Match** — `rebase --squash` (2048-style tile merging)
15. **Bug Hunt** — `rm` (mouse-aim shooting gallery — aim with your mouse, click to shoot, A/D to slide your shield)
16. **Escape Run** — `checkout --force` (Temple-Run style lane runner — A/D switch lanes, W jumps, S ducks)
17. **Clone Race** — `clone` (racing minigame — W accelerates, S brakes, A/D steer)
18. **Tag Rush** — `tag` (rhythm minigame — press SPACE or click exactly on the beat)
19. **The Gauntlet** — no new commands, just mastery: branch + cherry-pick + stash combined
20. **Reflog Snake** — `reflog` (classic Nokia-style Snake — arrow keys/WASD, eat 8 checkpoints)
21. **Force Push Hill Climb** — `push --force` (Hill-Climb-Racing-style physics — hold W for gas, S to brake, manage fuel and stability over hilly terrain)
22. **Grand Rebase** — capstone level using `rebase` to replay a branch cleanly onto main

Each level has its own vibrant visual theme, and the world animates
throughout: your character glides tile-to-tile, crates slide with a puff of
dust, items float, gates pulse once unlocked, and the terminal gives a
tactile flash on every keystroke.

## Discoverability

Every branch-based level is fully self-teaching: `git branch` with no
arguments lists every path available from where you're standing, and
`git branch <name>` both opens that path *and* tells you exactly what it's
holding (item names, not just labels) — so cherry-pick targets and relic
names are never something you have to guess.

## When you finish (or time runs out)

- A summary screen shows your score and levels completed.
- **A plain-text file downloads automatically containing only the exact
  commands you typed — nothing else** — named after the identity you set in
  Level 1 (e.g. `jane_doe_42.txt`). This is the file to submit.
- A richer JSON record (for your instructor's own grading/audit trail) is
  also saved server-side into this folder's `/save` directory, if PHP is
  running — separate from the clean file you download.
- **Reloading mid-run resumes exactly where you left off** — level,
  inventory, commits, identity, and score are all restored, not just the
  timer.

Good luck, and remember: nothing happens in the world until you commit to it.
