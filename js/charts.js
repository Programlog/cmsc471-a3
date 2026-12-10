// CMSC471 A3: When Cleaner Electricity Still Means More Fossil Power
// Loads data/electricity.csv and draws three linked views that share one year and one country:
//   createOverview  scatterplot of change since 2000 for all countries (click a dot to select it)
//   drawHistory     stacked area chart of clean and fossil generation for the selected country
//   drawBreakEven   observed clean share vs. the share needed to hold fossil generation at its 2000 level
//   drawStory       written explanation of the selected country and period
// start() wires the year slider and country menu to all four.

const baseline = 2000;
const finalYear = 2024;
const yearInput = document.querySelector("#year");
const countryInput = document.querySelector("#country");
const defaultCountry = "Türkiye";
const amount = d3.format(",.1f");
const percent = d3.format(".0%");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const shortNames = { "United States": "US", "United Kingdom": "UK" };

// Context for each country across the full 2000–2024 period, written from the data.
const countryNotes = {
  "Australia": "Across 2000–2024, Australia's clean share rose from 8% to 36% as wind and solar grew. Fossil generation peaked at 229.7 TWh in 2009 and fell to 182.4 TWh by 2024, so here a rising share did mean less fossil power.",
  "Brazil": "Brazil's mix was already about 90% clean in 2000, mostly hydropower, and stayed there. But total generation more than doubled, so fossil generation also more than doubled, from 30.6 to 74.0 TWh. It spiked to 142.4 TWh in 2014, when drought cut hydropower output.",
  "Germany": "Germany's clean share rose from 36% to 58% even as it closed its nuclear plants. Total generation fell from 569 to 492 TWh, so fossil generation dropped by over 40%, from 363.9 to 205.1 TWh.",
  "Mexico": "Mexico's clean share was flat, near 23%, while total generation nearly doubled. With no change in the mix, fossil generation nearly doubled too, from 155.9 to 299.2 TWh. Mexico gained neither a cleaner mix nor less fossil power.",
  "South Africa": "South Africa's coal-heavy mix got cleaner, with clean share rising from 7% to 16%. Fossil generation peaked at 248.8 TWh in 2007 and fell back, but at 208.8 TWh in 2024 it was still above its 2000 level of 196.1 TWh.",
  "Türkiye": "Türkiye is the clearest case of the paradox. Clean generation grew five-fold and clean share rose from 25% to 46%. But total generation nearly tripled, from 124 to 341 TWh, so fossil generation still doubled, from 93.2 to 185.6 TWh.",
  "United Kingdom": "The United Kingdom is the opposite of Türkiye. Total generation fell by a quarter while clean share climbed from 25% to 65%, so fossil generation fell by almost two-thirds, from 282.1 to 99.7 TWh. The UK closed its last coal plant in 2024.",
  "United States": "The United States' clean share rose from 29% to 42%. Its fossil generation peaked at 2,988 TWh in 2007 and was about 5% below its 2000 level in 2024. That 145 TWh drop is large in absolute terms but small relative to the size of US generation."
};

function changeFrom(first, last) {
  return {
    country: last.country,
    share: last.cleanShare - first.cleanShare,
    fossil: last.fossilTwh - first.fossilTwh
  };
}

function describeMovement(change, unit) {
  const magnitude = amount(Math.abs(change));
  if (magnitude === "0.0") return "held steady";
  const verb = change < 0 ? "fell" : "rose";
  const units = unit === "TWh" || magnitude === "1.0" ? unit : `${unit}s`;
  return `${verb} by ${magnitude} ${units}`;
}

function withArticle(country) {
  return country.startsWith("United ") ? `the ${country}` : country;
}

function describeChange(point) {
  const country = withArticle(point.country);
  return `In ${country}, clean share ${describeMovement(point.share, "percentage point")} and fossil generation ${describeMovement(point.fossil, "TWh")}.`;
}

function chart(container, label) {
  const width = container.clientWidth;
  const height = 290;
  const margin = { left: 56, top: 15, right: 14, bottom: 52 };
  const right = width - margin.right;
  const bottom = height - margin.bottom;
  const svg = d3.select(container).selectAll("svg").data([null]).join("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("role", "group").attr("aria-label", label);

  svg.selectAll("*").remove();
  return { svg, width, height, margin, right, bottom };
}

function axes(frame, x, y, xLabel, yLabel, formatX) {
  const { svg, width, height, margin, right, bottom } = frame;
  const tickCount = width < 390 ? 4 : 6;

  svg.append("g").attr("class", "grid").attr("aria-hidden", "true")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(5).tickSize(margin.left - right).tickFormat(() => ""))
    .call(group => group.select(".domain").remove());

  svg.append("g").attr("class", "axis")
    .attr("transform", `translate(0,${bottom})`)
    .call(d3.axisBottom(x).ticks(tickCount).tickFormat(formatX));
  svg.append("g").attr("class", "axis")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(5));

  svg.append("text").attr("class", "axis-label").attr("text-anchor", "middle")
    .attr("x", (margin.left + right) / 2).attr("y", height - 9).text(xLabel);
  svg.append("text").attr("class", "axis-label").attr("text-anchor", "middle")
    .attr("transform", `translate(12,${(margin.top + bottom) / 2}) rotate(-90)`)
    .text(yLabel);
}

function createOverview(container, pointsByYear) {
  const label = "Scatterplot of changes in clean share and fossil generation";
  const frame = chart(container, label);
  const { svg, margin, right, bottom } = frame;
  const x = d3.scaleLinear().domain([-20, 50]).range([margin.left, right]);
  const y = d3.scaleLinear().domain([-300, 300]).range([bottom, margin.top]);

  svg.append("rect").attr("x", x(0)).attr("y", margin.top)
    .attr("width", right - x(0)).attr("height", y(0) - margin.top)
    .attr("fill", "#e6f4ee");
  axes(frame, x, y, "Change in clean share (percentage points)", "Change in fossil generation (TWh)", d3.format("d"));

  const zero = svg.append("g").attr("stroke", "#777").attr("stroke-dasharray", "3 3");
  zero.append("line").attr("x1", x(0)).attr("x2", x(0)).attr("y1", margin.top).attr("y2", bottom);
  zero.append("line").attr("x1", margin.left).attr("x2", right).attr("y1", y(0)).attr("y2", y(0));

  svg.append("text").attr("class", "quadrant-label").attr("text-anchor", "end")
    .attr("x", right - 6).attr("y", margin.top + 15).text("Cleaner mix, more fossil power");
  svg.append("text").attr("class", "quadrant-label muted").attr("text-anchor", "end")
    .attr("x", right - 6).attr("y", bottom - 8).text("Cleaner mix, less fossil power");

  const dots = svg.append("g");
  const labels = svg.append("g").attr("aria-hidden", "true");
  const detail = document.querySelector("#point-detail");

  return function updateOverview(year, selected) {
    const points = pointsByYear.get(year);
    const current = points.find(point => point.country === selected);
    detail.textContent = describeChange(current);

    const duration = reduceMotion.matches ? 0 : 250;
    const circles = dots.selectAll("circle").data(points, point => point.country)
      .join(enter => enter.append("circle")
        .attr("cx", point => x(point.share)).attr("cy", point => y(point.fossil)))
      .attr("class", "dot").attr("role", "button").attr("tabindex", 0)
      .attr("aria-label", describeChange)
      .attr("aria-pressed", point => point.country === selected)
      .attr("r", point => point.country === selected ? 7 : 5.5)
      .attr("fill", point => point.country === selected ? "var(--clean)" : "#737373")
      .attr("stroke", "white").attr("stroke-width", 1.5)
      .on("pointerenter focus", (_, point) => { detail.textContent = describeChange(point); })
      .on("pointerleave blur", () => { detail.textContent = describeChange(current); })
      .on("click", (_, point) => {
        countryInput.value = point.country;
        countryInput.dispatchEvent(new Event("change"));
      })
      .on("keydown", (event, point) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          countryInput.value = point.country;
          countryInput.dispatchEvent(new Event("change"));
        }
      });

    circles.transition().duration(duration)
      .attr("cx", point => x(point.share)).attr("cy", point => y(point.fossil));
    circles.filter(point => point.country === selected).raise();

    labels.selectAll("text").data(placeLabels(points, x, y, frame), label => label.country)
      .join(enter => enter.append("text").attr("x", label => label.x).attr("y", label => label.y))
      .attr("class", label => label.country === selected ? "dot-label selected" : "dot-label")
      .attr("text-anchor", label => label.flip ? "end" : "start")
      .text(label => label.name)
      .transition().duration(duration)
      .attr("x", label => label.x).attr("y", label => label.y);
  };
}

// Place a name beside each dot, then nudge overlapping names apart vertically.
function placeLabels(points, x, y, frame) {
  const lineHeight = 13;
  const labels = points.map(point => {
    const name = shortNames[point.country] ?? point.country;
    const width = name.length * 6.4;
    const px = x(point.share);
    const flip = px + 9 + width > frame.right;
    return {
      country: point.country, name, width, flip,
      x: flip ? px - 9 : px + 9,
      y: y(point.fossil) + 4
    };
  });
  const left = label => label.flip ? label.x - label.width : label.x;

  for (let pass = 0; pass < 40; pass += 1) {
    let moved = false;
    for (let i = 0; i < labels.length; i += 1) {
      for (let j = i + 1; j < labels.length; j += 1) {
        const a = labels[i];
        const b = labels[j];
        const overlapX = left(a) < left(b) + b.width && left(b) < left(a) + a.width;
        const gap = Math.abs(a.y - b.y);
        if (!overlapX || gap >= lineHeight) continue;
        const shift = (lineHeight - gap) / 2 + 0.5;
        const [upper, lower] = a.y <= b.y ? [a, b] : [b, a];
        upper.y -= shift;
        lower.y += shift;
        moved = true;
      }
    }
    if (!moved) break;
  }
  labels.forEach(label => {
    label.y = Math.max(frame.margin.top + 10, Math.min(frame.bottom - 4, label.y));
  });
  return labels;
}

function drawHistory(container, rows, year) {
  const record = rows.find(row => row.year === year);
  const frame = chart(container, `Electricity generation in ${record.country}`);
  const { svg, margin, right, bottom } = frame;
  const maximum = d3.max(rows, row => row.fossilTwh + row.cleanTwh);
  const x = d3.scaleLinear().domain([baseline, finalYear]).range([margin.left, right]);
  const y = d3.scaleLinear().domain([0, maximum]).nice().range([bottom, margin.top]);
  const area = d3.area().x(point => x(point.data.year))
    .y0(point => y(point[0])).y1(point => y(point[1]));

  axes(frame, x, y, "Year", "Electricity generation (TWh)", d3.format("d"));
  svg.append("g").attr("aria-hidden", "true").selectAll("path")
    .data(d3.stack().keys(["fossilTwh", "cleanTwh"])(rows)).join("path")
    .attr("fill", band => band.key === "cleanTwh" ? "var(--clean)" : "var(--fossil)")
    .attr("d", area);
  svg.append("line").attr("x1", margin.left).attr("x2", right)
    .attr("y1", y(rows[0].fossilTwh)).attr("y2", y(rows[0].fossilTwh))
    .attr("stroke", "white").attr("stroke-width", 1.5).attr("stroke-dasharray", "6 3");
  svg.append("text").attr("class", "reference-label")
    .attr("x", margin.left + 6).attr("y", y(rows[0].fossilTwh) - 5)
    .text("2000 fossil level");
  svg.append("line").attr("x1", x(year)).attr("x2", x(year)).attr("y1", margin.top).attr("y2", bottom)
    .attr("stroke", "#222").attr("stroke-width", 2).attr("stroke-dasharray", "4 3");

  document.querySelector("#history-country").textContent = record.country;
  document.querySelector("#history-detail").textContent =
    `In ${year}, clean sources generated ${amount(record.cleanTwh)} TWh (${amount(record.cleanShare)}% of total generation). Fossil sources generated ${amount(record.fossilTwh)} TWh.`;
}

// Explain the selected country and period: since total = clean + fossil,
// the change in fossil generation is the change in total minus the change in clean.
function drawStory(rows, year) {
  const first = rows[0];
  const comparison = rows[year - baseline];
  const total = row => row.cleanTwh + row.fossilTwh;
  const totalChange = total(comparison) - total(first);
  const cleanChange = comparison.cleanTwh - first.cleanTwh;
  const fossilChange = comparison.fossilTwh - first.fossilTwh;
  const cleaner = comparison.cleanShare > first.cleanShare;
  const moreFossil = fossilChange > 0;

  let verdict;
  if (cleaner && moreFossil) {
    verdict = `The mix got cleaner, but clean sources covered only ${percent(cleanChange / totalChange)} of the added generation, so fossil power still grew. This is the paradox the shaded corner of the scatterplot highlights.`;
  } else if (cleaner) {
    verdict = totalChange < 0
      ? "The mix got cleaner and total generation shrank, so fossil generation fell. Here a rising clean share did mean less fossil power."
      : "Clean sources grew faster than total generation, so fossil generation fell. Here a rising clean share did mean less fossil power.";
  } else if (moreFossil) {
    verdict = `The mix did not get cleaner: fossil generation grew ${percent(fossilChange / first.fossilTwh)}, at least as fast as total generation (${percent(totalChange / total(first))}).`;
  } else {
    verdict = "Clean share slipped, but total generation fell enough that fossil generation still declined.";
  }

  document.querySelector("#story-title").textContent =
    `What happened in ${withArticle(comparison.country)}, 2000 to ${year}`;
  document.querySelector("#story-change").textContent =
    `Total generation ${describeMovement(totalChange, "TWh")} and clean generation ${describeMovement(cleanChange, "TWh")}, so fossil generation ${describeMovement(fossilChange, "TWh")}. ${verdict}`;
  document.querySelector("#story-note").textContent = countryNotes[comparison.country] ?? "";
}

function drawBreakEven(first, comparison) {
  const total = comparison.cleanTwh + comparison.fossilTwh;
  const breakEven = 100 * (1 - first.fossilTwh / total);
  const gap = comparison.cleanShare - breakEven;
  const direction = gap < 0 ? "below" : "above";
  const difference = amount(Math.abs(gap));
  const relation = difference === "0.0"
    ? "matched the break-even share to one decimal place"
    : `was ${difference} percentage points ${direction} break-even`;

  document.querySelector("#observed-bar").style.width = `${comparison.cleanShare}%`;
  document.querySelector("#break-even-marker").style.left = `${breakEven}%`;
  document.querySelector("#observed-share").textContent = `${amount(comparison.cleanShare)}%`;
  document.querySelector("#break-even-share").textContent = `${amount(breakEven)}%`;
  document.querySelector("#break-even-country").textContent = comparison.country;
  document.querySelector("#break-even-detail").textContent =
    `In ${comparison.year}, clean share ${relation} at ${amount(total)} TWh of total generation.`;
}

function start(data) {
  const byCountry = d3.group(data, row => row.country);
  const countries = Array.from(byCountry.keys()).sort((a, b) => a.localeCompare(b, "en"));
  const pointsByYear = new Map(d3.range(baseline + 1, finalYear + 1).map(year => [
    year, countries.map(country => {
      const rows = byCountry.get(country);
      return changeFrom(rows[0], rows[year - baseline]);
    })
  ]));

  d3.select(countryInput).selectAll("option").data(countries).join("option")
    .attr("value", country => country).text(country => country);
  countryInput.value = defaultCountry;
  countryInput.disabled = false;
  yearInput.disabled = false;
  document.querySelector("#status").hidden = true;
  document.querySelector("#charts").hidden = false;

  const overview = document.querySelector("#overview");
  const history = document.querySelector("#history");
  let updateOverview = createOverview(overview, pointsByYear);
  let lastWidth = overview.clientWidth;

  function update() {
    const year = Number(yearInput.value);
    const selected = countryInput.value;
    const rows = byCountry.get(selected);
    document.querySelector("#year-value").value = year;
    updateOverview(year, selected);
    drawHistory(history, rows, year);
    drawStory(rows, year);
    drawBreakEven(rows[0], rows[year - baseline]);
  }

  yearInput.addEventListener("input", update);
  countryInput.addEventListener("change", update);
  new ResizeObserver(() => {
    if (overview.clientWidth === lastWidth) return;
    lastWidth = overview.clientWidth;
    updateOverview = createOverview(overview, pointsByYear);
    update();
  }).observe(overview);
  update();
}

d3.csv("data/electricity.csv", row => ({
  country: row.country,
  year: Number(row.year),
  cleanShare: Number(row.clean_share),
  cleanTwh: Number(row.clean_twh),
  fossilTwh: Number(row.fossil_twh)
})).then(start).catch(error => {
  document.querySelector("#status").hidden = false;
  document.querySelector("#status").textContent = "Electricity data could not load. Reload the page to try again.";
  console.error(error);
});
