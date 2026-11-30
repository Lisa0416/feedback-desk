// Maximum number of entries returned by GET /api/feedback
const MAX_RESULTS = 50;

// Input limits (name and comment limits match the CHECK rules in schema.sql)
const MAX_NAME = 50;
const MAX_COMMENT = 500;
const MAX_EMAIL = 254;

// Basic format only: something@something.something, without spaces
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default {
  // Runs for every request that does not match a static file in public/
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    if (pathname !== "/api/feedback") {
      return Response.json({ error: "Not found." }, { status: 404 });
    }

    try {
      if (request.method === "GET") {
        return await listFeedback(env);
      }
      if (request.method === "POST") {
        return await createFeedback(request, env);
      }

      return Response.json(
        { error: "Method not allowed." },
        { status: 405, headers: { Allow: "GET, POST" } }
      );
    } catch (err) {
      // Log the details on the server, but do not expose them to the client
      console.error(err);
      return Response.json(
        { error: "Something went wrong. Please try again later." },
        { status: 500 }
      );
    }
  },
};

async function createFeedback(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return badRequest(["Request body must be valid JSON."]);
  }

  // Valid JSON can also be null, a number or an array
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return badRequest(["Request body must be a JSON object."]);
  }

  const { errors, values } = validate(body);
  if (errors.length > 0) {
    return badRequest(errors);
  }

  // Placeholders (?) keep user input separate from the SQL statement
  const result = await env.DB.prepare(
    "INSERT INTO feedback (name, email, rating, comment) VALUES (?, ?, ?, ?)"
  )
    .bind(values.name, values.email, values.rating, values.comment)
    .run();

  return Response.json(
    { message: "Thank you for your feedback.", id: result.meta.last_row_id },
    { status: 201 }
  );
}

// Checks every field and collects all error messages
function validate(body) {
  const errors = [];

  const name = cleanText(body.name);
  if (!name) {
    errors.push("Name is required.");
  } else if (countCharacters(name) > MAX_NAME) {
    errors.push(`Name must be ${MAX_NAME} characters or fewer.`);
  }

  const comment = cleanText(body.comment);
  if (!comment) {
    errors.push("Comment is required.");
  } else if (countCharacters(comment) > MAX_COMMENT) {
    errors.push(`Comment must be ${MAX_COMMENT} characters or fewer.`);
  }

  // Must be a real integer: "5" (text) and 4.5 are rejected
  const rating = body.rating;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.push("Rating must be a whole number from 1 to 5.");
  }

  // Email is optional: missing, null or blank is stored as NULL
  let email = null;
  const rawEmail = body.email ?? "";
  if (typeof rawEmail !== "string") {
    errors.push("Email must be text.");
  } else if (rawEmail.trim() !== "") {
    email = rawEmail.trim();
    if (email.length > MAX_EMAIL || !EMAIL_PATTERN.test(email)) {
      errors.push("Email format is invalid.");
    }
  }

  return { errors, values: { name, email, rating, comment } };
}

// Returns trimmed text, or "" if the value is not usable text
function cleanText(value) {
  if (typeof value !== "string") return "";
  // Remove NUL characters, which SQLite treats as the end of a string
  return value.replaceAll("\0", "").trim();
}

// Counts emoji and other special symbols as one character, like SQLite does
function countCharacters(text) {
  return [...text].length;
}

function badRequest(details) {
  return Response.json({ error: "Invalid input.", details }, { status: 400 });
}

async function listFeedback(env) {
  // Email is deliberately not selected: this endpoint is public
  const list = await env.DB.prepare(
    "SELECT id, name, rating, comment, created_at FROM feedback ORDER BY id DESC LIMIT ?"
  )
    .bind(MAX_RESULTS)
    .all();

  // Statistics cover all entries, not only the ones returned above
  const stats = await env.DB.prepare(
    "SELECT COUNT(*) AS total, AVG(rating) AS average FROM feedback"
  ).first();

  return Response.json({
    feedback: list.results,
    total: stats.total,
    averageRating: stats.average, // null when there is no feedback yet
  });
}
