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
Chrome prints into that temporary folder first. The script replaces `resume.pdf` only when Chrome wrote a PDF of exactly one page.
If Chrome fails, the script shows Chrome's messages. If the PDF has more than one page, the script says so. In both cases it exits with an error and leaves the old `resume.pdf` as it was.
To test with another Chrome program, set `RESUME_CHROME`: `RESUME_CHROME=/path/to/chrome bash resume-src/build.sh`.

Requirements:

- Google Chrome in `/Applications`.
- The Times New Roman fonts. macOS has them in `/System/Library/Fonts/Supplemental/`. Without them Chrome uses another serif font, and the page looks different and may not fit.

## Change a line

1. Open `resume.html` and edit the text. Each job is a `div class="entry"`; each bullet is an `li`.
2. Write `&amp;` for `&`.
3. Run `bash resume-src/build.sh`.
4. If the script says the PDF has more than one page, make the text shorter or the gaps smaller (see below).
5. Open `resume.pdf` and look at it.

## Fitting one page

The three numbers at the top of the style element control the fit:

- `--fs`: body text size. Now 10pt (the old page used 10.5pt). Do not go under 10pt.
- `--side`: side margins. Now 36pt (0.5 in). Do not go under 32.4pt (0.45 in).
- `--gap`: space between entries and before a section title. Now 4.75pt (the old page used one blank line, about 12pt). The space under the header is `--gap` plus 6pt.

If the text grows, make `--gap` smaller first, then `--side`. If you remove text, you can make `--gap` larger again.

The page's bottom margin (`@page`) is only 2pt. The text itself ends about 11.3pt above the paper edge (the old page: 11.6pt). The small margin leaves about 9pt of room before Chrome starts a second page.

## The old Google Doc

The earlier PDF was an export of a Google Doc (`cal-hargis-resume.docx`). That document is now out of date: it does not have the City of Orem job.
From now on, edit `resume.html` here, or update the Google Doc too if you want to keep using it.
