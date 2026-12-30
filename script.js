// ✏️ EDIT: event details used by the countdown and "Add to Calendar" buttons.
// Until the ceremony time is set, the calendar event is all-day.
const WEDDING = {
  title: "Trey & Michelyn's Wedding Celebration",
  date: "2027-06-05",
  startTime: null, // e.g. "16:00" once you know it
  endTime: null,   // e.g. "23:00"
  location: "ElmRock Inn, 4496 US Route 209, Stone Ridge, NY 12484",
  details: "Six years married, and it's finally time to celebrate! Details: https://treyandmichelyn.com",
};

// ✏️ EDIT: RSVP settings.
//   open:     false = shows "Opening soon"; true = shows the form to everyone.
//             (Preview it anytime at https://treyandmichelyn.com/?rsvp=preview#rsvp)
//   sheetUrl: the Google Apps Script "Web app" URL that saves answers to your Sheet.
//   meals:    the meal choices guests pick from.
const RSVP = {
  open: false,
  sheetUrl: "https://script.google.com/macros/s/AKfycbydL-q2wwtdheF6exxtqCJBRObQMo0bhGYSUiCP7xKWqenF5oaQ83pRkpsIBWPrcrM/exec",
  meals: ["Meal option 1", "Meal option 2", "Meal option 3"],
};

const $ = (id) => document.getElementById(id);

// ---------- Countdown ----------
const target = new Date(`${WEDDING.date}T${WEDDING.startTime || "00:00"}:00`);
function tick() {
  const diff = Math.max(0, target - new Date());
  $("cd-days").textContent = Math.floor(diff / 86400000);
  $("cd-hours").textContent = Math.floor((diff / 3600000) % 24);
  $("cd-mins").textContent = Math.floor((diff / 60000) % 60);
}
tick();
setInterval(tick, 30000);

// ---------- Calendar ----------
const ymd = WEDDING.date.replace(/-/g, "");
const nextDay = (() => {
  const d = new Date(`${WEDDING.date}T12:00:00`);
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10).replace(/-/g, "");
})();
const timed = WEDDING.startTime && WEDDING.endTime;
const stamp = (t) => `${ymd}T${t.replace(":", "")}00`;
const range = timed ? [stamp(WEDDING.startTime), stamp(WEDDING.endTime)] : [ymd, nextDay];

const g = new URL("https://calendar.google.com/calendar/render");
g.searchParams.set("action", "TEMPLATE");
g.searchParams.set("text", WEDDING.title);
g.searchParams.set("dates", range.join("/"));
g.searchParams.set("location", WEDDING.location);
g.searchParams.set("details", WEDDING.details);
$("add-google").href = g.toString();

$("add-ics").addEventListener("click", () => {
  const esc = (s) => s.replace(/[\\,;]/g, (m) => "\\" + m);
  const dt = timed
    ? [`DTSTART:${range[0]}`, `DTEND:${range[1]}`]
    : [`DTSTART;VALUE=DATE:${range[0]}`, `DTEND;VALUE=DATE:${range[1]}`];
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//treyandmichelyn.com//Wedding//EN",
    "BEGIN:VEVENT",
    `UID:celebration-${ymd}@treyandmichelyn.com`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    ...dt,
    `SUMMARY:${esc(WEDDING.title)}`,
    `LOCATION:${esc(WEDDING.location)}`,
    `DESCRIPTION:${esc(WEDDING.details)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = "trey-and-michelyn.ics";
  a.click();
  URL.revokeObjectURL(a.href);
});

// ---------- RSVP ----------
const preview = new URLSearchParams(location.search).get("rsvp") === "preview";
if (RSVP.open || preview) {
  const form = $("rsvp-form");
  const coming = $("rsvp-coming");
  const guest2Meal = $("guest2-meal");
  const status = $("rsvp-status");
  $("rsvp-closed").hidden = true;
  form.hidden = false;

  // Build the meal choices from the list above.
  form.querySelectorAll(".meals").forEach((box) => {
    RSVP.meals.forEach((meal, i) => {
      const label = document.createElement("label");
      label.className = "choice";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = box.dataset.name;
      input.value = meal;
      input.required = i === 0;
      label.append(input, " " + meal);
      box.append(label);
    });
  });

  // Only ask about meals etc. for guests who are coming;
  // only ask for a second meal once a second name is typed.
  const show = (el, on) => { el.hidden = !on; el.disabled = !on; };
  form.addEventListener("input", () => {
    show(coming, form.attending.value === "Joyfully accepts");
    show(guest2Meal, form.guest2.value.trim() !== "");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const button = form.querySelector("button[type=submit]");
    const data = new URLSearchParams(new FormData(form));
    const accepted = form.attending.value === "Joyfully accepts";

    if (!RSVP.sheetUrl) {
      status.textContent = "Preview only: the form isn't connected to the Google Sheet yet, so this wasn't saved.";
      return;
    }

    button.disabled = true;
    status.textContent = "Sending…";
    try {
      await fetch(RSVP.sheetUrl, { method: "POST", mode: "no-cors", body: data });
    } catch {
      button.disabled = false;
      status.textContent = "Something went wrong. Please check your connection and try again, or text Trey or Michelyn.";
      return;
    }
    form.hidden = true;
    $("rsvp-thanks-title").textContent = accepted ? "Yay! See you there ♡" : "We'll miss you ♡";
    $("rsvp-thanks-text").textContent = accepted
      ? "Thank you for your RSVP. We can't wait to celebrate with you on June 5."
      : "Thank you for letting us know. You'll be with us in spirit.";
    $("rsvp-thanks").hidden = false;
    $("rsvp-thanks").scrollIntoView({ behavior: "smooth", block: "center" });
  });
}
