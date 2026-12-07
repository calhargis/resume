# resume-src

The source of `resume.pdf`. The PDF is printed from `resume.html` by headless Google Chrome.
This folder is not deployed: the `cp` line of `.github/workflows/pages.yml` publishes only `resume.pdf`.

## Build

Run this from the top of the repository:

```sh
bash resume-src/build.sh
```

It writes `resume.pdf` at the top of the repository. To write somewhere else, give a path: `bash resume-src/build.sh /tmp/test.pdf`.
It uses a new, empty Chrome profile in a temporary folder and removes it after the print. Your own Chrome profile is not used.

Requirements:

- Google Chrome in `/Applications`.
- The Times New Roman fonts. macOS has them in `/System/Library/Fonts/Supplemental/`. Without them Chrome uses another serif font, and the page looks different and may not fit.

## Change a line

1. Open `resume.html` and edit the text. Each job is a `div class="entry"`; each bullet is an `li`.
2. Write `&amp;` for `&`.
3. Run `bash resume-src/build.sh`.
4. Open `resume.pdf` and check that it is still one page.

## Fitting one page

The three numbers at the top of the style element control the fit:

- `--fs`: body text size. Now 10pt (the old page used 10.5pt). Do not go under 10pt.
- `--side`: side margins. Now 36pt (0.5 in). Do not go under 32.4pt (0.45 in).
- `--gap`: space between entries and before a section title. Now 4.5pt (the old page used one blank line, about 12pt).

If the text grows, make `--gap` smaller first, then `--side`. If you remove text, you can make `--gap` larger again.

## The old Google Doc

The earlier PDF was an export of a Google Doc (`cal-hargis-resume.docx`). That document is now out of date: it does not have the City of Orem job.
From now on, edit `resume.html` here, or update the Google Doc too if you want to keep using it.
