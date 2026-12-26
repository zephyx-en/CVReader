# CVReader

A small, private reader for books you already have. Import a text file, read it in your browser, and have it
read aloud, with your own voice for the words you've recorded.

"CV" stands for Custom Voice. CVReader is part of the Digital-Focus Suite by Doufus Studios.

## Features

- Import your own `.txt`, `.md` and `.bk` books
- A library shelf and a page-by-page reader
- Read aloud with your browser's built-in speech
- Record syllables and words; matching words play in your recording during read-aloud
- Color themes, including your own from a JSON file or an image (under 2 MB)
- Text size, line spacing and serif or sans serif reading fonts
- No account and no subscription

## Run it

CVReader is plain HTML, CSS and JavaScript, so there is nothing to build.

```sh
git clone https://github.com/zephyx-en/CVReader.git
cd CVReader/45ayjrqd4
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Use a local server like this rather than double-clicking the files, so that
recording and the source download work.

## Custom themes

```json
{ "name": "Sepia", "background": "#f4ecd8", "text": "#342b1c", "surface": "#fff8e8", "accent": "#8c6239" }
```

## Privacy

Your books, settings and recordings stay in your browser's storage on your device. CVReader does not upload them.
The microphone is used only if you choose to record. Clearing your browser's site data deletes your library and
recordings, so keep your original files.

## License

GNU General Public License v3.0. See [LICENSE](LICENSE).
