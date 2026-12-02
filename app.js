"use strict";

/* ---------------------------------------------------------------
   État
--------------------------------------------------------------- */

let doc = null;
let sentences = [];
let idx = 0;

const state = {
  split: 50, // % de largeur du volet gauche
  fontScale: 1, // multiplicateur de taille de police
  segments: 1, // 1 | 2 | 3 | 'para'
  hiddenTrans: new Set(), // noms de traductions décochées
};

const SPLIT_MIN = 20;
const SPLIT_MAX = 80;

/* ---------------------------------------------------------------
   Parsing du markdown
--------------------------------------------------------------- */

// Retire les guillemets droits ou typographiques autour d'une valeur YAML
function cleanValue(str) {
  return (str || "")
    .trim()
    .replace(
      /^["'\u201c\u201d\u2018\u2019]+|["'\u201c\u201d\u2018\u2019]+$/g,
      "",
    )
    .trim();
}

function parse(md) {
  const result = { title: "", annotator: "", translations: [], paragraphs: [] };

  const yamlMatch = md.match(/^---\n([\s\S]*?)\n---/);
  if (yamlMatch) {
    const yaml = yamlMatch[1];
    const titleMatch = yaml.match(/title:\s*(.+)/);
    const annotatorMatch = yaml.match(/annotator:\s*(.+)/);
    if (titleMatch) result.title = cleanValue(titleMatch[1]);
    if (annotatorMatch) result.annotator = cleanValue(annotatorMatch[1]);

    const transMatches = yaml.matchAll(/-\s*name:\s*(.+)\n\s*lang:\s*(.+)/g);
    for (const m of transMatches) {
      result.translations.push({
        name: cleanValue(m[1]),
        lang: cleanValue(m[2]),
      });
    }

    md = md.replace(/^---\n[\s\S]*?\n---\n*/, "");
  }

  const paraParts = md.split(/^## /m).filter((p) => p.trim());

  for (const paraPart of paraParts) {
    const lines = paraPart.split("\n");
    const paraTitle = lines[0].trim();
    const paraContent = lines.slice(1).join("\n");

    const para = { title: paraTitle, sentences: [] };
    const sentParts = paraContent.split(/^### /m).filter((s) => s.trim());

    for (const sentPart of sentParts) {
      const sentLines = sentPart.split("\n");
      const sentId = sentLines[0].trim();
      const sentContent = sentLines.slice(1).join("\n");

      const sections = sentContent.split(/^#### /m);
      const source = sections[0].trim();
      const translations = [];

      for (let i = 1; i < sections.length; i++) {
        const secLines = sections[i].split("\n");
        const secType = secLines[0].trim().toLowerCase();
        const secContent = secLines.slice(1).join("\n");

        if (secType === "traductions" || secType === "translations") {
          const transParts = secContent
            .split(/^##### /m)
            .filter((t) => t.trim());
          for (const tp of transParts) {
            const tpLines = tp.split("\n");
            translations.push({
              name: cleanValue(tpLines[0]),
              text: tpLines.slice(1).join("\n").trim(),
            });
          }
        }
      }

      para.sentences.push({ id: sentId, paraTitle, source, translations });
    }

    result.paragraphs.push(para);
  }

  return result;
}

function flattenSentences(doc) {
  const arr = [];
  let startIdx = 0;
  for (const para of doc.paragraphs) {
    para.startIdx = startIdx;
    for (const sent of para.sentences) arr.push(sent);
    startIdx += para.sentences.length;
  }
  return arr;
}

/* ---------------------------------------------------------------
   Sélection des segments visibles
--------------------------------------------------------------- */

function currentPara() {
  let found = doc.paragraphs[0];
  for (const para of doc.paragraphs) {
    if (idx >= para.startIdx) found = para;
  }
  return found;
}

function visibleRange() {
  if (state.segments === "para") {
    const para = currentPara();
    return { start: para.startIdx, end: para.startIdx + para.sentences.length };
  }
  return { start: idx, end: Math.min(idx + state.segments, sentences.length) };
}

function visibleSentences() {
  const { start, end } = visibleRange();
  return sentences.slice(start, end);
}

/* ---------------------------------------------------------------
   Navigation
--------------------------------------------------------------- */

function prev() {
  if (state.segments === "para") {
    const i = doc.paragraphs.indexOf(currentPara());
    if (i > 0) {
      idx = doc.paragraphs[i - 1].startIdx;
      render();
    }
    return;
  }
  idx = Math.max(0, idx - state.segments);
  render();
}

function next() {
  if (state.segments === "para") {
    const i = doc.paragraphs.indexOf(currentPara());
    if (i < doc.paragraphs.length - 1) {
      idx = doc.paragraphs[i + 1].startIdx;
      render();
    }
    return;
  }
  if (idx + state.segments < sentences.length) {
    idx += state.segments;
    render();
  }
}

function goToPara(startIdx) {
  if (startIdx === "") return;
  idx = parseInt(startIdx, 10);
  render();
}

/* ---------------------------------------------------------------
   Sélecteur de paragraphe
--------------------------------------------------------------- */

function buildParaSelect() {
  const select = document.getElementById("paraSelect");
  select.innerHTML = '<option value="">— Paragraphe —</option>';
  doc.paragraphs.forEach((para) => {
    const opt = document.createElement("option");
    opt.value = para.startIdx;
    opt.textContent = para.title;
    select.appendChild(opt);
  });
}

function updateParaSelect() {
  document.getElementById("paraSelect").value = currentPara().startIdx;
}

/* ---------------------------------------------------------------
   Filtres de traductions
--------------------------------------------------------------- */

function allTranslationNames() {
  const names = [];
  const seen = new Set();
  for (const t of doc.translations || []) {
    if (!seen.has(t.name)) {
      seen.add(t.name);
      names.push(t.name);
    }
  }
  for (const sent of sentences) {
    for (const t of sent.translations) {
      if (!seen.has(t.name)) {
        seen.add(t.name);
        names.push(t.name);
      }
    }
  }
  return names;
}

function buildTransFilters() {
  const box = document.getElementById("transFilters");
  const names = allTranslationNames();
  box.innerHTML = "";

  if (!names.length) {
    box.innerHTML =
      '<span class="filters-empty">Aucune traduction dans ce document</span>';
    return;
  }

  for (const name of names) {
    const label = document.createElement("label");
    label.className = "filter-chip";

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = !state.hiddenTrans.has(name);
    cb.addEventListener("change", () => {
      if (cb.checked) state.hiddenTrans.delete(name);
      else state.hiddenTrans.add(name);
      label.classList.toggle("is-on", cb.checked);
      render();
    });

    label.classList.toggle("is-on", cb.checked);
    label.appendChild(cb);
    label.appendChild(document.createTextNode(name));
    box.appendChild(label);
  }
}

function setAllTrans(checked) {
  state.hiddenTrans = checked ? new Set() : new Set(allTranslationNames());
  buildTransFilters();
  render();
}

/* ---------------------------------------------------------------
   Rendu
--------------------------------------------------------------- */

function esc(str) {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderEmpty() {
  document.getElementById("docTitle").textContent = "Lecteur critique";
  document.getElementById("navInfo").textContent = "— / —";
  document.getElementById("paraSelect").innerHTML =
    '<option value="">— Paragraphe —</option>';
  document.getElementById("transFilters").innerHTML =
    '<span class="filters-empty">Aucun document ouvert</span>';
  document.getElementById("leftPanel").innerHTML =
    '<p class="empty-state">Ouvrez un fichier .md pour afficher le texte source.</p>';
  document.getElementById("rightPanel").innerHTML = "";
}

function renderNavInfo() {
  const { start, end } = visibleRange();
  const label = end - start > 1 ? `${start + 1}–${end}` : `${start + 1}`;
  document.getElementById("navInfo").textContent =
    `${label} / ${sentences.length}`;
}

function render() {
  const visibleSents = visibleSentences();

  // Récupérer tous les traducteurs uniques (non masqués), dans l'ordre d'apparition
  const allTranslators = [
    ...new Set(
      visibleSents
        .flatMap((s) => s.translations)
        .filter((t) => !state.hiddenTrans.has(t.name))
        .map((t) => t.name),
    ),
  ];

  let leftHtml = "";
  let rightHtml = "";

  // ── Left panel : les segments source, dans l'ordre ──
  for (const sent of visibleSents) {
    leftHtml += '<div class="segment">';
    leftHtml += `<div class="section-label">Source — ${esc(sent.paraTitle)}</div>`;
    leftHtml += `<div class="sentence-id">${esc(sent.id)}</div>`;
    leftHtml += `<div class="source-text">${esc(sent.source)}</div>`;
    leftHtml += "</div>";
  }

  // ── Right panel : groupé par traducteur ──
  for (const translatorName of allTranslators) {
    rightHtml += '<div class="translator-group">';
    rightHtml += `<div class="section-label">${esc(translatorName)}</div>`;
    rightHtml += '<div class="translations">';

    for (const sent of visibleSents) {
      const trans = sent.translations.find(
        (t) => t.name === translatorName && !state.hiddenTrans.has(t.name),
      );
      if (trans) {
        rightHtml += `<div class="translation">
    <span class="translation-id">${esc(sent.id)}</span>
    <span class="translation-text">${esc(trans.text)}</span>
  </div>`;
      }
    }

    rightHtml += "</div></div>";
  }

  document.getElementById("leftPanel").innerHTML = leftHtml;
  document.getElementById("rightPanel").innerHTML = rightHtml;
}

/* ---------------------------------------------------------------
   Chargement d'un document
--------------------------------------------------------------- */

function loadMarkdown(text) {
  doc = parse(text);
  sentences = flattenSentences(doc);
  idx = 0;
  state.hiddenTrans = new Set();
  buildParaSelect();
  buildTransFilters();
  render();
}

function loadFile(e) {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = (x) => {
    try {
      loadMarkdown(x.target.result);
    } catch (err) {
      alert("Lecture impossible : " + err.message);
    }
  };
  r.readAsText(f);
}

/* ---------------------------------------------------------------
   Séparateur redimensionnable
--------------------------------------------------------------- */

function applySplit(value) {
  state.split = Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, value));
  document.documentElement.style.setProperty("--split", state.split);
  document
    .getElementById("resizer")
    .setAttribute("aria-valuenow", String(Math.round(state.split)));
}

function bindResizer() {
  const main = document.getElementById("main");
  const resizer = document.getElementById("resizer");

  function moveTo(clientX) {
    const rect = main.getBoundingClientRect();
    applySplit(((clientX - rect.left) / rect.width) * 100);
  }

  resizer.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    resizer.setPointerCapture(e.pointerId);
    main.classList.add("is-resizing");

    const onMove = (ev) => moveTo(ev.clientX);
    const onUp = (ev) => {
      resizer.releasePointerCapture(ev.pointerId);
      main.classList.remove("is-resizing");
      resizer.removeEventListener("pointermove", onMove);
      resizer.removeEventListener("pointerup", onUp);
      resizer.removeEventListener("pointercancel", onUp);
    };

    resizer.addEventListener("pointermove", onMove);
    resizer.addEventListener("pointerup", onUp);
    resizer.addEventListener("pointercancel", onUp);
  });

  resizer.addEventListener("dblclick", () => applySplit(50));

  resizer.addEventListener("keydown", (e) => {
    const step = e.shiftKey ? 10 : 2;
    if (e.key === "ArrowLeft") {
      applySplit(state.split - step);
      e.preventDefault();
    }
    if (e.key === "ArrowRight") {
      applySplit(state.split + step);
      e.preventDefault();
    }
    if (e.key === "Home") {
      applySplit(50);
      e.preventDefault();
    }
  });

  applySplit(state.split);
}

/* ---------------------------------------------------------------
   Contrôles
--------------------------------------------------------------- */

function applyFontScale(value) {
  state.fontScale = Number(value);
  document.documentElement.style.setProperty("--font-scale", state.fontScale);
  document.getElementById("fontOut").textContent =
    `${Math.round(state.fontScale * 100)} %`;
}

function bindControls() {
  document.getElementById("btnPrev").addEventListener("click", prev);
  document.getElementById("btnNext").addEventListener("click", next);
  document
    .getElementById("paraSelect")
    .addEventListener("change", (e) => goToPara(e.target.value));

  document
    .getElementById("btnOpen")
    .addEventListener("click", () =>
      document.getElementById("fileInput").click(),
    );
  document.getElementById("fileInput").addEventListener("change", loadFile);

  const fontRange = document.getElementById("fontRange");
  fontRange.addEventListener("input", (e) => applyFontScale(e.target.value));
  applyFontScale(fontRange.value);

  document.getElementById("segmentSelect").addEventListener("change", (e) => {
    const v = e.target.value;
    state.segments = v === "para" ? "para" : parseInt(v, 10);
    render();
  });

  document
    .getElementById("btnAllTrans")
    .addEventListener("click", () => setAllTrans(true));
  document
    .getElementById("btnNoneTrans")
    .addEventListener("click", () => setAllTrans(false));

  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input, select, textarea, .resizer")) return;
    if (e.key === "ArrowLeft") prev();
    if (e.key === "ArrowRight") next();
  });
}

/* ---------------------------------------------------------------
   Démarrage
--------------------------------------------------------------- */

bindControls();
bindResizer();
renderEmpty();
