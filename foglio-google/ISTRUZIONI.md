# Collegare le proposte a un Foglio Google

Si fa una volta sola, in circa 5 minuti. Finché non lo fai, le proposte restano sul dispositivo di chi le scrive (pagina `proposte.html`).

1. Vai su https://sheets.new e chiama il foglio `Proposte HomeGames`.
2. Menu **Estensioni > Apps Script**.
3. Cancella quello che c'è, incolla tutto il contenuto di `Code.gs` e salva.
4. In alto a destra **Esegui il deployment > Nuovo deployment**, poi l'ingranaggio > **App web**.
5. Imposta **Esegui come: Io** e **Chi può accedere: Chiunque**, poi **Esegui il deployment**.
6. Google chiede l'autorizzazione. Può comparire "Google non ha verificato questa app": è lo script che hai appena incollato tu. Scegli **Avanzate** e prosegui.
7. Copia l'**URL dell'app web** (finisce con `/exec`).
8. Incollalo in `js/config.js`: `window.HG_CONFIG = { PROPOSTE_URL: "https://script.google.com/macros/s/.../exec" };`

Per provare: scrivi una proposta in un gioco e controlla che appaia nel foglio.

**Da sapere.** L'indirizzo è visibile a chi guarda il codice del sito: chiunque potrebbe scrivere righe nel foglio, ma nessuno può leggerlo. Il foglio resta privato.

**Se cambi `Code.gs`**: Gestisci deployment > matita > Versione: Nuova versione. Così l'indirizzo resta lo stesso.

## Dare le proposte a Claude
Nel foglio: **File > Scarica > CSV**, metti il file in `proposte/` e chiedi: "Leggi le proposte nuove e implementale".
