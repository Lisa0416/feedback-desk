const form = document.getElementById("feedback-form");
const message = document.getElementById("message");

form.addEventListener("submit", (event) => {
  // Stop the browser from reloading the page on submit
  event.preventDefault();

  // Placeholder: the real API call will be added together with the backend
  message.textContent = "Submitting is not connected to the server yet. Your feedback was not saved.";
  message.className = "message info";
});
