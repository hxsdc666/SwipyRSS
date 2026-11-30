type RipplePage = { offset: number; topHeight: number; bottomTop: number };

function capturePage(viewport: HTMLElement, track: HTMLElement, geometry: RipplePage) {
  const { offset } = geometry;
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
  for (const mask of viewport.querySelectorAll<HTMLElement>(".article-edge-control")) {
    const copy = mask.cloneNode(true) as HTMLElement;
    copy.style.transition = "none";
    if (mask.classList.contains("previous")) copy.style.height = `${geometry.topHeight}px`;
    else copy.style.top = `${geometry.bottomTop}px`;
    snapshot.append(copy);
  }
  return snapshot;
}

// Filter the actual outgoing and incoming text together. A moving mask reveals
// this softened copy only near the page boundary, leaving distant rows sharp.
export function startInkRipple(
  viewport: HTMLElement, track: HTMLElement, from: RipplePage, to: RipplePage, forward: boolean, duration: number,
) {
  const stage = document.createElement("div");
  stage.className = "ink-ripple-stage";
  stage.inert = true;
  stage.setAttribute("aria-hidden", "true");

  const oldPage = capturePage(viewport, track, from);
  const softOldPage = oldPage.cloneNode(true) as HTMLElement;
  const softPages = document.createElement("div");
  softPages.className = "ink-ripple-soft-pages";
  softPages.append(capturePage(viewport, track, to), softOldPage);
  const band = document.createElement("div");
  band.className = "ink-ripple-band";
  band.append(softPages);
  const crest = document.createElement("div");
  crest.className = "ink-ripple-crest";
  stage.append(oldPage, band, crest);
  viewport.after(stage);

  const height = viewport.clientHeight;
  const halfBand = crest.offsetHeight / 2;
  const start = forward ? height + halfBand : -halfBand;
  const end = height - start;
  const timing = { duration, easing: "cubic-bezier(.30,.22,.65,.82)", fill: "both" as const };
  const positions = [start, end];
  const clips = positions.map(y => ({
    clipPath: forward ? `inset(0 0 ${height - y}px 0)` : `inset(${y}px 0 0 0)`,
  }));
  const edge = oldPage.animate(clips, timing);
  const animations = [
    edge,
    softOldPage.animate(clips, timing),
    band.animate(positions.map(y => ({ maskPosition: `0px ${y - halfBand}px` })), timing),
    crest.animate(positions.map(y => ({ transform: `translateY(${y - halfBand}px)` })), timing),
  ];
  return {
    animation: edge,
    remove() {
      edge.onfinish = null;
      for (const animation of animations) animation.cancel();
      stage.remove();
    },
  };
}
