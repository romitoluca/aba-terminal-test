/* ABA TERMINAL - SCANNER v1.3
   Modalita separate:
   - QR prodotto (RT-30 / RT-40V2)
   - barcode lineare matricola
*/

let scanner = null;
let scannerAttivo = false;
let elaborazioneInCorso = false;
let modalitaScanner = "prodotto";

// COLLEGAMENTO PULSANTI
 document.addEventListener("DOMContentLoaded", function () {
    const btnProdotto = document.getElementById("btnScanner");
    const btnMatricola = document.getElementById("btnScannerMatricola");

    if (btnProdotto) {
        btnProdotto.addEventListener("click", function () {
            if (scannerAttivo) {
                fermaScanner();
            } else {
                avviaScanner("prodotto");
            }
        });
    }

    if (btnMatricola) {
        btnMatricola.addEventListener("click", function () {
            if (scannerAttivo) {
                fermaScanner();
            } else {
                avviaScanner("matricola");
            }
        });
    }
});

// AVVIO FOTOCAMERA
function avviaScanner(modo) {
    const reader = document.getElementById("reader");
    const btnProdotto = document.getElementById("btnScanner");
    const btnMatricola = document.getElementById("btnScannerMatricola");

    if (!reader) return;

    if (typeof Html5Qrcode === "undefined") {
        alert("Libreria scanner non disponibile.");
        return;
    }

    modalitaScanner = modo || "prodotto";
    reader.style.display = "block";
    reader.innerHTML = "";
    elaborazioneInCorso = false;

    if (btnProdotto) btnProdotto.textContent = modalitaScanner === "prodotto" ? "⏹ CHIUDI SCANNER" : "📷 SCANSIONA QR PRODOTTO";
    if (btnMatricola) btnMatricola.textContent = modalitaScanner === "matricola" ? "⏹ CHIUDI SCANNER" : "📷 SCANSIONA MATRICOLA";

    // Per il QR prodotto analizziamo solo QR_CODE: evita di provare
    // tutti i formati lineari e rende più rapido il riconoscimento RT-30.
    // Per la matricola analizziamo solo barcode lineari.
    const formati = modalitaScanner === "prodotto"
        ? [Html5QrcodeSupportedFormats.QR_CODE]
        : [
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.CODE_39,
            Html5QrcodeSupportedFormats.CODE_93,
            Html5QrcodeSupportedFormats.CODABAR,
            Html5QrcodeSupportedFormats.ITF,
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E
        ];

    scanner = new Html5Qrcode("reader", {
        formatsToSupport: formati,
        verbose: false
    });
    scannerAttivo = true;

    const configurazione = {
        fps: modalitaScanner === "prodotto" ? 20 : 15,
        qrbox: modalitaScanner === "prodotto"
            ? { width: 250, height: 250 }
            : { width: 320, height: 120 },
        disableFlip: true
    };

    scanner.start(
        { facingMode: "environment" },
        configurazione,
        function (testo) {
            acquisizioneRiuscita(testo);
        },
        function () {
            // Nessuna azione durante la ricerca.
        }
    ).catch(function (errore) {
        scannerAttivo = false;
        scanner = null;
        reader.style.display = "none";
        ripristinaPulsanti();
        alert("Impossibile aprire la fotocamera.\n\n" + errore);
    });
}

// GESTIONE LETTURA RIUSCITA
function acquisizioneRiuscita(testo) {
    if (!scannerAttivo || elaborazioneInCorso) return;
    elaborazioneInCorso = true;

    if (modalitaScanner === "matricola") {
        // In questa modalità si aggiorna SOLO la matricola.
        const campoMatricola = document.getElementById("matricola");
        const valore = String(testo || "").trim();

        if (campoMatricola && valore) {
            campoMatricola.value = valore;
            campoMatricola.focus();
        }

        vibra();
        fermaScanner();
        return;
    }

    const dati = interpretaCodice(testo);
    const campoBarcode = document.getElementById("barcode");
    const campoModello = document.getElementById("modello");
    const campoMatricola = document.getElementById("matricola");

    if (campoBarcode) campoBarcode.value = dati.barcode || "";
    if (campoModello) campoModello.value = dati.modello || "";
    if (campoMatricola) campoMatricola.value = dati.matricola || "";

    vibra();
    fermaScanner();
}

// INTERPRETAZIONE QR PRODOTTO
function interpretaCodice(testo) {
    const originale = String(testo || "").trim();
    const risultato = {
        tipo: "barcode",
        barcode: originale,
        modello: "",
        matricola: ""
    };

    if (!originale) return risultato;

    // RT-30: es. "RT-30 NERA 3CEAM110626 9911041"
    const rt30 = originale.match(
        /^(RT-30\s+.+?)\s+([A-Z0-9]{6,})\s+(\d{5,})$/i
    );

    if (rt30) {
        risultato.tipo = "qr-rt30";
        risultato.modello = rt30[1].trim();
        risultato.matricola = rt30[2].trim();
        risultato.barcode = rt30[3].trim();
        return risultato;
    }

    // RT-40V2: estrazione regex, perché alcuni QR sono JSON malformati.
    const modello = estraiCampo(originale, "mod");
    const matricola = estraiCampo(originale, "matr");
    const codice = estraiCampo(originale, "code");

    if (modello || matricola || codice) {
        risultato.tipo = "qr-rt40";
        risultato.modello = modello;
        risultato.matricola = matricola;
        risultato.barcode = codice;
        return risultato;
    }

    return risultato;
}

function estraiCampo(testo, nomeCampo) {
    const chiave = nomeCampo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp('"' + chiave + '"\\s*:\\s*"([^"]*)"', "i");
    const corrispondenza = testo.match(regex);
    return corrispondenza ? corrispondenza[1].trim() : "";
}

function vibra() {
    try {
        if ("vibrate" in navigator) navigator.vibrate([100, 50, 100]);
    } catch (errore) {
        // Vibrazione non disponibile.
    }
}

// ARRESTO SCANNER
function fermaScanner() {
    const reader = document.getElementById("reader");
    scannerAttivo = false;

    if (!scanner) {
        if (reader) {
            reader.innerHTML = "";
            reader.style.display = "none";
        }
        ripristinaPulsanti();
        return;
    }

    const scannerDaFermare = scanner;
    scanner = null;

    scannerDaFermare.stop()
        .catch(function () {
            // Scanner già fermato.
        })
        .finally(function () {
            try {
                scannerDaFermare.clear();
            } catch (errore) {
                // Nessuna azione necessaria.
            }

            if (reader) {
                reader.innerHTML = "";
                reader.style.display = "none";
            }
            ripristinaPulsanti();
        });
}

function ripristinaPulsanti() {
    const btnProdotto = document.getElementById("btnScanner");
    const btnMatricola = document.getElementById("btnScannerMatricola");
    if (btnProdotto) btnProdotto.textContent = "📷 SCANSIONA QR PRODOTTO";
    if (btnMatricola) btnMatricola.textContent = "📷 SCANSIONA MATRICOLA";
}
