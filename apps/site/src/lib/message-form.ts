import { $, on } from "./fx/core";

const EMAIL = "Your message is still here: try again, or send it by email.";

/** Sends the contact form in place. Without JS the browser posts it to the same endpoint. */
export function messageForm() {
  const form = $<HTMLFormElement>("[data-message-form]");
  const status = form && $("[data-message-status]", form);
  const label = form && $("[data-message-label]", form);
  const button = form && $<HTMLButtonElement>("button[type=submit]", form);
  if (!form || !status || !label || !button) return;

  const say = (text: string, failed = false) => {
    status.textContent = text;
    status.style.color = failed ? "#e5484d" : "var(--accent)";
  };

  on(form, "submit", async (e) => {
    e.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    label.textContent = "Sending…";
    say("");
    try {
      const res = await fetch(form.action, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
        signal: AbortSignal.timeout(20_000),
      });
      if (res.ok) {
        form.reset();
        say("Sent ✓ I'll reply to the contact you gave.");
      } else if (res.status === 429)
        say("Too many messages for now. Please email me instead.", true);
      else if (res.status === 422)
        say(
          "Check the fields: the message needs at least 10 characters.",
          true,
        );
      else say(`That didn't go through. ${EMAIL}`, true);
    } catch {
      say(`No connection. ${EMAIL}`, true);
    } finally {
      button.disabled = false;
      label.textContent = "Send message";
    }
  });
}
