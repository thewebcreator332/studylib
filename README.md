# StudyHub — Shared Online Study Library

A small, responsive web app for an invitation-only group. Signed-in members can upload, browse, search and download shared study materials. A member can delete only files they uploaded.

## What is included

- `index.html` — the website.
- `setup.sql` — database tables and Row Level Security (RLS) policies.
- `README.md` — setup and deployment guide.

## Important: this is a deployable starter, not a live hosted service yet

To make it work for you and your friend, you must create a Supabase project and deploy the website to a host. I cannot create accounts, accept terms, or deploy into your personal hosting accounts from this chat. No cloud project or user credentials are included.

## 1. Create the Supabase backend

1. Visit https://supabase.com/ and create an account/project.
2. Choose a project name such as `studyhub`. Save the database password securely.
3. In Project Settings → API, copy:
   - Project URL
   - Publishable key (older projects may show an `anon` public key)
   Never put a `service_role` or `sb_secret_...` key in this website.
4. In Storage, create a bucket named exactly `study-files`.
   - Set it to **Private**.
   - Set a maximum file size, e.g. 50 MB.
5. Open SQL Editor, paste all of `setup.sql`, and run it.
6. In Authentication settings:
   - Turn off public sign-ups / enable the setting that disallows new public users.
   - Configure your site URL and allowed redirect URLs after deployment.
   - For production email delivery, configure a trusted SMTP provider.

## 2. Connect the website

Open `index.html` in a text editor. At the bottom, find:

```js
const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_PUBLISHABLE_KEY";
```

Replace those placeholders with the Project URL and publishable key copied from Supabase. These are intended for browser use; never use a secret/service-role key here.

## 3. Invite your friend (private registration)

The admin sends invitations; visitors cannot create accounts themselves.

1. In Supabase Dashboard, open Authentication → Users.
2. Choose Add user → Send invitation.
3. Enter your friend's email and send the invitation.
4. Your friend opens the invitation email and follows the link.
5. After the site is deployed, set the Site URL and Redirect URLs in Supabase to your website's exact address. If the invite link redirects incorrectly, correct those settings and resend the invitation.
6. Your friend signs in with the invited email and password.

You can invite more members the same way. Do not share your Supabase secret key with anyone.

## 4. Publish the website

An easy option is Netlify:

1. Create an account at https://www.netlify.com/.
2. Create a new site by uploading the folder containing `index.html` (or connect a Git repository).
3. Netlify will give you a public website address.
4. Add that exact address to Supabase Authentication → URL Configuration as the Site URL and an allowed Redirect URL.
5. Open the website address, sign in with your invited account, and test upload/download from a second account.

You can also use Vercel or GitHub Pages for the static website.

## 5. Test the permissions

- Signed-out visitors should see only the sign-in screen.
- Only invited/created accounts should be able to sign in.
- Signed-in members can see, upload and download shared materials.
- A member can delete only their own uploaded file.
- Files remain in a private bucket; do not change it to Public.

## Notes / limitations of this starter

- The first version has subject and chapter text fields, search, recent files, upload date and uploader email.
- Admin invitations are sent from the Supabase dashboard, not from an in-app admin panel.
- The app limits uploads to 50 MB; adjust both the app check and Supabase bucket limit if needed.
- For larger files, consider resumable uploads.
- Anyone you invite can access the shared library. Invite only people you trust.
- Back up important study materials separately.
