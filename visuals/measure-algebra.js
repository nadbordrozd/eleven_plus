import { line, makeSvg, svgNode, text } from './svg.js';

// A round weighing scale: 0 at the top, labelled major marks, unlabelled minor marks and a needle on a mark.
function renderDialScale(container, visual, format) {
  const { max, majorStep, minorDivisions, value, unit } = visual;
  const svg = makeSvg(`Round weighing scale marked in ${unit} with a needle`, '0 0 420 420');
  const cx = 210, cy = 210, radius = 190, sweep = 320;
  const majors = Math.round(max / majorStep), ticks = majors * minorDivisions;
  const at = (tick, distance) => {
    const angle = ((tick / ticks) * sweep - 90) * Math.PI / 180;
    return [cx + distance * Math.cos(angle), cy + distance * Math.sin(angle)];
  };
  svg.append(svgNode('circle', { cx, cy, r: radius, fill: 'white', stroke: '#263758', 'stroke-width': 5 }));
  for (let tick = 0; tick <= ticks; tick += 1) {
    const isMajor = tick % minorDivisions === 0;
    const [x1, y1] = at(tick, radius - 4), [x2, y2] = at(tick, radius - (isMajor ? 26 : 16));
    svg.append(line(x1, y1, x2, y2, { 'stroke-width': isMajor ? 3.5 : 2 }));
  }
  const needleTick = Math.round((value / max) * ticks), [tipX, tipY] = at(needleTick, radius - 8);
  svg.append(line(cx, cy, tipX, tipY, { stroke: '#bd3b47', 'stroke-width': 3.5 }), svgNode('circle', { cx, cy, r: 8, fill: '#bd3b47' }));
  // Labels go on top of the needle, with a white halo, so a reading is never hidden.
  for (let major = 0; major <= majors; major += 1) {
    const [x, y] = at(major * minorDivisions, radius - 60);
    svg.append(text(x, y + 6, format(major * majorStep), { 'font-size': 18, 'font-weight': 700, stroke: 'white', 'stroke-width': 5, 'paint-order': 'stroke' }));
  }
  svg.append(text(cx, cy + 78, unit, { 'font-size': 24, 'font-weight': 700 }));
  container.append(svg);
}

// Balance scales for equations. Each pan holds a list of items: a string is a bag of unknown
// weight labelled with that letter, a number is a weight. tilt: -1 left pan down, 1 right pan down.
function renderBalance(container, visual, format) {
  const { left = [], right = [], tilt = 0 } = visual;
  const describe = (items) => items.map((item) => typeof item === 'number' ? format(item) : item).join(' + ');
  const svg = makeSvg(visual.label || `Balance scales: ${describe(left)} on the left, ${describe(right)} on the right`, '0 0 720 400');
  const pivot = [360, 92], arm = 210, angle = tilt * 7 * Math.PI / 180;
  const ends = [-1, 1].map((side) => [pivot[0] + side * arm * Math.cos(angle), pivot[1] + side * arm * Math.sin(angle)]);
  svg.append(
    svgNode('path', { d: 'M 300 384 L 420 384 L 372 368 L 348 368 Z', fill: '#526078' }),
    svgNode('rect', { x: 352, y: 92, width: 16, height: 278, rx: 4, fill: '#526078' }),
    line(ends[0][0], ends[0][1], ends[1][0], ends[1][1], { 'stroke-width': 9 }),
    svgNode('circle', { cx: pivot[0], cy: pivot[1], r: 12, fill: '#3457d5', stroke: 'white', 'stroke-width': 3 }),
  );
  [left, right].forEach((items, index) => {
    const [x, y] = ends[index], panY = y + 190, half = 136;
    svg.append(
      line(x, y, x - half + 12, panY, { stroke: '#8792a8', 'stroke-width': 2 }),
      line(x, y, x + half - 12, panY, { stroke: '#8792a8', 'stroke-width': 2 }),
      svgNode('circle', { cx: x, cy: y, r: 5, fill: '#263758' }),
      svgNode('path', { d: `M ${x - half} ${panY} L ${x + half} ${panY} Q ${x + half - 14} ${panY + 22} ${x + half - 40} ${panY + 22} L ${x - half + 40} ${panY + 22} Q ${x - half + 14} ${panY + 22} ${x - half} ${panY} Z`, fill: '#dfe5f2', stroke: '#263758', 'stroke-width': 3, 'stroke-linejoin': 'round' }),
    );
    // Items are drawn 1.4 times larger than their local sizes, from the pan floor upwards.
    const scale = 1.4, gap = 5;
    const width = (item) => typeof item === 'number' ? Math.max(46, String(format(item)).length * 13 + 22) : 44;
    const rows = [];
    for (const item of items) {
      const row = rows.at(-1);
      if (row && (row.width + width(item) + gap) * scale <= half * 2 - 20) { row.items.push(item); row.width += width(item) + gap; }
      else rows.push({ items: [item], width: width(item) });
    }
    rows.forEach((row, rowIndex) => {
      const group = svgNode('g', { transform: `translate(${x - row.width * scale / 2} ${panY - 2 - rowIndex * 50 * scale}) scale(${scale})` });
      let cursor = 0;
      for (const item of row.items) {
        const w = width(item), mid = cursor + w / 2;
        if (typeof item === 'number') {
          group.append(
            svgNode('path', { d: `M ${cursor + 5} 0 L ${cursor + w - 5} 0 L ${cursor + w - 10} -40 L ${cursor + 10} -40 Z`, fill: '#526078', stroke: '#263758', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
            svgNode('rect', { x: mid - 7, y: -47, width: 14, height: 8, rx: 3, fill: '#263758' }),
            text(mid, -14, format(item), { fill: 'white', 'font-size': 17, 'font-weight': 800 }),
          );
        } else {
          group.append(
            svgNode('path', { d: `M ${mid - 9} -42 L ${mid + 9} -42 L ${mid + 5} -34 Q ${cursor + w} -30 ${cursor + w} -10 Q ${cursor + w} 0 ${mid} 0 Q ${cursor} 0 ${cursor} -10 Q ${cursor} -30 ${mid - 5} -34 Z`, fill: '#f3c66b', stroke: '#9a6a12', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
            line(mid - 8, -35, mid + 8, -35, { stroke: '#9a6a12', 'stroke-width': 2 }),
            text(mid, -9, item, { fill: '#5b3d05', 'font-size': 19, 'font-weight': 800, 'font-style': 'italic' }),
          );
        }
        cursor += w + gap;
      }
      svg.append(group);
    });
  });
  container.append(svg);
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
// One month as a calendar page. firstDay: 0 for Monday up to 6 for Sunday. circled: dates to ring.
function renderCalendar(container, visual) {
  const { month, firstDay = 0, days = 31, circled = [], shaded = [] } = visual;
  const rows = Math.ceil((firstDay + days) / 7), cell = 64, rowHeight = 46, left = 26, top = 96;
  const svg = makeSvg(visual.label || `Calendar page for ${month}`, `0 0 ${left * 2 + cell * 7} ${top + rows * rowHeight + 18}`);
  const width = cell * 7;
  svg.append(
    svgNode('rect', { x: left - 8, y: 12, width: width + 16, height: top + rows * rowHeight - 6, rx: 14, fill: 'white', stroke: '#cfd7e5', 'stroke-width': 2 }),
    svgNode('path', { d: `M ${left - 8} 26 Q ${left - 8} 12 ${left + 6} 12 L ${left + width - 6} 12 Q ${left + width + 8} 12 ${left + width + 8} 26 L ${left + width + 8} 54 L ${left - 8} 54 Z`, fill: '#3457d5' }),
    text(left + width / 2, 41, month, { fill: 'white', 'font-size': 20, 'font-weight': 800 }),
  );
  WEEKDAYS.forEach((day, index) => svg.append(text(left + cell * index + cell / 2, 80, day, { fill: index > 4 ? '#bd3b47' : '#526078', 'font-size': 14, 'font-weight': 800 })));
  for (let date = 1; date <= days; date += 1) {
    const slot = firstDay + date - 1, x = left + (slot % 7) * cell + cell / 2, y = top + Math.floor(slot / 7) * rowHeight + rowHeight / 2;
    if (shaded.includes(date)) svg.append(svgNode('rect', { x: x - cell / 2 + 3, y: y - rowHeight / 2 + 3, width: cell - 6, height: rowHeight - 6, rx: 8, fill: '#eef2ff' }));
    if (circled.includes(date)) svg.append(svgNode('circle', { cx: x, cy: y, r: 19, fill: 'none', stroke: '#bd3b47', 'stroke-width': 3 }));
    svg.append(text(x, y + 6, String(date), { 'font-size': 18, 'font-weight': circled.includes(date) ? 800 : 600, fill: '#1e293b' }));
  }
  container.append(svg);
}

// Maps a visual.type to (container, visual, format) => void.
export const renderers = {
  dial_scale: renderDialScale,
  balance: renderBalance,
  calendar: renderCalendar,
};
