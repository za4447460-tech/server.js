const express = require('express');
const mysql = require('mysql');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// =======================
// CONNEXION MYSQL
// =======================
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "butget.app"
});

db.connect(err => {
    if (err) {
        console.error("Erreur connexion DB :", err.message);
    } else {
        console.log("Connecté à MySQL ✅");
    }
});

// =======================
// ROUTES UTILISATEUR
// =======================

// Inscription
app.post('/utilisateur', (req, res) => {
    const { nom, prenom, filiere, niveau, email, mot_de_passe } = req.body;
    const sql = "INSERT INTO users (nom, prenom, filiere, niveau, email, mot_de_passe) VALUES (?, ?, ?, ?, ?, ?)";
    db.query(sql, [nom, prenom, filiere, niveau, email, mot_de_passe], (err, result) => {
        if (err) return res.json({ success: false, message: err.message });
        res.json({ success: true, message: "Compte créé avec succès" });
    });
});

// Connexion
app.post('/login', (req, res) => {
    const { email, mot_de_passe } = req.body;
    const sql = "SELECT * FROM users WHERE email = ? AND mot_de_passe = ?";
    db.query(sql, [email, mot_de_passe], (err, result) => {
        if (err) return res.json({ success: false, message: "Erreur serveur" });
        if (result.length > 0) {
            res.json({ success: true, user: result[0] });
        } else {
            res.json({ success: false, message: "Email ou mot de passe incorrect" });
        }
    });
});

// =======================
// ROUTES DEPENSES
// =======================

// Ajouter une dépense
app.post('/depense', (req, res) => {
    const { utilisateur_id, categorie, montant } = req.body;
    const sql = "INSERT INTO depenses_hebdo (utilisateur_id, categorie, montant) VALUES (?, ?, ?)";
    db.query(sql, [utilisateur_id, categorie, montant], (err, result) => {
        if (err) return res.json({ success: false, message: err.message });
        res.json({ success: true, message: "Dépense ajoutée" });
    });
});

// Voir toutes les dépenses d'un utilisateur
app.get('/depenses/:id', (req, res) => {
    const utilisateur_id = req.params.id;
    const sql = "SELECT * FROM depenses_hebdo WHERE utilisateur_id = ? ORDER BY id DESC";
    db.query(sql, [utilisateur_id], (err, result) => {
        if (err) return res.json({ success: false, message: err.message });
        res.json(result);
    });
});

// Supprimer une dépense
app.delete('/depense/:id', (req, res) => {
    const id = req.params.id;
    const sql = "DELETE FROM depenses_hebdo WHERE id = ?";
    db.query(sql, [id], (err, result) => {
        if (err) return res.json({ success: false, message: err.message });
        res.json({ success: true, message: "Dépense supprimée" });
    });
});

// =======================
// ROUTES DEFIS
// =======================

// Créer un défi
app.post('/defi', (req, res) => {
    const { utilisateur_id, budget } = req.body;
    // Supprimer l'ancien défi d'abord
    db.query("DELETE FROM defis WHERE utilisateur_id = ?", [utilisateur_id], () => {
        const sql = "INSERT INTO defis (utilisateur_id, budget) VALUES (?, ?)";
        db.query(sql, [utilisateur_id, budget], (err, result) => {
            if (err) return res.json({ success: false, message: err.message });
            res.json({ success: true, message: "Défi créé" });
        });
    });
});

// Vérifier le défi d'un utilisateur
app.get('/defi/:id', (req, res) => {
    const utilisateur_id = req.params.id;
    const sql = `
        SELECT d.*, 
        COALESCE((SELECT SUM(montant) FROM depenses_hebdo WHERE utilisateur_id = ?), 0) AS total_depense
        FROM defis d WHERE d.utilisateur_id = ?
    `;
    db.query(sql, [utilisateur_id, utilisateur_id], (err, result) => {
        if (err) return res.json({ success: false, message: err.message });
        if (result.length > 0) {
            let defi = result[0];
            defi.statut = parseFloat(defi.total_depense) <= parseFloat(defi.budget) ? "réussi" : "échoué";
            res.json(defi);
        } else {
            res.json({ success: false, message: "Aucun défi trouvé" });
        }
    });
});

// =======================
// STATISTIQUES
// =======================

// Total dépenses d'un utilisateur
app.get('/total/:id', (req, res) => {
    const utilisateur_id = req.params.id;
    const sql = "SELECT COALESCE(SUM(montant), 0) AS total FROM depenses_hebdo WHERE utilisateur_id = ?";
    db.query(sql, [utilisateur_id], (err, result) => {
        if (err) return res.json({ success: false, message: err.message });
        res.json(result[0]);
    });
});

// =======================
// PAGE D'ACCUEIL API
// =======================
app.get('/', (req, res) => {
    res.json({ message: "API BudgetApp fonctionne ✅", version: "1.0" });
});

// =======================
// LANCER SERVEUR
// =======================
app.listen(3000, () => {
    console.log("Serveur lancé sur http://localhost:3000 🚀");
});