
function esportaCSV() {
  if (!articoli || articoli.length === 0) {
    alert("Nessun articolo da esportare.");
    return;
  }

  let txt = "";

  articoli.forEach(function(a) {
    txt += csvCampo(a.barcode) + ";" +
           csvCampo(a.modello) + ";" +
           csvCampo(a.matricola) + ";" +
           String(a.quantita || 1) + "\r\n";
  });

  // TXT per Easyfatt: separatore ;, senza intestazione e senza BOM
  const blob = new Blob([txt], {
    type: "text/plain;charset=utf-8"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  const d = new Date();
  const nome = d.getFullYear() +
    ("0" + (d.getMonth() + 1)).slice(-2) +
    ("0" + d.getDate()).slice(-2) + "_" +
    ("0" + d.getHours()).slice(-2) +
    ("0" + d.getMinutes()).slice(-2);

  link.href = url;
  link.download = "Inventario_" + nome + ".txt";

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(function() {
    URL.revokeObjectURL(url);
  }, 1000);
}

function csvCampo(v) {
  const t = String(v ?? "");

  if (
    t.includes(";") ||
    t.includes('"') ||
    t.includes("\r") ||
    t.includes("\n")
  ) {
    return '"' + t.replaceAll('"', '""') + '"';
  }

  return t;
}
