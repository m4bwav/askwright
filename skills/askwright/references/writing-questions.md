# Writing questions people can answer in a minute

The person reads one screen, often hours after you wrote it, sometimes on a break. Everything they need to decide
must be on that screen: what is being decided, why it matters, what to look at, and what each option does.

## The 11-point check (run it on the whole set before `ask.py lint`)

Answer each point yes or no for every question; a yes needs a fix and a reason. This is the clarity rubric from
the question-evaluation research (QAS-99 adapted, R-T11); models under-flag point 3, so check it twice.

1. **Two decisions in one.** "Should we cut the intro and change the music?" is two questions. Split it.
2. **Vague term.** Take ids nobody remembers, jargon, or "better" without "better at what". Say what differs.
3. **Missing context.** Could someone answer from this screen alone? If they need a clip, an earlier answer, or
   what an option costs, put it on the screen (media, `why`, `consequence`, a `one_pager`).
4. **Wrong assumption.** The question takes for granted something not yet decided ("Which colour for the new
   logo?" before anyone agreed to a new logo). Ask the earlier question, or use `show_if`. The same goes for an
   option whose promise nobody checked: for anything hard to undo, read at the source what it really achieves and
   say in `consequence` what it does not (L-033).
5. **Leading.** "Obviously", "don't you think", or a guess written as the default. State options neutrally;
   your view goes in `guess`.
6. **Bad options.** Options overlap, the order is odd, a real outcome is missing (tie, neither, redo), or a
   label is vague. Each option is something you would actually do. Each label names what happens if it is
   picked; readers take the first plausible one, so it must not be a trap (Krug, ch. 2, 4).
7. **Wrong answer type.** Free text where a choice belongs (the person has to invent the options), or a choice
   where the real answer is a sentence.
8. **Recall burden.** The person must remember an earlier clip or answer. Show both takes side by side; quote
   the earlier answer in `why`.
9. **Tangled wording.** Long sentences, double negatives, instructions inside the question. One plain question
   (lint `long-question` past 40 words). No welcome paragraph or instructions block before the first question
   (one sentence at most); fix confusion by cutting words, not adding them (Krug, ch. 5).
10. **Trivial, or an errand.** You could have decided this and flagged it in one line, or done it or looked it up
   yourself ("Have you saved the first page?", "Is he on the answer key?"). Do it and remove it from the set.
11. **No guess.** Every question carries your labelled guess with a reason and an honest confidence.

## Questions

- Start with the decision, not the background: "Which take of the arrow shot goes in the cut?"
- Put the short label in `title` ("The arrow"), never in `question`.
- `why` answers "what changes if I pick differently?": a render, a cost, an hour of work, what ships.
- `background` (required) answers "what is this and how did we get here?" for a reader who has forgotten the
  project: what the item is (a card's rules text, a scene's beat), where it shows up, earlier answers and the
  prompt or source the candidates came from. It sits in a collapsed section, so write it for the reader who opens it.
  `ask.py picks build` takes it per item from `--background FILE` (JSON `{item: text}`) or `--background-all`.
- "May I ...?" and "Should I install X and test it?" ask leave for your own plan. On one machine 39 of 42 such
  questions got a go, 23 of 23 for an install or download, and 6 of the 7 where the agent had guessed "wait". A
  confirmation that always gets a yes is not read any more when one matters (Cooper, *About Face 3*, ch. 25).
  - Ask once for the whole kind: an option "Yes, and from now on without asking" (then write the rule where they
    keep such rules), and one `multi` list for several of them, not a page each. Wait for the answer all the same.
  - A rule of theirs already allows it: no question; do it, then say what you did and how to undo it.
  - Taste stays a question: two of the three that got no go were about how a song should sound.
  - Money, publishing, other people's things, deleting: ask each time, with `"reversible": false` and without such an option.
    The lint `asks-leave` names the questions that lack one, and keeps quiet about these.
- Group nothing: one decision per screen. A decision with sub-parts becomes a `show_if` chain: a short first
  choice, then follow-ups for the chosen branch only (ch. 4).

## Options

- Name the action or the thing: "Re-render tonight (10 to 12 h)", "Keep the drums", "Take 5".
- Never "Left", "Right", "A", "Option 2", "Yes" or "No". For blind takes, use `compare` with `sides`; the page
  shows the side until the pick and reveals the take after it.
- Put cost or effect in `consequence` ("Adds about an hour of renders").
- Order options in a natural order (time, size, the order in the clip), not with your pick first. The lint warns
  when your guess is always the first option.
- Do not add "Not sure", "Other", "Irrelevant" or "Won't answer"; the page adds all four to every question.

Several can be true? Use `multi` and list each thing once, so the person checks what they want. Never make
combinations into one-pick options ("A and B", "those two plus C and D"); lint warns as `bundled-options`.
End a `multi` list with an option for none of them that says what happens then ("None: keep all four"). Nothing
checked is not an answer on the page, so the person has to write "none" under "Something else" (lint `no-none`).

## Guesses

- Every question gets one, with the reason in a sentence.
- `high` only when you would act on it without asking: it shows under the options. Otherwise `low`: it waits
  behind "Show my guess", so the person forms a view first (default and anchoring effects, R-F11, R-F12).
- A guess is never pre-selected, and the read-back tells you when the pick matched it or followed a reveal.

## Media and review questions

- Choose the unit of judgment first. A batch evaluation normally needs one question per frame, take or edit,
  followed by an agent-written synthesis. Do not ask the person to select a model or default before collecting
  their judgments on the examples.
- For each case, explain the requested change and write Good / Keep / Reject checks. Name the thing and region:
  "Good: both arms hang beside the torso. Keep: the other actor's dagger grip. Reject: a hand still touches the
  head, or a new arm appears." "Check identity and quality" is too vague. Show source references when available.
- Include both-usable and neither-usable outcomes. A relative winner may still fail the brief; "not sure" means
  the reader cannot judge, not that the two versions work equally well.
- Use galleries for supporting views of one judgment, or an explicitly requested aggregate judgment. A
  slideshow does not replace collecting separate case-level picks. Keep each round short and synthesize the
  answers before asking for any overall policy change.
- Keep both sides of a comparison in the same case. Caption the difference, use `media_layout: "grid"` to show every image side by side (each one pickable, as `picks build` does), or `media_layout: "gallery"` for
  two tall images (three or more image-only items use a gallery automatically), and leave shared background
  in the collapsed one-pager. A short table can replace repeated detail. Avoid forcing a slideshow where the
  reader needs several images visible together; `media_layout: "stack"` is available.
- Preview real media at desktop and phone widths. Cases should fit the viewing area, with a full-size link for
  details; the reader should not scroll past a wall of images to answer.
- When the choice is how something will look in use (an icon, a marker, a HUD element, a sprite), show each
  option at the size it has there, on what it sits on: a crop of the real screen or a mock-up at the real
  resolution, kept narrow enough that the page does not shrink it. An enlarged copy may sit beside it, never in
  its place: otherwise the person judges the enlargement, not the thing they will see (R-20261208-1).
- Use H.264/AAC `.mp4` side-by-side pairs for takes; put the takes on random sides and record them in `sides`.
- `look_for` names the moment and the test: "The arrow from 6.0 s: does it stay in his neck when he falls?".
  Each time becomes a jump button; `[` and `]` step through them.
- Cue the clip with `start` when the decision is in the middle.
- A `.vtt` file beside the video becomes captions.
- Tell the person they can type a note while the clip plays: the clip pauses and the note can be tied to that
  time; they can paste or drop a screenshot into the note.

## Parked checks

Sessions that render media (ComfyUI images and video, film takes, music, voices, meshes) often end with "open for
the person: listen to the lip sync", "check the take", "pick between seeds". Do not leave that as prose in a
handoff or a chat reply: the person has to find the files, guess what to look for and has nowhere to answer.

- Build the set before the session ends: one question per check, the clip or image as media, `look_for` with the
  moment and the test ("from 1.0 s: do the lips close on 'b' and 'p'?"), and the source or reference beside it.
- The clips play on the question's own screen. A link to a wiki, gallery or release page that has players is a
  source, not a player: render the clips again or copy them beside the set, list them in `media`, and keep the link
  in `refs`. Lint refuses a listen question with nothing to play (`no-player`).
- A listen check gets the audio in a video (a still frame or the take itself) so the page plays it; for sync
  checks keep picture and sound together and offer a 0.5x clip when the line is fast.
- Give the options real outcomes ("In sync, keep the tier", "Lags, tune the offset", "Off, drop the route").
- Put the set folder in the handoff's open-for-the-person line, and read `answers.json` at the start of the next
  session before redoing or trusting the work.
- Several small parked checks from one session go in one set, not one set each.

## Voice comparisons

- Put every candidate voice of one line in one question's `media`, audio only: the page shows a listen bench (one
  row per clip, one clip at a time, an A/B switch that keeps the position). Use the same line, the same length
  and the same loudness for every clip, or the louder one wins.
- Give each clip `text` (the line spoken) and a `label` that names the voice; for a blind pick use `kind: "compare"`
  with `sides` and `option` on each clip, and labels stay "Left"/"Right" until the pick.
- `look_for` names what to listen for, with times: "The pause after 'dawn' at 2.0 s: natural or clipped?".
- Several lines read by one voice per option: put each option's sample in its `media`; it plays from a button.

## Pointing at pixels

- Use `kind: "pixels"` when the answer is a place on an image, not a choice: "snow missing here", "remove this
  outline", "the seam is at these pixels". Words like "the left edge of the roof" cost a round trip; marks do not.
- One image per question (a contact sheet is fine: name each sprite with `regions` so the answer comes back per
  sprite in its own coordinates). Name each brush by the fix it asks for ("Snow should be here", "No snow here").
- For an overlay (snow, a decal) give `layers` and brushes with `effect` `reveal` and `fill`: the person sees the
  fixed result as they paint, not a tint.
- No guess is needed. Read with `ask.py read --json` for every pixel, or `ask.py pixels SET QID --out DIR` for one
  mask PNG per brush, and apply them to the masks yourself.

## Editing pixels

- Use `kind: "paint"` when the person should fix the picture themselves rather than describe or mark the fix:
  "make the white ring transparent", "touch up the grass". They get a pencil, an eraser to transparent, an
  eyedropper (or Alt+click), fill and replace-a-colour-everywhere with a tolerance, colour with opacity, undo and
  redo, zoom and hold to compare, then press Save edited image.
- One image per question, no options and no guess. `ask.py read` gives the saved PNG's path as `edited`: copy it
  over the asset (after any checks the project needs) instead of redoing the edit.

## Refs and tabs

If answering means testing, playing or reading something, say where: `refs` with the folder to open, the important
source files with lines, and the repository, pull request or release links. "Have you played the build?" with no
folder or link fails check 3. When background is long or has many images, split it into named `tabs`.

## One-pagers (major decisions only)

Use one when the choice costs real time or money or is hard to undo. Keep it to what decides the choice:
- a two-line summary (`text`),
- the numbers (`facts`),
- an `options_compared` table: for each option, what is for it, what is against it, and what happens next,
- one image or chart when it shows the difference faster than words.

## Rounds

Before you ask about a new version, work through the last note:
- Split it into points: what to change, and what they praised. A repair leaves the praised part alone.
- A note names where it hurts, not where it comes from. Before you repair a point, look whether one version has the
  fault or all of them.
  - One only: chance. Take another version; leave the prompt and the source alone.
  - All, or it came back after a repair: something you put in holds it. Look at the words of the prompt or the settings
    (also a "no ...": what is named gets made), the source picture or sample, your own earlier repair. Change that and
    make the version again. Do not paint over it, and never repair a returning point the same way twice.
- A fix they name is an order: do it as said. When the source is somewhere else, do that too and say so.
- Say per point in the new question what you changed and how you checked it. "Your three notes are fixed", judged from a
  few still frames, missed a pause that was still there.

In one film scene with eleven rounds, 6 of 17 points came back. Most stopped when the source was found: the prompt itself
had asked for the lamp that two repairs had painted over.

Close what you acted on (`ask.py close`). A rerolled shot is a new question that `supersedes` the old one; never
leave the old one open beside it. Raise `rev` when you edit an open question, so an earlier answer reads as
stale.
