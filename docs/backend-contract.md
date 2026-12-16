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

## `fetchAllListings(now?: Date): Promise<Listing[]>`

It must return **published, current listings only**, sorted by
application deadline, soonest first. A listing is current when:

- its application deadline is today or later, in the phone's local
  time (no deadline: always current), and
- its event end, if it has one, has not passed `now`.

`now` defaults to the current time; it is a parameter so tests can fix
the clock.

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
  uploading or deleting their images, require an account on the admin
  list. Being signed in is not enough. In Supabase, the list is the
  `listing_admins` table, checked by `is_listing_admin()` in the RLS
  policies in `supabase/schema.sql`.
- **Images** are served from public URLs. Only admins may upload or
  delete them.

## Admin tool

`chalmers-admin` is a standalone web tool written directly against
Supabase (Auth, the `listings` table, the `media` bucket and the
evaluation tables). Only accounts on the admin list can sign in.

It covers two modules:

- **Listings:** create, edit, archive and delete, with images.
- **Weekly evaluation** (agila-chalmers-app): results per week by
  programme and year, and the questions (add, edit, switch on and off).
  Its rules are in `supabase/evaluation-admin.sql` and the evaluation
  repository's own backend contract.

A host with its own content management replaces the whole tool rather
than adapting it: the contracts are all the mobile modules need.
