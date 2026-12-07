# Arbetsmarknadsportal: backend contract

What a backend must provide for the listings feed. Supabase
(`services/DatabaseAdapter.ts` + `supabase/schema.sql`) is the bundled
implementation, and a host app can replace it.

## Plugging in another backend

Implement `IListingsRepository` (`services/DatabaseAdapter.ts`) and pass
it in:

```tsx
<App repository={{ fetchAllListings: () => myApi.getPublishedListings() }} />
```

Without the prop the app uses Supabase, so a host that passes its own
repository needs no Supabase config.

## `fetchAllListings(): Promise<Listing[]>`

It must return **published listings only**, sorted by application
deadline, soonest first.

```json
{
  "id": "uuid-or-any-string",
  "category": "thesis",
  "title": "Svensk titel",
  "titleEn": "English title",
  "company": "Volvo Group",
  "programs": ["D", "IT"],
  "deadline": "2026-09-15T00:00:00Z",
  "term": "HT",
  "location": "Göteborg",
  "description": "Svensk beskrivning",
  "descriptionEn": "English description",
  "applicationUrl": "https://...",
  "logoColor": "#00ACFF",
  "coverColor": "#843690",
  "logoUrl": "https://...",
  "coverUrl": "https://..."
}
```

- `category` is one of `event`, `thesis`, `job` or `mentorship`.
  The Swedish tab names are also accepted.
- `programs` holds Chalmers programme codes. The feed shows a listing
  only to students in one of these programmes. The host passes the
  student's programme as `<App program="D" />`. Without it (no
  signed-in student), the feed shows every listing and hides the
  programme committee tab.
- `term` is one of `HT`, `VT` or `Båda`.
- Optional fields: `titleEn`, `descriptionEn`, `applicationUrl`,
  `coverColor`, `logoUrl`, `coverUrl`. The English fields fall back to
  the Swedish ones.
- Throw on failure. The app shows an error state with a retry.

## Rules the backend must enforce

The app can't enforce these. Anything shipped in the app, its keys
included, is readable by anyone.

- **The public sees published listings only.** Drafts and archived
  listings must never be returned to the app's credentials.
- **Only admins write.** Creating, editing and deleting listings, and
  uploading their images, require an authenticated admin. In Supabase,
  this is done by the RLS policies in `supabase/schema.sql`.
- **Images** are served from public URLs. Only admins may upload them.

## Admin tool

`chalmers-admin` is a standalone web tool written directly against
Supabase (Auth + the `listings` table + the `media` bucket). A host with
its own content management replaces the whole tool rather than adapting
it: the contract above is all the mobile feed needs.
