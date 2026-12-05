# dai-suivi — instructions for Claude
- Reply to Mouad in Moroccan Darija (Arabic script). Platform UI text: Modern Standard Arabic.
- Be brief. Step-by-step. Don't recap work. Batch notes then "طبق" = apply all.
- Read README.md for architecture. Edit only the needed chunk in build/ (core.js, prog.js, extra.css...). Don't re-read whole files: grep for the function first.
- Deploy = commit + push to main. GitHub Actions builds (build/build.py + deploy/split.py) and deploys to Cloudflare Pages (dai-suivi). No browser needed.
- After push, check the run succeeded (Actions) and the change is live on https://dai-suivi.pages.dev.
- Never put ministry data in the repo. Never touch secrets. Keep role permissions (sec / mgr / ctrl) as described in README.
