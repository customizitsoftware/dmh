# DMH – Discipleship and Mentorship Hub (portable web app)

React + Vite single-page app. The database, logins and security live in Supabase
(project "dmh-mentorship"), so this app can be hosted anywhere that serves static files.

## Deploy the ready-made build (easiest, no code tools needed)
Upload the folder/zip **dmh-site-dist** to any static host:
- Netlify: app.netlify.com/drop (drag the folder or zip in)
- Cloudflare Pages: Workers & Pages > Create > Pages > Upload assets
Page links like /login work because the build includes a redirect rule (_redirects).

## Deploy from source (Vercel, Netlify, Cloudflare Pages)
1. Put this folder in a GitHub repository.
2. Import the repository on your host.
3. Framework: Vite. Build command: `npm run build`. Output directory: `dist`.
(vercel.json already contains the rule that makes all page links work.)

## After it is live
In Supabase > Authentication > URL Configuration, set the **Site URL** to your new address
and add `https://YOUR-ADDRESS/**` to the redirect URLs.

## Local development
npm install
npm run dev
