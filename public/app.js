const form = document.getElementById("feedback-form");
const message = document.getElementById("message");
const button = form.querySelector("button");

// textContent shows text as plain text, so it can never run as HTML
function showMessage(type, text) {
  message.textContent = text;
  message.className = `message ${type}`;
}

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
