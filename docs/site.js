"use strict";
{
  const NAMES = ("Hydrogen Helium Lithium Beryllium Boron Carbon Nitrogen Oxygen Fluorine Neon Sodium Magnesium Aluminium " +
    "Silicon Phosphorus Sulfur Chlorine Argon Potassium Calcium Scandium Titanium Vanadium Chromium Manganese Iron Cobalt " +
    "Nickel Copper Zinc Gallium Germanium Arsenic Selenium Bromine Krypton Rubidium Strontium Yttrium Zirconium Niobium " +
    "Molybdenum Technetium Ruthenium Rhodium Palladium Silver Cadmium Indium Tin Antimony Tellurium Iodine Xenon Caesium " +
    "Barium Lanthanum Cerium Praseodymium Neodymium Promethium Samarium Europium Gadolinium Terbium Dysprosium Holmium " +
    "Erbium Thulium Ytterbium Lutetium Hafnium Tantalum Tungsten Rhenium Osmium Iridium Platinum Gold Mercury Thallium " +
    "Lead Bismuth Polonium Astatine Radon Francium Radium Actinium Thorium Protactinium Uranium Neptunium Plutonium " +
    "Americium Curium Berkelium Californium Einsteinium Fermium Mendelevium Nobelium Lawrencium Rutherfordium Dubnium " +
    "Seaborgium Bohrium Hassium Meitnerium Darmstadtium Roentgenium Copernicium Nihonium Flerovium Moscovium Livermorium " +
    "Tennessine Oganesson").split(" ");
  const BINS = [[0, "0"], [1, "1+"], [10, "10+"], [100, "100+"], [500, "500+"], [2000, "2,000+"], [10000, "10,000+"]];
  const LISTS = {
    molecules: "Core papers that name each molecule in the title, abstract, or a source database.",
    metal: "The same count, for molecules that contain a metal atom.",
    cold: "Experimental core papers that mention a cold source: a jet, molecular beam, buffer gas, or trap.  Many abstracts name no source, so these are lower limits.",
    methods: "How experiments make, cool, or hold their molecules, from words in the title and abstract of experimental core papers.  Only about 4 in 10 name a method, so these are lower limits, and one paper can count for several.",
    atoms: "Core atomic papers on each element, in any charge state: spectroscopy, laser cooling, and precision measurement.",
    journals: "Core molecular papers.  Meeting abstracts, preprints, and e-books are left out, and name variants are merged.",
    authors: "Core molecular papers in this library.  This is not a ranking of the field: the collection was started from the publication lists of selected authors, who are therefore covered best.  Only the first six authors of each paper are counted, and name variants are merged only when clear."
  };
  const $ = id => document.getElementById(id);
  const fmt = n => n.toLocaleString("en-US");
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  // Formula with subscripts and charge, e.g. UO2+ or N2+
  const formula = f => {
    const out = el("span", "f");
    const m = f.match(/^(.*?)(\((\d*[+-])\)|[+-])?$/);
    for (const part of m[1].split(/(\d+)/)) if (part) out.append(/^\d/.test(part) ? el("sub", "", part) : part);
    if (m[2]) out.append(el("sup", "", (m[3] || m[2]).replace("-", "−")));
    return out;
  };
  const bar = (label, n, max) => {
    const li = el("li"), name = el("span", "name"), track = el("span", "track"), fill = el("i");
    name.append(label);
    fill.style.width = 100 * n / max + "%";
    track.append(fill);
    li.append(name, track, el("b", "", fmt(n)));
    return li;
  };
  const place = z => {  // [column, row], from 1; La-Lu and Ac-Lr sit below
    if (z >= 57 && z <= 71) return [z - 54, 9];
    if (z >= 89 && z <= 103) return [z - 86, 10];
    if (z <= 2) return [z === 1 ? 1 : 18, 1];
    if (z <= 18) { const i = (z - 3) % 8; return [i < 2 ? i + 1 : i + 11, z <= 10 ? 2 : 3]; }
    if (z <= 54) return [(z - 19) % 18 + 1, z <= 36 ? 4 : 5];
    if (z <= 86) return [z <= 56 ? z - 54 : z - 68, 6];
    return [z <= 88 ? z - 86 : z - 100, 7];
  };

  // Periodic table
  const cells = [], pos = NAMES.map((_, i) => place(i + 1));
  let metric = 4, current = 37;
  DATA.elements.forEach((d, i) => {
    const b = el("button", "cell");
    b.type = "button";
    b.style.gridColumn = pos[i][0];
    b.style.setProperty("--row", pos[i][1]);
    b.append(el("small", "z", i + 1), el("strong", "", d[0]), el("small", "n", NAMES[i]), el("span", "c"));
    b.addEventListener("click", () => select(i));
    cells.push(b);
    $("table").append(b);
    $("pick").append(new Option(NAMES[i] + " (" + d[0] + ")", i));
  });
  $("table").addEventListener("keydown", e => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step || !e.target.classList.contains("cell")) return;
    e.preventDefault();
    const [c, r] = pos[current];
    let best = -1, score = 1e9;
    pos.forEach(([x, y], i) => {
      const ahead = (x - c) * step[0] + (y - r) * step[1];
      const aside = Math.abs((x - c) * step[1]) + Math.abs((y - r) * step[0]);
      if (ahead > 0 && ahead + 20 * aside < score) { score = ahead + 20 * aside; best = i; }
    });
    if (best >= 0) { select(best); cells[best].focus(); }
  });
  const paint = () => DATA.elements.forEach((d, i) => {
    const n = d[metric], star = d[6] && n && metric !== 3 ? "*" : "";
    cells[i].dataset.bin = BINS.filter(b => n >= b[0]).length - 1;
    cells[i].lastChild.textContent = fmt(n) + star;
    cells[i].setAttribute("aria-label", NAMES[i] + ": " + fmt(d[1]) + " molecules, " + fmt(d[4]) + " papers");
  });
  const select = i => {
    current = i;
    cells.forEach((c, j) => { c.setAttribute("aria-pressed", j === i); c.tabIndex = j === i ? 0 : -1; });
    $("pick").value = i;
    const d = DATA.elements[i], left = el("div"), right = el("div"), facts = el("dl");
    left.append(el("h3", "", NAMES[i]));
    for (const [k, v] of [["papers in all", d[4]], ["on molecules", d[2]], ["on atoms", d[3]], ["distinct molecules", d[1]]]) {
      const row = el("div");
      row.append(el("dd", "", fmt(v)), el("dt", "", k));
      facts.append(row);
    }
    left.append(facts);
    if (d[5].length) {
      const ul = el("ul", "bars");
      d[5].forEach(([f, n]) => ul.append(bar(formula(f), n, d[5][0][1])));
      right.append(el("h4", "", "Most papers"), ul);
    } else right.append(el("p", "", "No molecules in the core papers yet."));
    $("panel").replaceChildren(left, right);
  };
  const press = (group, button) => {
    for (const b of group.querySelectorAll("button")) b.setAttribute("aria-pressed", b === button);
  };
  $("metric").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (b) { metric = +b.dataset.k; press($("metric"), b); paint(); }
  });
  $("pick").addEventListener("change", e => select(+e.target.value));
  BINS.forEach((b, i) => { const s = el("span", "", b[1]); s.dataset.bin = i; $("legend").append(s); });
  paint();
  select(current);

  // Papers per year
  const most = Math.max(...DATA.years.map(y => y[1])), base = $("readout").textContent;
  DATA.years.forEach(([y, n]) => {
    const col = el("i");
    col.style.height = 88 * n / most + "%";  // headroom for the 2010 label
    $("years").append(col);
    if (y % 20 === 0) {
      const t = el("span", "", y);
      t.style.left = 100 * (y - 1920 + 0.5) / DATA.years.length + "%";
      $("axis").append(t);
    }
  });
  const mark = el("span", "mark", "2010: first laser cooling of a molecule (SrF)");
  mark.style.right = 100 * (1 - 90.5 / DATA.years.length) + "%";
  $("years").append(mark);
  let lit = null;
  $("years").addEventListener("pointermove", e => {
    const box = $("years").getBoundingClientRect();
    const i = Math.max(0, Math.min(DATA.years.length - 1, Math.floor((e.clientX - box.left) / box.width * DATA.years.length)));
    if (lit) lit.className = "";
    lit = $("years").children[i];
    lit.className = "lit";
    $("readout").textContent = DATA.years[i][0] + ": " + fmt(DATA.years[i][1]) + " core molecular papers.";
  });
  $("years").addEventListener("pointerleave", () => { if (lit) lit.className = ""; lit = null; $("readout").textContent = base; });
  $("median").textContent = DATA.median;
  $("date").textContent = DATA.date;

  // Top 20
  const show = key => {
    const rows = DATA.lists[key], isFormula = ["molecules", "metal", "cold"].includes(key);
    const label = k => isFormula ? formula(k) : key === "atoms" ? NAMES[DATA.elements.findIndex(d => d[0] === k)] : k;
    $("listnote").textContent = LISTS[key];
    $("list").className = "bars rank" + (key === "methods" || key === "journals" || key === "authors" ? " long" : "");
    $("list").replaceChildren(...rows.map(([k, n]) => bar(label(k), n, rows[0][1])));
  };
  $("tabs").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (b) { press($("tabs"), b); show(b.dataset.l); }
  });
  show("molecules");

  // Static bar lists written in the HTML
  for (const ul of document.querySelectorAll("ul.bars[data-max]"))
    for (const li of [...ul.children]) li.replaceWith(bar(li.textContent, +li.dataset.v, +ul.dataset.max));
}
