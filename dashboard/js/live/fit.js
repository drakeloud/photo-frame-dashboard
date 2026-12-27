// How many events fit in a column on Today. Longer names wrap to two lines and take more room.
export const rowHeight = (title) => (title.length > 12 ? 82 : 61);
// Returns how many of `titles` fit in `room`, leaving space for a "+N more" button when some don't.
export function fit(titles, room, more = 46) {
  const heights = titles.map(rowHeight), total = heights.reduce((a, b) => a + b, 0);
  if (total <= room) return titles.length;
  let used = more, n = 0;
  while (n < heights.length && used + heights[n] <= room) used += heights[n++];
  return n;
}
