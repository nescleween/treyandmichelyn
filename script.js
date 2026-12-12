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
