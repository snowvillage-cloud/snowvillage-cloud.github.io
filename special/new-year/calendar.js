// The sheep artwork is specific to 2027; configure a new card before another year.
export const NEW_YEAR_EVENT = Object.freeze({
  id: "new-year-2027",
  year: 2027,
  startsAt: Date.parse("2027-01-01T00:00:00+09:00"),
  endsAt: Date.parse("2027-01-02T00:00:00+09:00"),
});

export const isNewYearActive = (now = Date.now()) =>
  now >= NEW_YEAR_EVENT.startsAt && now < NEW_YEAR_EVENT.endsAt;

export const isNewYearPreview = (url) =>
  ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
  url.searchParams.get("preview") === "new-year";
