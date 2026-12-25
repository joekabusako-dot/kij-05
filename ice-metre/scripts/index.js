// ICE-METRE : tableau de bord
// Données lues dans localStorage sous les clés :
//   iceMetre_projets, iceMetre_metrages, iceMetre_devis (tableaux JSON)
// Un projet : { nom, client, statut: "En cours" | "Terminé" | ..., date: "2026-12-25" }

document.addEventListener("DOMContentLoaded", () => {
    const lire = (cle) => {
        try {
            const donnees = JSON.parse(localStorage.getItem(cle));
            return Array.isArray(donnees) ? donnees : [];
        } catch {
            return [];
        }
    };

    const ecrire = (id, valeur) => {
        const el = document.getElementById(id);
        if (el) el.textContent = valeur;
    };

    function afficherProjetsRecents(projets) {
        const zone = document.getElementById("recent-projects");
        if (!zone || projets.length === 0) return;

        const table = document.createElement("table");
        table.className = "projects-table";
        const entete = table.createTHead().insertRow();
        ["Projet", "Client", "Statut", "Date"].forEach((titre) => {
            const th = document.createElement("th");
            th.textContent = titre;
            entete.appendChild(th);
        });

        const corps = table.createTBody();
        [...projets]
            .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
            .slice(0, 5)
            .forEach((p) => {
                const ligne = corps.insertRow();
                ligne.insertCell().textContent = p.nom || "Sans nom";
                ligne.insertCell().textContent = p.client || "Non renseigné";
                const badge = document.createElement("span");
                badge.className = "badge";
                badge.textContent = p.statut || "En cours";
                ligne.insertCell().appendChild(badge);
                const date = new Date(p.date);
                ligne.insertCell().textContent = isNaN(date) ? "" : date.toLocaleDateString("fr-FR");
            });

        zone.replaceChildren(table);
    }

    function actualiser() {
        const projets = lire("iceMetre_projets");
        ecrire("total-projects", projets.length);
        ecrire("total-metrages", lire("iceMetre_metrages").length);
        ecrire("total-devis", lire("iceMetre_devis").length);
        ecrire("active-projects", projets.filter((p) => (p.statut || "En cours") === "En cours").length);
        afficherProjetsRecents(projets);
    }

    // Menu mobile (le bouton est créé ici, sans modifier le HTML)
    const menu = document.querySelector(".sidebar");
    const barre = document.querySelector(".topbar");
    if (menu && barre) {
        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.className = "menu-toggle";
        bouton.textContent = "Menu";
        bouton.setAttribute("aria-expanded", "false");
        barre.prepend(bouton);

        const basculer = (ouvert) => {
            menu.classList.toggle("open", ouvert);
            bouton.setAttribute("aria-expanded", String(ouvert));
        };

        bouton.addEventListener("click", (e) => {
            e.stopPropagation();
            basculer(!menu.classList.contains("open"));
        });
        document.addEventListener("click", (e) => {
            if (!menu.contains(e.target)) basculer(false);
        });
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") basculer(false);
        });
    }

    ecrire("current-year", new Date().getFullYear());
    actualiser();
    // Mise à jour si les données changent dans un autre onglet
    window.addEventListener("storage", actualiser);
});
