# Feedback Desk

A small customer feedback tool, modelled on what a small IT company might use.
Customers submit a rating and a comment through a web form, and a results page
shows the latest feedback with the average rating.

This is a learning project, built to get hands-on experience with Cloudflare
Workers and D1. It is meant for fake data only.

## Features

- Feedback form: name, email (optional), rating from 1 to 5, comment
- Results page: latest 50 entries, average rating and total number of reviews
- Server-side input validation with clear success and error messages

## Architecture

```
Browser  ->  Cloudflare Worker (static pages + API)  ->  Cloudflare D1 (SQLite)
```

- Files in `public/` are served directly as static assets.
- Requests that do not match a static file go to the Worker in `src/index.js`.
- The Worker reaches the database through the `DB` binding in `wrangler.jsonc`.
- Plain HTML, CSS and JavaScript. No framework and no build step.

### Project structure

```
public/
  index.html      Feedback form
  results.html    Feedback list and average rating
  style.css       Styles for both pages
  app.js          Browser code for both pages
src/
  index.js        API routes and validation
schema.sql        Database table definition
wrangler.jsonc    Cloudflare configuration
```

## API

### `POST /api/feedback`

```json
{ "name": "Test User", "email": "test@example.com", "rating": 5, "comment": "Great service." }
```

| Field     | Rule                                                     |
|-----------|----------------------------------------------------------|
| `name`    | Required, up to 50 characters                            |
| `email`   | Optional, basic format check, up to 254 characters       |
| `rating`  | Required, whole number from 1 to 5 (a number, not text)  |
| `comment` | Required, up to 500 characters                           |

Leading and trailing spaces are removed before validation.

| Status | Meaning                                                |
|--------|--------------------------------------------------------|
| 201    | Saved. Returns a message and the new `id`              |
| 400    | Invalid input. `details` lists the problems            |
| 500    | Server error                                           |

### `GET /api/feedback`

Returns the latest 50 entries, newest first. Email addresses are never returned.

```json
{
  "feedback": [
    { "id": 1, "name": "Test User", "rating": 5, "comment": "Great service.", "created_at": "2026-01-01 12:00:00" }
  ],
  "total": 1,
  "averageRating": 5
}
```

`total` and `averageRating` cover all entries. `averageRating` is `null` when
there is no feedback. Times are in UTC.

Other methods on `/api/feedback` return 405.

## Security and data handling

- All SQL statements with input values use parameterized queries.
- User input is displayed with `textContent`, so it is not run as HTML.
- `CHECK` constraints in the database back up the API validation.
- Error details are logged on the server and not sent to the client.
- There is no login: anyone with the URL can submit and read feedback.

## How to run

You need Node.js (developed with v26.13.1) and a Cloudflare account. Check the
official [Workers](https://developers.cloudflare.com/workers/platform/pricing/)
and [D1](https://developers.cloudflare.com/d1/platform/pricing/) pricing pages
before you start.

1. Install dependencies and log in:

   ```sh
   npm install
   npx wrangler login
   ```

2. Create your own database:

   ```sh
   npx wrangler d1 create feedback-desk-db
   ```

   Replace the `database_id` in `wrangler.jsonc` with the new one. Keep the
   binding name `DB`.

3. Run locally, then open the address shown in the terminal:

   ```sh
   npx wrangler d1 execute feedback-desk-db --local --file=schema.sql
   npx wrangler dev
   ```

4. Deploy:

   ```sh
   npx wrangler d1 execute feedback-desk-db --remote --file=schema.sql
   npx wrangler deploy
   ```

The local and remote databases are separate and do not sync.

## Testing

Tested manually with `curl` and the browser:

- Valid submission and reading it back
- Decimal and out-of-range ratings, blank fields, invalid email, name over the limit
- Malformed JSON, unsupported method, unknown path
- SQL injection and script injection strings (stored and shown as plain text)
- Error message when the server cannot be reached

## What I learned

- How to deploy a website on Cloudflare and use a Cloudflare D1 database.
  One Worker can serve both the web pages and the API.
- Browser checks are only a convenience. Blank spaces and `a@b` pass the
  browser's checks but are rejected by the server.
- SQLite is flexible about types, so the table needs an explicit check to
  reject a rating such as 4.5.
- The local database is a test environment of its own. The schema has to be
  applied locally and remotely.
- `wrangler deploy` uploads the files on disk and is independent of git, so the
  live version can differ from the last commit.

## Known limitations

- No protection against spam or repeated submissions: sending the same request
  twice saves two entries.
- No automated tests.

## Next steps

- Spam protection and rate limiting
- Duplicate submission detection
- Automated tests and automatic deployment (CI/CD)
- Login and an admin dashboard
- Editing and deleting feedback
- Support tickets
- Email notifications
- Custom domain
- A frontend framework, if the user interface grows
