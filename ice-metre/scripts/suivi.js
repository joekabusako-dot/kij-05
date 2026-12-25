const lire = (cle, defaut) => JSON.parse(localStorage.getItem(cle)) || defaut;
const fmt = (n) => Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 2 });
const zone = document.getElementById("suivi");

function afficher() {
    const execute = lire("iceMetre_execute", {});
    const prevus = {};

    // Regroupe les lignes d'un même ouvrage, déductions comprises
    lire("iceMetre_metrages", []).filter((l) => l.lot).forEach((l) => {
        const cle = [l.lot, l.ouvrage, l.unite].join(" | ");
        prevus[cle] = prevus[cle] || { ...l, total: 0 };
        prevus[cle].total += l.quantite;
    });

    const cles = Object.keys(prevus).sort();
    if (!cles.length) {
        zone.textContent = "Ajoutez d’abord des lignes dans les modules de métré.";
        return;
    }

    const table = document.createElement("table");
    table.className = "projects-table";
    const ajouter = (valeurs) => {
        const tr = table.insertRow();
        valeurs.forEach((v) => tr.insertCell().append(v));
        return tr;
    };
    ajouter(["Module", "Ouvrage", "Unité", "Prévu", "Exécuté", "Reste", "Avancement"]);

    cles.forEach((cle) => {
        const p = prevus[cle];
        const fait = execute[cle] || 0;
        const saisie = document.createElement("input");
        saisie.type = "number";
        saisie.min = "0";
        saisie.step = "any";
        saisie.value = fait;
        saisie.style.width = "90px";
        saisie.setAttribute("aria-label", "Quantité exécutée : " + p.ouvrage);
        saisie.onchange = () => {
            execute[cle] = Number(saisie.value);
            localStorage.setItem("iceMetre_execute", JSON.stringify(execute));
            afficher();
        };
        const taux = p.total > 0 ? fmt(fait / p.total * 100) + " %" : "n/a";
        ajouter([p.lot, p.ouvrage, p.unite, fmt(p.total), saisie, fmt(p.total - fait), taux]);
    });

    zone.replaceChildren(table);
}

afficher();