const lire = (cle, defaut) => JSON.parse(localStorage.getItem(cle)) || defaut;
const devise = lire("iceMetre_parametres", {}).devise || "USD";
const fmt = (n) => Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 2 });

function afficher() {
    const zone = document.getElementById("liste");
    const prix = lire("iceMetre_prix", {});
    const metre = {};

    lire("iceMetre_metrages", []).forEach((l) => {
        const lot = l.lot || "Béton";
        const unite = l.unite || "m³";
        const cle = [lot, l.ouvrage, unite].join(" | ");
        metre[cle] = metre[cle] || { nom: lot + " : " + l.ouvrage, unite, quantite: 0 };
        metre[cle].quantite += Number(l.quantite ?? l.volume ?? 0);
    });

    const cles = Object.keys(metre).sort();
    if (!cles.length) {
        zone.textContent = "Aucun métré trouvé. Ajoutez une ligne dans les modules de métré.";
        return;
    }

    const table = document.createElement("table");
    table.className = "projects-table";
    const ajouter = (valeurs) => {
        const tr = table.insertRow();
        valeurs.forEach((v) => tr.insertCell().append(v));
        return tr;
    };
    ajouter(["Désignation", "Unité", "Quantité", "Prix unitaire (" + devise + ")", "Montant (" + devise + ")"]);

    const totaliser = () => {
        const total = cles.reduce((s, c) => s + metre[c].quantite * (prix[c] || 0), 0);
        document.getElementById("total").textContent = fmt(total) + " " + devise;
    };

    cles.forEach((cle) => {
        const m = metre[cle];
        const saisie = document.createElement("input");
        saisie.type = "number";
        saisie.min = "0";
        saisie.step = "any";
        saisie.value = prix[cle] || "";
        saisie.style.width = "100px";
        const tr = ajouter([m.nom, m.unite, fmt(m.quantite), saisie, fmt(m.quantite * (prix[cle] || 0))]);
        saisie.oninput = () => {
            prix[cle] = Number(saisie.value);
            localStorage.setItem("iceMetre_prix", JSON.stringify(prix));
            tr.cells[4].textContent = fmt(m.quantite * prix[cle]);
            totaliser();
        };
    });

    zone.replaceChildren(table);
    totaliser();
}

afficher();