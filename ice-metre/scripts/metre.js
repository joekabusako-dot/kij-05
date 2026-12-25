const CLE = "iceMetre_metrages";
const form = document.getElementById("form-metre");
const zone = document.getElementById("detail");
const lire = () => JSON.parse(localStorage.getItem(CLE) || "[]");
const fmt = (n) => Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 2 });

function afficher() {
    const lignes = lire();
    const table = document.createElement("table");
    table.className = "projects-table";
    const ajouter = (valeurs) => {
        const tr = table.insertRow();
        valeurs.forEach((v) => tr.insertCell().textContent = v);
        return tr;
    };
    ajouter(["Lot", "Ouvrage", "Quantité", "Unité", ""]);

    const totaux = {};
    lignes
        .map((l, i) => ({ ...l, i }))
        .filter((l) => l.lot)
        .sort((a, b) => a.lot.localeCompare(b.lot))
        .forEach((l) => {
            const cle = l.lot + " (" + l.unite + ")";
            totaux[cle] = (totaux[cle] || 0) + l.quantite;
            const tr = ajouter([l.lot, l.ouvrage, fmt(l.quantite), l.unite]);
            const b = document.createElement("button");
            b.className = "delete";
            b.textContent = "Supprimer";
            b.onclick = () => {
                const tout = lire();
                tout.splice(l.i, 1);
                localStorage.setItem(CLE, JSON.stringify(tout));
                afficher();
            };
            tr.insertCell().appendChild(b);
        });

    Object.entries(totaux).forEach(([nom, total]) => ajouter(["Total", nom, fmt(total)]));
    zone.replaceChildren(table);
}

form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(form));
    const dims = { "m³": ["longueur", "largeur", "hauteur"], "m²": ["longueur", "largeur"], "ml": ["longueur"], "u": [] }[v.unite];
    if (dims.some((d) => v[d] === "")) {
        alert("Remplissez les dimensions nécessaires pour cette unité.");
        return;
    }
    v.quantite = dims.reduce((q, d) => q * Number(v[d]), Number(v.nombre)) * Number(v.signe);
    v.volume = v.unite === "m³" ? v.quantite : 0;
    localStorage.setItem(CLE, JSON.stringify([...lire(), v]));
    form.reset();
    afficher();
});

afficher();