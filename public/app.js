// Shared by index.html (form) and results.html (list).
// Each part only runs if its element exists on the current page.
const form = document.getElementById("feedback-form");
const list = document.getElementById("feedback-list");
const message = document.getElementById("message");

if (form) setUpForm();
if (list) loadFeedback();

// textContent shows text as plain text, so it can never run as HTML
function showMessage(type, text) {
  message.textContent = text;
  message.className = `message ${type}`;
}

function setUpForm() {
  const button = form.querySelector("button");

  form.addEventListener("submit", async (event) => {
    // Stop the browser from reloading the page on submit
    event.preventDefault();

    const fields = new FormData(form);
    const data = {
      name: fields.get("name"),
      email: fields.get("email"),
      // Form values are text; the API expects a number
      rating: Number(fields.get("rating")),
      comment: fields.get("comment"),
    };

    // Prevent double clicks while the request is in progress
    button.disabled = true;
    showMessage("info", "Sending...");

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();

      if (response.ok) {
        showMessage("success", result.message);
        form.reset();
      } else {
        // Keep the user's input so that it can be corrected
        showMessage("error", [result.error, ...(result.details ?? [])].join(" "));
      }
    } catch {
      // Network failure, or the response was not JSON
      showMessage("error", "Could not send your feedback. Please try again.");
    } finally {
      button.disabled = false;
    }
  });
}

async function loadFeedback() {
  showMessage("info", "Loading...");

  try {
    const response = await fetch("/api/feedback");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { feedback, total, averageRating } = await response.json();

    if (total === 0) {
      showMessage("info", "No feedback yet.");
      return;
    }

    let summary = `Average rating: ${averageRating.toFixed(1)} out of 5 (total reviews: ${total})`;
    if (total > feedback.length) {
      summary += `. Showing the latest ${feedback.length}.`;
    }
    document.getElementById("summary").textContent = summary;

    list.append(...feedback.map(createListItem));
    showMessage("info", ""); // An empty message box is hidden by CSS
  } catch {
    showMessage("error", "Could not load feedback. Please try again later.");
  }
}

// Builds one list entry. User input is only inserted with textContent.
function createListItem(entry) {
  const title = document.createElement("strong");
  title.textContent = `${entry.name} - ${entry.rating}/5`;

  // The database stores UTC time as "YYYY-MM-DD HH:MM:SS"
  const date = new Date(`${entry.created_at.replace(" ", "T")}Z`);
  const time = document.createElement("time");
  time.textContent = date.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const comment = document.createElement("p");
  comment.textContent = entry.comment;

  const item = document.createElement("li");
  item.append(title, time, comment);
  return item;
}
