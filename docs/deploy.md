# Deploy to Vercel

## One time: connect the project

1. Push the repository to GitHub.
2. In Vercel, select **Add New > Project** and import the repository.
3. Keep the detected settings: framework **Next.js**, build command `npm run build`, install command `npm install`.
4. Add the two environment variables from `.env.example` (Production and Preview). The steps to get their values are below.
5. Select **Deploy**.
6. In **Settings > Domains**, add `vortexsystem.org` and follow the DNS steps that Vercel shows.

`vercel.json` sets the region to Mumbai (`bom1`) and the cache rules. The site is static, so the pages come from the Vercel CDN.
Only `/api/leads` and `/api/ar/track` run as functions.

## Contact form: set up the Google Sheet

The form sends each request to a Google Apps Script web app. The script writes it to a Google Sheet.
Without the two variables, the form shows an error and asks the visitor to write to `info@vortexsystem.org`.

1. Open the Google Sheet **Vortex - Leads and AR**. It has the tabs **Sheet1** (the leads) and **Events** (AR events).
2. Open **Extensions > Apps Script**. Replace the code with `docs/google-apps-script/leads.gs`. Save.
3. Open **Project Settings > Script Properties > Add script property**.
   - Name: `WEBHOOK_SECRET`
   - Value: a long random string of 40 characters or more. Keep it.
4. Select **Deploy > New deployment > Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Authorise the script. Copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).
6. In Vercel, open **Settings > Environment Variables** and add:
   - `LEADS_WEBHOOK_URL` = the Web app URL
   - `LEADS_WEBHOOK_SECRET` = the same string as `WEBHOOK_SECRET`
7. Select **Redeploy** in Vercel. Variables apply only to new deployments.
8. Test: open `/partner`, send a request, and look for a new row in the **Sheet1** tab.

If **Sheet1** is empty, the script writes the header row. If **Sheet1** already has a header row, its columns must be in this order: Received, Name, Organisation, Email, Phone, Inquiry type, Interest, Message, NDA, Source, User agent, Referer.
The **Message** column starts with the request type: `[Demo]`, `[White paper]`, `[Briefing]` or `[Other]`.
After a change to the script, use **Deploy > Manage deployments > Edit > New version**, so that the URL does not change.

For a test on your own computer, put the two lines in `.env.local`. Without them, the form accepts the request in development but stores nothing.

## 3D files and pictures

The site needs no CAD folder at build time. The generated files are in git:

| Files | Content |
|---|---|
| `public/3d/*.pack` | The platforms and the valley. They show general detail only. |
| `src/stage/versions.js` | The version of each 3D file. The browser keeps a file until its version changes. |
| `public/media/site/*.webp` | The pictures for browsers without 3D. |
| `src/app/opengraph-image.jpg` | The share picture for links. |

The tools that make these files are in `media-src/site-3d`. This folder is not in git, because it uses the CAD exports. Its `README.md` gives the steps.
Commit the changed files after each build of the 3D files.

## Before the first public release

- Add a privacy page. The form collects names and email addresses. Your legal adviser must write the text.
- Check all specification values in `src/content/products.ts`.
- Send the white paper file. The "Request white paper" button only opens the form.
