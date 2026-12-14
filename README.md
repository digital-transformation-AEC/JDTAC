# Journal of Digital Transformations in Architecture and Construction (JDTAC)

Static website for the academic journal **Journal of Digital Transformations in Architecture and Construction**.

## Pages
- `index.html` — Home / latest articles
- `about.html` — Aims, scope, open access policy
- `current-issue.html` — Current issue article listing
- `article.html` — Article detail template
- `for-authors.html` — Submission guidelines and ethics
- `editorial-board.html` — Editorial board
- `contact.html` — Contact information

## Local preview
```bash
python3 -m http.server 8899 --directory .
```
Then open http://127.0.0.1:8899/

## Publishing (GitHub Pages)
1. Push this repository to GitHub.
2. In repository settings, enable **Pages** from the default branch (`main`) and root (`/`).
3. Replace placeholders: ISSN, editorial board members, contact emails, article DOIs, and PDF links.
