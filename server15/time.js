export function slot(zone, schedule, now) {
  const local = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const fields = Object.fromEntries(
    local.formatToParts(now).map((x) => [x.type, x.value]),
  );
  const time = fields.hour + ":" + fields.minute;
  if (
    schedule.some((v, i) => v === time && (i !== 4 || fields.weekday === "Sun"))
  )
    return local.format(now);
  return "";
}
