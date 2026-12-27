/* Riceve le proposte di HomeGames e le aggiunge al foglio "Proposte".
   Va incollato in Estensioni > Apps Script del Foglio Google (vedi ISTRUZIONI.md). */
const COLONNE = ["quando", "gioco", "tipo", "testo", "nome", "id", "stato"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const p = JSON.parse(e.postData.contents);
    const testo = pulisci(p.testo, 2000);
    if (!testo) return rispondi({ ok: false, errore: "testo mancante" });
    const file = SpreadsheetApp.getActiveSpreadsheet();
    let f = file.getSheetByName("Proposte");
    if (!f) { f = file.insertSheet("Proposte"); f.appendRow(COLONNE); f.setFrozenRows(1); }
    const id = pulisci(p.id, 40), n = f.getLastRow();
    // stessa proposta rimandata dopo un problema di rete: non la scrive due volte
    if (id && n > 1 && f.getRange(2, 6, n - 1, 1).getValues().some(r => String(r[0]) === id)) return rispondi({ ok: true });
    f.appendRow([new Date(), pulisci(p.gioco, 40), pulisci(p.tipo, 40), testo, pulisci(p.nome, 60), id, "nuova"]);
    return rispondi({ ok: true });
  } catch (err) {
    return rispondi({ ok: false, errore: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// l'apostrofo impedisce che un testo che inizia con = + - @ diventi una formula
function pulisci(v, max) {
  const t = String(v == null ? "" : v).trim().slice(0, max);
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}

function rispondi(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
