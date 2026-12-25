const NOMS = {
    L: "Longueur (m)", l: "Largeur (m)", h: "Hauteur ou épaisseur (m)", S: "Surface (m²)",
    f: "Coefficient de foisonnement", V: "Volume des ouvrages enterrés (m³)", r: "Ratio d'acier (kg/m³)",
    o: "Ouvertures à déduire (m²)", n: "Nombre de marches", g: "Giron (m)", c: "Hauteur de marche (m)",
    P: "Portée avec débords (m)", p: "Pente (%)", k: "Recouvrement et pertes (%)",
    e: "Espacement des pannes (m)", d: "Espacement des fermes (m)", t: "Largeur des portes (m)"
};

const beton = (volume, coffrage) => [
    ["Béton", "m³", volume], ["Coffrage", "m²", coffrage], ["Acier", "kg", (v) => volume(v) * v.r]];
const rampant = (v) => v.P / 2 * Math.sqrt(1 + (v.p / 100) ** 2);

const CATALOGUE = {
    "1. Terrassement": {
        "Décapage": ["L,l", [["Décapage", "m²", v => v.L * v.l]]],
        "Fouille": ["L,l,h,f=1.25", [["Déblai", "m³", v => v.L * v.l * v.h], ["Évacuation foisonnée", "m³", v => v.L * v.l * v.h * v.f]]],
        "Remblai": ["L,l,h,V=0", [["Remblai", "m³", v => v.L * v.l * v.h - v.V]]]
    },
    "2. Fondations": {
        "Béton de propreté": ["L,l,h=0.05", [["Béton", "m³", v => v.L * v.l * v.h]]],
        "Semelle": ["L,l,h,r=50", beton(v => v.L * v.l * v.h, v => 2 * (v.L + v.l) * v.h)],
        "Maçonnerie de moellons": ["L,l,h", [["Moellons", "m³", v => v.L * v.l * v.h]]],
        "Longrine": ["L,l,h,r=90", beton(v => v.L * v.l * v.h, v => 2 * v.h * v.L)]
    },
    "3. Béton armé": {
        "Poteau": ["L,l,h,r=120", beton(v => v.L * v.l * v.h, v => 2 * (v.L + v.l) * v.h)],
        "Poutre": ["L,l,h,r=110", beton(v => v.L * v.l * v.h, v => (v.l + 2 * v.h) * v.L)],
        "Chaînage": ["L,l,h,r=80", beton(v => v.L * v.l * v.h, v => 2 * v.h * v.L)],
        "Dalle": ["L,l,h,r=90", beton(v => v.L * v.l * v.h, v => v.L * v.l + 2 * (v.L + v.l) * v.h)],
        "Escalier": ["n,g,c,l,h,r=90", beton(
            v => v.l * v.n * (Math.hypot(v.g, v.c) * v.h + v.g * v.c / 2),
            v => v.l * v.n * (Math.hypot(v.g, v.c) + v.c))]
    },
    "4. Maçonnerie et finitions": {
        "Mur en blocs 40×20": ["L,h,o=0", [["Maçonnerie", "m²", v => v.L * v.h - v.o],
        ["Blocs (hors pertes)", "u", v => (v.L * v.h - v.o) * 12.5],
        ["Enduit 2 faces", "m²", v => 2 * (v.L * v.h - v.o)], ["Peinture 2 faces", "m²", v => 2 * (v.L * v.h - v.o)]]],
        "Sol": ["L,l,t=0.9", [["Chape", "m²", v => v.L * v.l], ["Carrelage (+10 %)", "m²", v => v.L * v.l * 1.1],
        ["Plinthes", "ml", v => 2 * (v.L + v.l) - v.t]]],
        "Plafond": ["S", [["Plafond", "m²", v => v.S]]],
        "Porte": ["", [["Porte", "u", () => 1]]],
        "Fenêtre": ["", [["Fenêtre", "u", () => 1]]]
    },
    "5. Charpente et toiture (2 pans)": {
        "Toiture": ["L,P,p=30,k=15,e=1,d=3", [
            ["Fermes", "u", v => Math.ceil(v.L / v.d) + 1],
            ["Pannes", "ml", v => 2 * (Math.ceil(rampant(v) / v.e) + 1) * v.L],
            ["Tôles", "m²", v => 2 * v.L * rampant(v) * (1 + v.k / 100)],
            ["Faîtière (hors recouvrement)", "ml", v => v.L],
            ["Planches de rive", "ml", v => 2 * v.L + 4 * rampant(v)]]]
    }
};

const form = document.getElementById("form-ouvrage");
const zone = document.getElementById("detail-ouvrages");
const lire = () => JSON.parse(localStorage.getItem("iceMetre_metrages")) || [];
const sauver = (v) => localStorage.setItem("iceMetre_metrages", JSON.stringify(v));

form.innerHTML = `<label>Lot<select name="lot"></select></label>
    <label>Type d'ouvrage<select name="type"></select></label>
    <label>Repère (ex. S1, axe A)<input name="repere" required></label>
    <label>Nombre<input name="N" type="number" min="1" value="1" required></label>
    <div id="champs" class="form-grid" style="grid-column:1/-1"></div>
    <button class="primary-button">Calculer et ajouter</button>`;
const { lot, type } = form.elements;
const options = (select, liste) => select.replaceChildren(...liste.map((x) => new Option(x)));

function champs() {
    const spec = CATALOGUE[lot.value][type.value][0];
    document.getElementById("champs").innerHTML = spec.split(",").filter(Boolean).map((s) => {
        const [cle, defaut = ""] = s.split("=");
        return `<label>${NOMS[cle]}<input name="${cle}" type="number" min="0" step="any" value="${defaut}" required></label>`;
    }).join("");
}

function afficher() {
    const table = document.createElement("table");
    table.className = "projects-table";
    const ajouter = (valeurs) => {
        const tr = table.insertRow();
        valeurs.forEach((x) => tr.insertCell().append(x));
    };
    ajouter(["Lot", "Ouvrage", "Quantité", "Unité", ""]);
    lire().forEach((m, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "delete";
        b.textContent = "Supprimer";
        b.onclick = () => { const tout = lire(); tout.splice(i, 1); sauver(tout); afficher(); };
        ajouter([m.lot || "", m.ouvrage || "", Number(m.quantite || 0).toLocaleString("fr-FR"), m.unite || "", b]);
    });
    zone.replaceChildren(table);
}

options(lot, Object.keys(CATALOGUE));
const types = () => { options(type, Object.keys(CATALOGUE[lot.value])); champs(); };
lot.onchange = types;
type.onchange = champs;
types();
afficher();

form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = Object.fromEntries([...new FormData(form)].map(([c, x]) => [c, Number(x)]));
    const repere = form.elements.repere.value.trim();
    const lignes = CATALOGUE[lot.value][type.value][1].map(([poste, unite, calcul]) => {
        const q = calcul(v) * v.N;
        return {
            lot: lot.value, ouvrage: `${type.value} ${repere} : ${poste}`, unite,
            quantite: unite === "u" ? Math.ceil(q - 1e-9) : Math.round(q * 1000) / 1000
        };
    });
    if (!repere || lignes.some((l) => !Number.isFinite(l.quantite) || l.quantite < 0)) {
        alert("Vérifiez le repère, les dimensions et les déductions.");
        return;
    }
    sauver([...lire(), ...lignes.filter((l) => l.quantite > 0)]);
    form.elements.repere.value = "";
    afficher();
});