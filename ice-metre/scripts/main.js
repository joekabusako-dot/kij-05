document.addEventListener("DOMContentLoaded", () => {
    const $ = (id) => document.getElementById(id);
    const lire = (cle, defaut = []) => JSON.parse(localStorage.getItem(cle)) || defaut;
    const sauver = (cle, v) => localStorage.setItem(cle, JSON.stringify(v));
    const fmt = (n) => Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 2 });
    const reglages = lire("iceMetre_parametres", {});
    const devise = reglages.devise || "USD";
    const ecrire = (id, v) => { if ($(id)) $(id).textContent = v; };

    // Lignes du métré (les lignes vides ou NaN sont ignorées)
    const metrages = () => lire("iceMetre_metrages")
        .map((l) => ({ ...l, lot: l.lot || "Béton", unite: l.unite || "m³", quantite: Number(l.quantite ?? l.volume) }))
        .filter((l) => l.ouvrage && Number.isFinite(l.quantite));

    const regrouper = () => {
        const g = {};
        metrages().forEach((l) => {
            const cle = [l.lot, l.ouvrage, l.unite].join(" | ");
            g[cle] = g[cle] || { ...l, quantite: 0, cle };
            g[cle].quantite += l.quantite;
        });
        return Object.values(g).sort((a, b) => a.cle.localeCompare(b.cle));
    };

    const tableau = (zone, titres, lignes) => {
        const t = document.createElement("table");
        t.className = "projects-table";
        [titres, ...lignes].forEach((valeurs) => {
            const tr = t.insertRow();
            valeurs.forEach((v) => tr.insertCell().append(v ?? ""));
        });
        zone.replaceChildren(t);
        return t;
    };

    const supprimer = (action) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "delete";
        b.textContent = "Supprimer";
        b.onclick = () => { if (confirm("Supprimer cette ligne ?")) action(); };
        return b;
    };

    const champ = (valeur) => {
        const i = document.createElement("input");
        i.type = "number";
        i.min = "0";
        i.step = "any";
        i.value = valeur;
        i.style.width = "100px";
        return i;
    };

    const soumettre = (form, action) => form.addEventListener("submit", (e) => {
        e.preventDefault();
        action(Object.fromEntries(new FormData(form)));
    });

    // Vue générale
    const projets = lire("iceMetre_projets");
    ecrire("total-projects", projets.length);
    ecrire("total-metrages", metrages().length);
    ecrire("total-devis", Object.values(lire("iceMetre_prix", {})).some((p) => p > 0) ? 1 : 0);
    ecrire("active-projects", projets.filter((p) => p.statut === "En cours").length);
    ecrire("current-year", new Date().getFullYear());
    if ($("recent-projects") && projets.length) {
        tableau($("recent-projects"), ["Projet", "Client", "Statut", "Date"],
            projets.slice(-5).reverse().map((p) => [p.nom, p.client, p.statut, p.date]));
    }

    // Gestion des projets
    if ($("form-projets")) {
        const afficher = () => {
            const liste = lire("iceMetre_projets");
            tableau($("liste"), ["Projet", "Client", "Statut", "Date", ""], liste.map((p, i) =>
                [p.nom, p.client, p.statut, p.date, supprimer(() => {
                    liste.splice(i, 1);
                    sauver("iceMetre_projets", liste);
                    afficher();
                })]));
        };
        soumettre($("form-projets"), (v) => {
            sauver("iceMetre_projets", [...lire("iceMetre_projets"), v]);
            $("form-projets").reset();
            afficher();
        });
        afficher();
    }

    // Modules de métré
    if ($("form-metre")) {
        const afficher = () => {
            const liste = metrages();
            tableau($("detail"), ["Module", "Ouvrage", "Quantité", "Unité", ""], liste.map((l, i) =>
                [l.lot, l.ouvrage, fmt(l.quantite), l.unite, supprimer(() => {
                    liste.splice(i, 1);
                    sauver("iceMetre_metrages", liste);
                    afficher();
                })]));
        };
        soumettre($("form-metre"), (v) => {
            const dims = { "m³": ["longueur", "largeur", "hauteur"], "m²": ["longueur", "largeur"], ml: ["longueur"], u: [] }[v.unite];
            if (!v.ouvrage.trim() || dims.some((d) => v[d] === "")) {
                alert("Remplissez l'ouvrage et les dimensions nécessaires.");
                return;
            }
            v.quantite = dims.reduce((q, d) => q * v[d], Number(v.nombre)) * Number(v.signe);
            sauver("iceMetre_metrages", [...metrages(), v]);
            $("form-metre").reset();
            afficher();
        });
        afficher();
    }

    // Suivi
    if ($("suivi")) {
        const fait = lire("iceMetre_execute", {});
        const afficher = () => tableau($("suivi"),
            ["Module", "Ouvrage", "Unité", "Prévu", "Exécuté", "Reste", "Avancement"],
            regrouper().map((l) => {
                const f = fait[l.cle] || 0;
                const saisie = champ(f);
                saisie.onchange = () => {
                    fait[l.cle] = Number(saisie.value);
                    sauver("iceMetre_execute", fait);
                    afficher();
                };
                return [l.lot, l.ouvrage, l.unite, fmt(l.quantite), saisie, fmt(l.quantite - f),
                l.quantite > 0 ? fmt(f / l.quantite * 100) + " %" : "n/a"];
            }));
        afficher();
    }

    // Devis : quantités du métré, on saisit seulement les prix
    if (location.pathname.endsWith("devis.html") && $("liste")) {
        const prix = lire("iceMetre_prix", {});
        const lignes = regrouper();
        const totaliser = () => ecrire("total",
            fmt(lignes.reduce((s, l) => s + l.quantite * (prix[l.cle] || 0), 0)) + " " + devise);
        const t = tableau($("liste"), ["Désignation", "Unité", "Quantité", "Prix unitaire", "Montant"],
            lignes.map((l) => [l.lot + " : " + l.ouvrage, l.unite, fmt(l.quantite),
            champ(prix[l.cle] || ""), fmt(l.quantite * (prix[l.cle] || 0))]));
        lignes.forEach((l, i) => {
            const tr = t.rows[i + 1];
            const saisie = tr.querySelector("input");
            saisie.oninput = () => {
                prix[l.cle] = Number(saisie.value);
                sauver("iceMetre_prix", prix);
                tr.cells[4].textContent = fmt(l.quantite * prix[l.cle]);
                totaliser();
            };
        });
        totaliser();
    }

    // Paramètres
    if ($("form-parametres")) {
        const form = $("form-parametres");
        Object.entries(reglages).forEach(([n, v]) => { if (form.elements[n]) form.elements[n].value = v; });
        soumettre(form, (v) => {
            sauver("iceMetre_parametres", v);
            ecrire("message", "Paramètres enregistrés.");
        });
    }

    // Bouton Menu sur téléphone
    const menu = document.querySelector(".sidebar");
    const barre = document.querySelector(".topbar");
    if (menu && barre) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "menu-toggle";
        b.textContent = "Menu";
        b.onclick = () => menu.classList.toggle("open");
        barre.prepend(b);
    }
});