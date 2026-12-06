# Maintainer guide

Full setup, editing and deployment notes for this portfolio. (The public overview is in the main README.)

A personal portfolio with a separate editor app.

- **Web version**: the public, read-only site. A static build that GitHub Actions deploys to GitHub Pages. It has **no editor page at any address**.
- **Editor**: a separate app that runs only on your computer (`npm run editor`). It shows the same page with every section editable. **Save** writes into this folder; **Publish** saves, commits and pushes with your own git login (no token needed).

Everything lives in **one file: `content/portfolio.json`**. Both versions read it, so they can't drift apart. The build checks it against a schema (`src/schema/portfolio.ts`) and refuses to deploy broken content.

Built with Vite, React, TypeScript, Tailwind CSS, Framer Motion, Zod and dnd-kit. There's no server and no database; GitHub is the backend.

---

## 1. Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev
```

That's the public site: <http://localhost:5173/>.

To edit, start the editor app (in its own terminal if the site is also running):

```bash
npm run editor
```

It opens <http://localhost:5174/> in your browser. Edit anything, then press **Save** to write the changes into `content/portfolio.json` and uploads into `public/media/`. To update the live site, press **Publish**: it saves, commits and pushes for you with your normal git login.

Other commands:

| Command | What it does |
|---|---|
| `npm run editor` | Opens the editor app (local only, never deployed) |
| `npm run build` | Validates content, type-checks, and builds to `dist/` |
| `npm run preview` | Serves the built `dist/` folder locally |
| `npm run typecheck` | Type-checks only |

---

## 2. Put it on GitHub (first time only)

Your git name and email are already set.

**One-time step:** the deploy workflow was delivered in `setup/` and has to live in `.github/workflows/`. From this folder, in Command Prompt or PowerShell:

```bash
mkdir .github\workflows
move setup\deploy.yml .github\workflows\deploy.yml
rmdir setup
```

Then:

```bash
git init -b main
git add .
git commit -m "Initial portfolio"
```

Then create an **empty public repository** on GitHub: <https://github.com/new>. Don't add a README, .gitignore or license.

**Repository name tip:** name it `YOUR_USERNAME.github.io` and your site lives at `https://YOUR_USERNAME.github.io/`. Any other name, like `portfolio`, also works and lives at `https://YOUR_USERNAME.github.io/portfolio/`. The build detects which one you picked.

Connect and push (replace the placeholders):

```bash
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

Alternatively, with the GitHub CLI: `gh repo create YOUR_REPO --public --source . --push`.

### Turn on GitHub Pages

1. On GitHub, open your repo → **Settings** → **Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Go to the **Actions** tab. If the first "Deploy to GitHub Pages" run failed because Pages wasn't on yet, open it and click **Re-run all jobs**.

After about a minute your site is live. The URL appears on the Pages settings screen and in the Actions run.

> Free GitHub accounts can only use Pages with **public** repositories.

---

## 3. (Optional) Create a token for Version history

Publishing doesn't need a token: the editor uses git with your normal GitHub login. A token is only needed for **History** (browsing and restoring older versions). If you want that, create a **fine-grained personal access token** that can touch only this one repo.

1. Open <https://github.com/settings/personal-access-tokens/new>. (That's GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.)
2. **Token name:** e.g. `portfolio editor`. **Expiration:** your choice (90 days is a good balance).
3. **Repository access:** choose **Only select repositories** and pick your portfolio repo.
4. **Permissions → Repository permissions → Contents:** set to **Read and write**. (GitHub adds "Metadata: Read-only" automatically. Leave everything else off.)
5. Click **Generate token** and copy it. GitHub only shows it once.

How the token is handled:

- You paste it into the editor once per browser tab.
- It's kept in **sessionStorage only**, so it disappears when you close the tab.
- It's never written to the repo, never put in a URL, and never logged.
- Without a token the editor works fully (Save and Publish); the token only unlocks **History**.
- If you lose it or it expires, revoke it on GitHub and create a new one.

---

## 4. Use the editor

Run `npm run editor` (it opens <http://localhost:5174/>). Edit, then **Save** (writes to this folder) or **Publish** (saves, commits and pushes).

| You want to… | Do this |
|---|---|
| Edit your name, headline, photo, about text, résumé | **Edit profile** (top of the page) or **Profile** in the editor bar |
| Edit email, phone, social links | **Edit contact & socials** in the Contact section |
| Edit SEO title, description, link-preview image | **SEO & link preview** (top of the page) |
| Add an item (project, skill, seminar…) | **Add …** button under the section title |
| Edit an item | Pencil button on the item. Changes show live behind the panel. |
| Reorder items | Drag the ⋮⋮ handle (or focus it, press Space, use the arrow keys, press Space) |
| Hide or show an item | Eye button, or the "Show on the public site" switch |
| Delete an item | Trash button (asks first) |
| Reorder, rename or hide whole sections | **Sections** in the editor bar |
| Add a new kind of section (Awards, Hackathons…) | **Sections → Add custom section**, then pick a layout: cards, timeline, list or gallery |

**Drafts save automatically** in your browser, so a refresh or closed tab doesn't lose your edits. **Discard draft** throws them away and goes back to the live version.

### Projects and videos

Every project has a title, description, role, tech stack tags, video preview, poster image, GitHub link, optional live demo link, date and a "featured" switch. On the site, the video plays muted when you hover over it (or when it scrolls into view on phones). Clicking opens the full player with sound. The **View on GitHub** button sits directly below the video.

For the video you can either:

- **Paste a link** to YouTube, Vimeo or Google Drive. This is recommended because it keeps the repo small. For Drive, set sharing to "Anyone with the link". Drive videos don't preview on hover (Drive doesn't allow muted autoplay); they play when clicked.
- **Upload a file** (MP4 or WebM). It goes to `public/media/` when you publish. Over **25 MB** the editor warns you and recommends a link. Over **100 MB** it refuses, because GitHub rejects files that large.

The 5 seeded projects start **hidden** (placeholder text only). Fill them in, then switch on "Show on the public site".

---

## 5. How publishing works

1. Click **Publish** in the editor bar.
2. A confirmation lists **every change since the last publish** in plain words. For example:
   - `Added project: PhishGuard`
   - `Edited Skills → Python: Proficiency Intermediate → Advanced`
   - `Removed seminar: Cloud Basics`
   - `Reordered Projects`

   Review them, then **Back to editing** or **Confirm & publish**.
3. The editor first checks that GitHub has nothing newer than your laptop. Then it saves the files into this folder and makes **one git commit** with only `content/portfolio.json` and `public/media/` (your other uncommitted work is left alone), and pushes it with your git login. The commit message summarizes the changes.
4. That push starts the **GitHub Actions** workflow (`.github/workflows/deploy.yml`), which validates, builds and redeploys the site.
5. The editor shows **Publishing… → Deploying… → Live ✓** with a link to the site. It knows the deploy finished because each build writes the commit id to `/version.json`.

If GitHub has commits your laptop doesn't (for example from another computer), publishing stops before changing anything and asks you to run `git pull` first, so nothing gets overwritten.

### Version history

**History** lists every commit that changed `content/portfolio.json`. **Restore** loads an old version into your draft. Nothing changes on the live site until you review and publish it.

### Keep your computer in sync

Publishing commits **on this computer** and pushes it, so your laptop and GitHub always match. You only need `git pull` if you changed the repo somewhere else (another computer, or GitHub's website).

---

## 6. Add a custom domain later

1. Buy a domain from any registrar.
2. In the repo, go to **Settings → Pages → Custom domain**, enter it (e.g. `yourname.dev` or `www.yourname.dev`) and save.
3. At your registrar, add DNS records:
   - **Apex domain** (`yourname.dev`): four `A` records pointing to `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`.
   - **Subdomain** (`www.yourname.dev`): one `CNAME` record pointing to `YOUR_USERNAME.github.io`.
4. Wait for DNS (minutes to a few hours), then tick **Enforce HTTPS** in Settings → Pages.
5. Re-run the deploy (**Actions → Deploy to GitHub Pages → Run workflow**) so the sitemap and link previews use the new domain.

You don't need to change any code. The workflow reads the domain from your Pages settings.

---

## Project structure

```
content/portfolio.json          ← all your content (the single source of truth)
design-system/MASTER.md         ← colors, fonts, spacing, motion rules
index.html                      ← public site entry
editor/index.html               ← editor app entry (local only, never built or deployed)
public/                         ← favicon, og.png (link preview), media/ (uploads)
src/
  schema/                       ← Zod schema + shared constants
  components/                   ← Navbar, Hero, cards, video preview/player, modal…
  sections/                     ← one component per section type (shared by both versions)
  web/main.tsx                  ← public site
  admin/                        ← editor app code: drawers, forms, drag-and-drop, save, publish, history
  lib/                          ← GitHub API, change list (diff), drafts, video links, theme
.github/workflows/deploy.yml    ← build + deploy to GitHub Pages
vite.config.ts                  ← validates content, injects SEO tags, writes robots.txt/sitemap/version.json
```

SEO: the build adds the page title, description, Open Graph and Twitter tags, JSON-LD (`Person`), `sitemap.xml`, and `robots.txt`. The editor isn't part of the built site at all, so there is nothing to hide from search engines.

Accessibility and motion: dark mode by default with a light toggle, text contrast ≥ 4.5:1 on glass, keyboard support everywhere (including drag-and-drop), and `prefers-reduced-motion` turns off autoplay, scroll effects and background motion.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Actions build fails with "portfolio.json doesn't match the schema" | The error lists the exact field. Fix it in `content/portfolio.json` (or restore an older version from History). |
| Site shows 404 | Settings → Pages → Source must be **GitHub Actions**, and the latest Actions run must be green. |
| Editor says the token was rejected | It may be expired or limited to a different repo. Create a new token (step 3). |
| "Token doesn't have permission" | The token needs **Contents: Read and write** on this repo. |
| Google Drive video won't play | Set the file's sharing to "Anyone with the link". |
| Status stays on "Deploying…" | Open the Actions tab and check the latest run. |
| Local site doesn't show something you published | Run `git pull`. |
