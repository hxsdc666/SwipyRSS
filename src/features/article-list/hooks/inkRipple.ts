// Keep the old page stationary inside a moving, curved paper edge. The live list
// beneath it already shows the destination and remains the sole interaction target.
export function startInkRipple(
  viewport: HTMLElement, track: HTMLElement, offset: number, forward: boolean, duration: number,
) {
  const snapshot = document.createElement("div");
  snapshot.className = "ink-ripple-page";
  const oldTrack = document.createElement("div");
  oldTrack.className = "article-track";
  const rows = track.children as HTMLCollectionOf<HTMLElement>;
  // Copy just the rows intersecting the old page, including partially visible dividers.
  let first = 0;
  let end = rows.length;
  while (first < end) {
    const mid = (first + end) >>> 1;
    if (rows[mid].offsetTop + rows[mid].offsetHeight < offset - 8) first = mid + 1;
    else end = mid;
  }
  if (first < rows.length) {
    oldTrack.style.paddingTop = "0";
    oldTrack.style.transform = `translateY(${rows[first].offsetTop - offset}px)`;
  }
  const bottom = offset + viewport.clientHeight + 8;
  for (let i = first; i < rows.length && rows[i].offsetTop < bottom; i++) {
    const row = rows[i].cloneNode(true) as HTMLElement;
    row.removeAttribute("data-article-id");
    oldTrack.append(row);
  }
  snapshot.append(oldTrack);
  for (const mask of viewport.querySelectorAll(".article-edge-control")) snapshot.append(mask.cloneNode(true));

  const sheet = document.createElement("div");
  sheet.className = `ink-ripple-sheet ${forward ? "forward" : "backward"}`;
  sheet.inert = true;
  sheet.setAttribute("aria-hidden", "true");
  const paper = document.createElement("div");
  paper.className = "ink-ripple-paper";
  paper.append(snapshot);
  sheet.append(paper);
  viewport.after(sheet);

  const travel = sheet.offsetHeight * (forward ? -1 : 1);
  const timing = { duration, easing: "cubic-bezier(.32,.18,.56,.90)", fill: "both" as const };
  const move = (element: HTMLElement, distance: number) => element.animate(
    [{ transform: "translateY(0)" }, { transform: `translateY(${distance}px)` }], timing,
  );
  const edge = move(sheet, travel);
  const contents = move(snapshot, -travel);
  return {
    animation: edge,
    remove() {
      edge.onfinish = null;
      edge.cancel();
      contents.cancel();
      sheet.remove();
    },
  };
}
