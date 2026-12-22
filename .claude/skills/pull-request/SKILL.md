---
name: pull-request
description: How to write and open a pull request in this repository. Use whenever work is finished and ready for a pull request, or when creating or updating a pull request's description.
---

# Pull request

The reader is the project owner deciding whether to merge. They may read only the
description and not the code, so write in plain language and put what matters first.

Every pull request has the same five sections, in this order: Summary, Screenshots,
Risk, Security, Performance. The layout is in `.github/PULL_REQUEST_TEMPLATE.md`.
Never delete a section. If one doesn't apply, say so and give the reason in one sentence.

## Steps

1. Read the whole diff against the up-to-date base branch: `git fetch origin main`,
   then `git diff origin/main...HEAD`. Describe that diff, not your memory of the work.
2. Run the project's tests and checks, and note the results.
3. Capture the "before" evidence from the merge base (`git merge-base origin/main HEAD`)
   and the "after" evidence from your branch. A separate `git worktree` for the merge
   base lets you do both without disturbing your work.
4. Fill in the template, then open the pull request as a draft. Keep any attribution
   lines that your own instructions require.
5. Open the pull request page or read its body back. Check that the images load.
6. After pushing more commits, update every section that is no longer true. Measure
   again if the new commits could affect performance.

## Summary

- Start with one or two sentences: what is different now, and why.
- Then list the notable changes, grouped by what they do rather than file by file.
- Say how it was tested and what the result was, including anything that failed or
  wasn't tested.

## Screenshots

Required when a player or user could see the difference: graphics, menus, HUD, text,
animation, layout, colours.

- Show before and after side by side, with the same scene, camera, window size and
  settings, so the change is the only difference.
- For motion, use a short GIF or a link to a video.
- For something new, write "Did not exist" under Before.
- This repository is public. Check that no image shows keys, emails or personal data.

If you can't upload images to GitHub directly, host them from the branch:

1. Commit them under `pr-assets/` and note that commit's full SHA.
2. Delete `pr-assets/` in the next commit, so the images never land in `main`'s files.
3. Push both commits and embed each image by SHA:
   `https://raw.githubusercontent.com/<owner>/<repo>/<sha>/pr-assets/after.png`

If nothing visible changed, write "No visible change" and why.

## Risk

Answer this question: **what could go wrong if this is merged into `main` without
anyone reviewing it?** Give one level:

| Level | Use it when |
| --- | --- |
| Low | It can't break the running game: docs, comments, tests, or a small isolated change that tests cover. Reverting it undoes everything. |
| Medium | It changes game behaviour, shared code, dependencies or build settings. A mistake would be noticeable but limited, and a revert fixes it. |
| High | It touches the engine, core game loop, save data, networking, accounts, payments or deployment, or it is hard to undo. A mistake could stop the game, lose player data or expose something private. |

- When torn between two levels, choose the higher one.
- Poor test coverage or an important path you couldn't test raises the level.
- List the specific things that could go wrong and how someone would notice each one.
- Say what to check before merging, and how to undo the change. Name anything a revert
  would not undo, such as migrated save files.

## Security

Tell the reader what to look at, with file names and line numbers. Go through each item
below, and write up only those that the diff touches:

- **Secrets:** keys, tokens or passwords in code, config, logs or images.
- **Dependencies:** anything added or upgraded, where it comes from, and known advisories.
- **Untrusted input:** player names, chat, save files, mods, URLs or network messages
  that are parsed, displayed, or used in a path, query or command.
- **Trust in the client:** scores, currency or positions accepted without a server check.
- **Access and data:** sign-in, permissions, or personal data collected, stored or sent.
- **Build and automation:** workflows, install scripts, or what they are allowed to do.

If none apply, say "No security-relevant changes found" and name what you checked. Don't
claim that the change "is secure". If you find a live secret, stop: don't push it or
quote it. Tell the owner.

## Performance

Before and after numbers are required for any change that can affect the running game:
engine, rendering, physics, game logic, assets, loading, dependencies or build settings.
If unsure, measure.

| Metric | Worse when |
| --- | --- |
| Average FPS | lower |
| Frame time, median and 99th percentile (ms) | higher |
| Peak memory (MB) | higher |
| Load time to playable (s) | higher |
| Build or download size (MB) | higher |

Add metrics the change specifically affects, such as draw calls, physics step time or
network traffic. If a metric can't be measured, write "Not measured" and why.

How to measure:

- Use the same machine, build type (release if there is one), resolution, settings and
  scene for both sides. Warm up first, and close other heavy work.
- Do at least three runs of each side and report the median.
- Turn off vsync and frame caps, or FPS will hide the difference. If you can't, rely on
  frame time spent working.
- State the machine, scene, run length, number of runs, and both commit SHAs.
- A cloud machine usually has no GPU. Its frame rates are only good for comparing before
  with after, so say so and don't present them as what players will see.

Reading the result:

- Call out any metric that is more than 5% worse, and explain it. If the runs of one side
  vary by more than the difference, call it noise or measure longer.
- A frame has 16.7 ms at 60 FPS. Going past the target frame time raises Risk to at least
  Medium.
- **Never estimate or invent a number.** A missing number with a reason is acceptable.

If the change can't affect the running game, write "No runtime impact" and why. The table
can then be removed.

Run `npm run bench` on each side. It builds the game, walks a fixed route down the street
three times, and prints the median and range of every metric above. On a machine without
Google Chrome, set `CHROME_PATH` to a Chromium program file.
