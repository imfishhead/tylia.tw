# lia's brain

A tiny Jekyll blog for GitHub Pages.

## Local setup

```bash
bundle install
bundle exec jekyll serve
```

Then open:

`http://localhost:4000`

## Add a post

Create a Markdown file in `_posts`:

`YYYY-MM-DD-title.md`

Example:

```md
---
layout: post
title: "文章標題"
date: 2026-08-17
description: "一句簡短描述"
---

正文。
```

## Deploy with GitHub Pages

1. Create a GitHub repository.
2. Push all files in this folder.
3. In GitHub → Settings → Pages.
4. Select **GitHub Actions** or deploy from the branch, depending on your Pages setup.
5. Add a custom domain later if you want.

## Before publishing

The newsletter is not configured yet. Update `subscribe.md` when a subscription
service is ready; the page currently links to Notes and email.

## Project thumbnails

Home pagination uses `_plugins/pagination.rb` and `posts_per_page` in `_config.yml`.
Restart Jekyll after changing plugin code or configuration. For GitHub Pages,
use an Actions build: its built-in safe-mode build does not load custom plugins.

Edit `_data/projects.yml` to update project titles, links, and thumbnails.
Put images in `assets/images/projects/` and set `thumbnail: /assets/images/projects/your-cover.jpg` and `thumbnail_alt`. Leave `thumbnail` empty for the default cover. Images use an 8:5 frame with `object-fit: contain` to keep the full image visible.

## Responsive layout

The base styles target phones. Projects use a single column, two columns from
40em, and an auto-fitting grid on large screens. The original project images
stay fully visible in their covers. Navigation switches from an expandable
menu to inline links at 48em; the header remains fixed.

Pages scroll as normal documents. Each main page heading pairs its title with
the complete approved transparent amusement-park composition; scenes occupy the heading grid and never
reserve a fixed side rail or bottom dock. Article dates sit above titles in
Notes. Long article and About text use a narrower reading width.

`assets/js/site.js` handles navigation, header height, and scrollable article
tables independently of GSAP. `assets/js/park.js` adds keyboard-accessible scene
interactions and honors reduced-motion preferences.

## AI Playground

`/playground/`（AI 遊樂區）收錄網友分享的 prompt 與小遊戲。在 `_data/playground.yml`
新增一筆即可：`kind` 填 `prompt` 或 `game`，頁面會自動分到「Prompt 收藏」或「小遊戲」區，
沒有項目的分區不會顯示。`creator`、`creator_url` 用來標註原作者，`url` 指向原始貼文或遊戲；
想用截圖當封面就加 `thumbnail` 與 `thumbnail_alt`，不加則顯示預設的 PROMPT／GAME 文字封面。

## Interactive decks

Self-contained HTML pieces (interactive slides, live schedules, small tools) live in
`decks/<slug>/index.html` and are served at `/decks/<slug>/`. Copy the built file
(for example a project's `dist/index.html`) into its own folder and keep any images
or scripts it needs next to it. Do not add front matter: without it Jekyll copies the
file untouched, so the deck keeps its own styles and `{{ }}` in its code is safe.
To list a deck on the site, add an entry to `_data/projects.yml` with
`url: /decks/<slug>/`.

## Cloudflare 部署

網站和工作坊同步伺服器放在同一個 Cloudflare Workers 專案（`wrangler.jsonc`）。
Jekyll 先把網站建到 `_site/`，Cloudflare 再把 `_site/` 當成靜態檔案上傳，
`worker/index.js` 只處理工作坊的 `/ws` 同步連線。

第一次部署：

```bash
npx wrangler login
bundle exec jekyll build && npx wrangler deploy
npx wrangler secret put HOST_KEY   # 輸入工作坊的講師金鑰
```

之後每次更新：

```bash
bundle exec jekyll build && npx wrangler deploy
```

DNS 搬到 Cloudflare 之後，打開 `wrangler.jsonc` 最後的 `routes` 那一段，tylia.tw 就會指向這個專案。

## Workshops

工作坊放在 `workshop/<日期>/index.html`，網址是 `/workshop/<日期>/`。和 decks 一樣不加 front matter。
現場用的短網址寫在 `_redirects`，例如 `/ai /workshop/20261203/ 302`，下一場改這一行就好。
`_headers` 讓 `/workshop/` 底下的頁面不被搜尋引擎收錄。
