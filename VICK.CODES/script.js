"use strict";

const tabs = Array.from(document.querySelectorAll('.tab-btn[role="tab"]'));
const panels = Array.from(document.querySelectorAll('.panel[role="tabpanel"]'));

function selectTab(selectedTab) {
  const selectedPanelId = selectedTab.getAttribute("aria-controls");

  tabs.forEach((tab) => {
    const isSelected = tab === selectedTab;
    tab.classList.toggle("active", isSelected);
    tab.setAttribute("aria-selected", String(isSelected));
    tab.tabIndex = isSelected ? 0 : -1;
  });

  panels.forEach((panel) => {
    const isSelected = panel.id === selectedPanelId;
    panel.hidden = !isSelected;
    panel.classList.toggle("active", isSelected);
  });
}

const initialTab =
  tabs.find((tab) => tab.getAttribute("aria-selected") === "true") || tabs[0];

if (initialTab) {
  selectTab(initialTab);
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectTab(tab));

  tab.addEventListener("keydown", (event) => {
    let nextIndex;

    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    tabs[nextIndex].focus();
    selectTab(tabs[nextIndex]);
  });
});

function setStatus(status, message, type) {
  if (!status) {
    return;
  }

  status.textContent = message;
  status.classList.remove("ok", "error");
  if (type) {
    status.classList.add(type);
  }
}

document.querySelectorAll("form[data-form]").forEach((form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const status = form.querySelector(".form-status");
    const accessKey = form.elements.namedItem("access_key");
    if (!accessKey || !accessKey.value.trim() || accessKey.value.startsWith("YOUR_")) {
      setStatus(
        status,
        "Form setup is incomplete. Add your Web3Forms access key before sending.",
        "error"
      );
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) {
      submitButton.disabled = true;
    }

    setStatus(status, "Sending...", "");

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: new FormData(form),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "The form could not be sent.");
      }

      form.reset();
      setStatus(
        status,
        form.dataset.success || "Your message was sent.",
        "ok"
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "An unexpected error occurred.";
      setStatus(status, `Unable to send: ${message}`, "error");
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
      }
    }
  });
});

const bookingButton = document.getElementById("wa-book");
if (bookingButton) {
  bookingButton.addEventListener("click", () => {
    const form = bookingButton.closest("form");
    if (!form || !form.reportValidity()) {
      return;
    }

    const booking = new FormData(form);
    const fields = [
      ["Name", booking.get("name")],
      ["Phone", booking.get("phone")],
      ["Email", booking.get("email")],
      ["Service", booking.get("service")],
      ["Preferred date", booking.get("date")],
      ["Budget (KES)", booking.get("budget")],
      ["Project details", booking.get("details")],
    ].filter(([, value]) => value && String(value).trim());

    const message = [
      "Hello Victor, I would like to book a service.",
      ...fields.map(([label, value]) => `${label}: ${String(value).trim()}`),
    ].join("\n");

    window.open(
      `https://wa.me/25400000000?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  });
}

const copyButton = document.getElementById("copy-pochi");
if (copyButton) {
  copyButton.addEventListener("click", async () => {
    const number = document.getElementById("pochi-number")?.textContent.trim();
    const status = document.getElementById("copy-status");

    if (!number) {
      setStatus(status, "The number could not be found.", "error");
      return;
    }

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(number);
      } else {
        const temporaryInput = document.createElement("textarea");
        temporaryInput.value = number;
        temporaryInput.setAttribute("readonly", "");
        temporaryInput.style.position = "fixed";
        temporaryInput.style.opacity = "0";
        document.body.appendChild(temporaryInput);
        temporaryInput.select();
        const copied = document.execCommand("copy");
        temporaryInput.remove();

        if (!copied) {
          throw new Error("Clipboard access was denied.");
        }
      }

      setStatus(status, "Number copied.", "ok");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Clipboard access was denied.";
      setStatus(status, `Unable to copy the number: ${message}`, "error");
    }
  });
}
