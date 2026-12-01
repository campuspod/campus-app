# F18 Image uploads (Cloudinary): TRD

## Configuration
- `CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>`, server-only, in `.env.local`.
- `readiness.images` is true only when the URL parses into a key, a secret and a cloud name. It's independent of `uploads` (`STORAGE_*`), which stays the gate for the file uploads that aren't built yet.
- **CSP**: `img-src` adds `https://res.cloudinary.com/<cloud_name>/`, scoped to our cloud only. `next.config.mjs` reads the cloud name at **build** time, so it must be set when you build.
- Nothing is logged except an error name or an HTTP status. The secret is never logged, and never sent to the browser.

## Server modules
- `src/lib/server/cloudinary.js`
  - `cloudinaryConfig()` parses the URL.
  - `signParams(params, secret)` builds the Cloudinary signature: params sorted by key, joined as `k=v&…`, then SHA-1 of that string plus the secret.
  - `uploadImage(bytes, {publicId, overwrite})` makes a signed `POST https://api.cloudinary.com/v1_1/<cloud>/image/upload`, with a 20 s timeout and incoming transformation `c_limit,h_1600,w_1600`.
  - `destroyImage(publicId)` calls the signed `destroy` endpoint.
  - `deliveryUrl(asset, transform)` builds the URLs we use.
- `src/lib/server/images.js`
  - `sniffImage(bytes)` checks magic bytes: JPEG `FF D8 FF`, PNG `89 50 4E 47 0D 0A 1A 0A`, WebP `RIFF????WEBP`.
  - `IMAGE_MAX_BYTES` is 5 MB.
  - `readImageUpload(request)` handles the multipart `file` field, plus the declared-length and real-size checks. It throws `ImageError(status, code, message)`.

## Storage
- **Avatars**: public ID `campuspod/avatars/<userId>`, uploaded with `overwrite=true, invalidate=true`. Each member has one asset, and the version in the URL busts caches.
  - `user.image` (the Better Auth field) is set to `…/image/upload/c_fill,g_face,w_320,h_320,f_auto,q_auto/v<version>/<publicId>`. Every avatar reader already uses `user.image`, so nothing else changes.
  - Remove: `$unset image`, then a best-effort `destroy`.
- **Post photos**: public ID `campuspod/posts/<userId>/<random 16 hex>`. The post document gets `photo: {cloud, publicId, version, width, height, alt}`.
  - The view model returns `photo: {src (w_1200), width, height, alt}`.
  - Soft-deleted and removed posts keep their asset, because moderation may need it. Asset cleanup is a later item.
- No raw original URL is ever stored or served. Delivered derivatives (`f_auto,q_auto`) drop EXIF/GPS metadata.

## API
| Route | Body | Checks | Result |
|---|---|---|---|
| `POST /api/profile/photo` | multipart `file` | same-origin → `database, auth, images` → session → 20/h rate limit → size/type | `200 {image}` |
| `DELETE /api/profile/photo` | — | same-origin → services → session | `200 {image:null}` |
| `POST /api/posts/photo` | multipart `file`, `text?`, `alt?` | same-origin → services → session → shared `post:user` limit (10/h) → zod (text ≤ 1000, alt ≤ 200) → size/type → upload → insert | `201 {id}` |

Error responses:
- 400 `invalid_upload`
- 413 `too_large`
- 415 `unsupported_type`
- 429
- 502 `upload_failed` (provider error)
- 503 `service_unavailable` (`images`)

The JSON `POST /api/posts` still refuses `kind: "photo"`: photo posts only exist through the upload route, so a client can't attach someone else's asset.

## UI
- `ProfileForm`: a hidden file input behind "Upload photo", plus "Remove photo". The `Avatar` preview uses the returned URL. The other upload controls keep `uploadsReady`.
- `Composer`: the Photo type opens a file picker. It shows a local `blob:` preview (already allowed by CSP), a description field, and Change/Remove. Post sends multipart.
- `PostCard`: renders `<img>` with width and height, lazy-loaded, `alt`.

## Tests (isolated, `tests/uploads.test.js`)
- Signature matches Cloudinary's documented example.
- Config parsing, valid and invalid.
- Magic-byte sniffing: JPEG, PNG and WebP pass; GIF, SVG, PDF and empty are refused.
- `deliveryUrl` shape.
- `uploadImage` with a stubbed `fetch`: a signed form with no secret in it, and error mapping.
- Photo post insert and view model on an in-memory MongoDB.
- `postCreateSchema` rejects `kind: photo`.

## Known limits / follow-ups
- Better Auth's own `update-user` endpoint accepts an `image` URL from the client. CSP limits what renders to our Cloudinary cloud.
- No automated image moderation (Cloudinary's moderation add-ons are paid). The existing report → admin removal flow applies.
- Orphaned assets are possible if the DB insert fails after an upload, or when posts are deleted. A cleanup job is a later item.

## Verification (2026-11-30)

### Automated checks
- **Tests**: `npx vitest run --no-file-parallelism` passes 183/183 (169 before, plus 14 in `tests/uploads.test.js`).
  - The signature test matches Cloudinary's documented example.
  - The test that `uploadImage` sends only signed fields caught a real bug, now fixed: an `undefined` param was sent as the string `"undefined"` without being signed.
- **Build**: `NEXT_DIST_DIR=.next-f18 next build` is clean. The built CSP `img-src` is `'self' data: blob: https://res.cloudinary.com/<our cloud>/`. Nothing else external is allowed.

### Live Cloudinary checks (the owner's account, nothing left behind)
- **Admin API `ping`**: 200 `{"status":"ok"}`, so the credentials are valid.
- **Upload cycle**, using `src/lib/server/cloudinary.js` directly with a generated 8×8 PNG under `campuspod/_verify/`:
  - Upload succeeded.
  - The delivery URL returned 200 `image/png`.
  - Overwrite gave a new version.
  - Destroy succeeded. Nothing remains.

### Browser check
Setup:
- Production build on :3018 (`.next-f18`).
- An **isolated in-memory MongoDB**: one test college and one test-only student, created by a scratch script. The script and the database were discarded afterwards.
- The live database and the owner's :3000 server weren't touched; :3000 `/api/health` still returned 200.

Results:
- `/api/health`: `images: true`, `uploads: false`. The résumé, project and deck upload controls stayed disabled.
- **Profile photo**:
  - Upload a 400×400 PNG: the avatar updated to the `c_fill,g_face,w_320,h_320` derivative. It loaded at 320 px with no CSP errors and showed in the header avatar.
  - **Remove photo**: initials came back and "Upload photo" returned.
- **Photo post**:
  - Photo → pick a 900×500 JPEG → local preview → caption + description → Post.
  - The card rendered the `c_limit,w_1200` derivative with `width=900 height=500` and the given alt text.
  - At 375 px there was no horizontal overflow (`scrollWidth` 375).
- **Negative checks**:
  - An SVG renamed `.png` → 415 `unsupported_type`.
  - JSON `POST /api/posts` with `kind: "photo"` → 400.
  - No file → 400.
  - No session → 401 on both routes.
  - Wrong `Origin` → 403 on both routes.
- **Cleanup**: both test assets (the avatar and the post photo) were destroyed in Cloudinary afterwards.

### Not verified
- The live site (:3000) still runs the old build. Photos turn on there only after the owner rebuilds and restarts with `CLOUDINARY_URL` set.
- A real student account on the live database (blocked by SMTP).
