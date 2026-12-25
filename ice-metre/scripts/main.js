document.addEventListener("DOMContentLoaded", () => {
    const lire = (cle, defaut = []) => {
        try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch { return defaut; }
    };
    const sauver = (cle, v) => localStorage.setItem(cle, JSON.stringify(v));
    const reglages = lire("iceMetre_parametres", {});
    const fmt = (n) => Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 2 });
    const argent = (n) => `${fmt(n)} ${reglages.devise || "USD"}`;

    const page = location.pathname.split("/").pop();
    const type = page.startsWith("projets") ? "projets"
        : page.startsWith("devis") ? "devis"
            : page.startsWith("parametres") ? "parametres" : "metrages";
    const cle = "iceMetre_" + type;

    const colonnes = {
        projets: [["Projet", p => p.nom], ["Client", p => p.client], ["Statut", p => p.statut], ["Date", p => p.date]],
        metrages: [["Ouvrage", m => m.ouvrage], ["Dimensions (m)", m => `${m.longueur} × ${m.largeur} × ${m.hauteur}`], ["Nombre", m => m.nombre], ["Volume (m³)", m => fmt(m.volume)]],
        devis: [["Désignation", d => d.designation], ["Unité", d => d.unite], ["Quantité", d => fmt(d.quantite)], ["Prix unitaire", d => argent(d.prix)], ["Montant", d => argent(d.quantite * d.prix)]]
    }[type];

    function afficher() {
        const zone = document.getElementById("liste");
        if (!zone) return;
        const donnees = lire(cle);
        const total = document.getElementById("total");
        if (total) {
            total.textContent = type === "devis"
                ? argent(donnees.reduce((s, d) => s + d.quantite * d.prix, 0))
                : fmt(donnees.reduce((s, m) => s + Number(m.volume || 0), 0)) + " m³";
        }
        if (!donnees.length) { zone.textContent = "Rien d’enregistré pour le moment."; return; }

        const table = document.createElement("table");
        table.className = "projects-table";
        const tete = table.createTHead().insertRow();
        colonnes.forEach(([titre]) => tete.insertCell().textContent = titre);
        tete.insertCell();
        const corps = table.createTBody();
        donnees.forEach((element, i) => {
            const ligne = corps.insertRow();
            colonnes.forEach(([, valeur]) => ligne.insertCell().textContent = valeur(element));
            const b = document.createElement("button");
            b.className = "delete";
            b.textContent = "Supprimer";
            b.onclick = () => {
                if (!confirm("Supprimer cette ligne ?")) return;
                donnees.splice(i, 1);
                sauver(cle, donnees);
                afficher();
            };
            ligne.insertCell().appendChild(b);
        });
        zone.replaceChildren(table);
    }

    const form = document.querySelector("form");
    if (form) {
        if (type === "parametres") {
            Object.entries(reglages).forEach(([n, v]) => { if (form.elements[n]) form.elements[n].value = v; });
        }
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const v = Object.fromEntries(new FormData(form));
            if (type === "parametres") {
                sauver(cle, v);
                document.getElementById("message").textContent = "Paramètres enregistrés.";
                return;
            }
            if (type === "metrages") v.volume = v.longueur * v.largeur * v.hauteur * v.nombre;
            sauver(cle, [...lire(cle), v]);
            form.reset();
            afficher();
        });
    }
    afficher();
});