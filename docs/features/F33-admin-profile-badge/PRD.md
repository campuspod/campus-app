# F33 — Admin profile in the admin console and an "Admin" badge

## Owner request (2026-12-01)
- An admin's profile setup shouldn't look like a student's. There are no achievements, projects or certificates.
- Admins work on it in the admin panel, through a CMS-style page in the admin console.
- Posts and comments made by an admin show that the person is an admin.

## What changes
1. **`/admin/profile`** ("My profile" in the admin nav) holds a staff profile with these fields:
   - **Photo:** the same upload as members. It needs Cloudinary.
   - **Display name:** 2–60 characters.
   - **Designation:** for example "Co-founder", "Platform admin" or "Community team". 2–60 characters.
   - **Short bio:** optional, up to 400 characters.
   - **LinkedIn:** optional.

   Saving updates the name members see everywhere.
2. **Student profile setup is not for admins.** An admin who opens `/profile/setup` is sent to `/admin/profile`. In the account menu, "Edit profile" goes there too.
3. **An admin's public profile (`/profile/[id]`)** shows these, and none of the student sections (skills, projects, achievements, certificates):
   - the name
   - the photo
   - an **Admin** badge
   - the designation, the bio and the LinkedIn link
4. **Admin badge on posts and comments.** Next to the author's name, every post and comment by an admin shows a small **Admin** badge. The post meta line shows the designation, for example "Co-founder · 2h", instead of "… student".

## Rules
- Only admins can read or write their staff profile. It's checked on the server through `adminPost`, with the zod schema `staffProfileSchema`.
- The badge comes from the author's real role on the server and is never sent by the client. If admin is revoked, the badge disappears.
- Students' profiles and the student profile setup are unchanged.
