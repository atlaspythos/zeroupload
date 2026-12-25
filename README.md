# ZeroUpload — Free Private PDF & Image Toolkit

A 100% client-side, zero-backend utility suite built to run at **$0/month forever** on static hosting.

## Included Tools & SEO Landing Pages
Every tool works locally in the browser with zero uploads, zero sign-ups, and zero watermarks:
1. **Home (`index.html`)** — All 4 tools in one fast interface.
2. **Merge PDF (`merge-pdf.html`)** — Combine multiple PDFs in custom order with dedicated SEO & FAQ schema.
3. **Split / Extract PDF (`split-pdf.html`)** — Extract specific pages or ranges (e.g., `1-3, 5, 8`).
4. **Images to PDF (`images-to-pdf.html`)** — Turn JPG, PNG, or WebP photos/scans into a single printable PDF (Fit, Letter, A4).
5. **Compress & Convert Images (`compress-image.html`)** — Batch compress and convert JPG, PNG, and WebP with live file-size savings.

## Monetization (Already Wired Up)
- **Ko-fi Tip Link:** Live at `https://ko-fi.com/cookie56744` across the header, sponsor/support banner, footer, and post-download toast. Edit [`config.js`](config.js) anytime to change it.
- **Sponsor / Ad Slot:** Once you get steady traffic, swap `adSlot` in [`config.js`](config.js) for a direct sponsor or affiliate offer, or replace `#sponsor-slot` in the HTML with a Google AdSense, Carbon Ads, or EthicalAds snippet.

## Deploy for $0 (Takes ~2 Minutes)
### Option A: Cloudflare Pages (Recommended — fast global CDN, unlimited bandwidth)
1. Create a free GitHub account and push this folder to a new repository.
2. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select your repo and leave Build Command blank (pure static HTML/CSS/JS).
4. Click **Deploy**. You get a free `*.pages.dev` HTTPS URL forever.

### Option B: GitHub Pages (Also $0)
1. Push this folder to a GitHub repository.
2. Go to **Settings → Pages → Source: Deploy from branch → `main` / `/ (root)`**.
3. Your site goes live at `https://YOUR_USERNAME.github.io/REPO_NAME/`.

## After Deploying: Free Traffic Checklist
1. Replace `YOUR-DOMAIN-HERE` in `robots.txt` and `sitemap.xml` with your live URL.
2. Submit your sitemap in **Google Search Console** (free) so all 5 pages get indexed.
3. Share honestly where people ask for free/private PDF or image tools (e.g., r/SideProject, r/InternetIsBeautiful, r/productivity, Hacker News Show HN, Pinterest).
