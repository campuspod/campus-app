# F18 Image uploads (Cloudinary): PRD

Members can add a profile photo and share photo posts in the feed. This turns on the two upload controls that have been disabled since F04 and F08. Nothing else changes.

## In scope
1. **Profile photo** (`/profile/setup`, S04 "Upload photo")
   - Pick a JPEG, PNG or WebP image (up to 5 MB). It uploads at once and the avatar preview updates.
   - The photo shows everywhere the member's avatar appears: shell, feed, profile, teams, messages, rankings.
   - **Remove photo** goes back to initials.
   - Uploading a new photo replaces the old one; each member has only one stored photo.
2. **Photo posts** (`/home` composer, S02 "Photo")
   - Pick one image (JPEG, PNG or WebP, up to 5 MB). You see a local preview, then post it with an optional caption (1,000 characters) and an optional "Describe the photo" text for screen readers (200 characters).
   - The post shows the photo inside the card, with its real aspect ratio.
   - Without a description, the alt text is "Photo shared by {name}".
   - Photo posts follow the same visibility, like, comment, report, delete and moderation rules as other posts.

## Out of scope (stay disabled, unchanged)
These controls still use the `uploads` readiness, which isn't configured:
- résumé file on the profile
- project and certificate files
- hackathon deck files (links still work)
- event banners
- student ID-card verification (F19)

## States
- **Unavailable**: `CLOUDINARY_URL` isn't set or is invalid. The controls stay disabled with the existing "aren't available yet" copy, and the APIs answer 503 `service_unavailable` (`images`).
- **Uploading**: the button shows "Uploading…" and is disabled.
- **Errors**, each in a visible alert next to the control (input is kept):
  - wrong type: "Use a JPEG, PNG or WebP image."
  - too large: "Images must be under 5 MB."
  - rate limited
  - provider failure: "The photo couldn't be uploaded. Please try again."

## Rules
- Signed-in members only.
- A member can only change their own photo. A photo post is always authored by the uploader.
- The file type is checked from the file's bytes, not its name. SVG and GIF are refused.
- Location and camera metadata never reach other members: every delivered image is a re-encoded Cloudinary derivative.
- Nothing is faked: no placeholder photos and no stored fallbacks.
