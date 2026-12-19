# Ma vie à Lomé (togo-story)

**Ma vie à Lomé** est un jeu de vie en monde ouvert 3D, jouable dans le navigateur, seul ou à plusieurs. Tu choisis un quartier de départ (Bè, Tokoin ou Agoè), tu te déplaces dans la ville, tu marches ou tu prends un zém, tu discutes avec les autres joueurs et tu aménages ta chambre.

Les rues viennent d'OpenStreetMap (© les contributeurs, ODbL). Les textes, les formes et l'interface sont originaux.

## Fonctionnalités

- Monde ouvert 3D de Lomé construit à partir des rues OpenStreetMap (`public/lome-map.json`).
- Déplacement à pied ou en zém, sans coupure entre les quartiers.
- Comptes joueurs (pseudo, mot de passe haché avec scrypt) et choix du quartier.
- Multijoueur : les autres joueurs apparaissent dans la rue et bougent en direct.
- Causer sur trois canaux : Ici (près de toi), Quartier, Ville.
- GPS qui trace une ligne vers des lieux (Grand Marché, plage, port…).
- Barre du bas : **Rue**, **Maison**, **Carte**, **Téléphone**.
- Maison : ta chambre, avec le bouton Meubler.
- Carte de Lomé avec les noms des quartiers et la lagune.
- Téléphone : messages, GPS, étal, vote du chef de quartier, plage.
- Quêtes, dialogues et petits boulots dans la ville.

## Stack

- Client : React 19, TypeScript, Three.js, Vite.
- Serveur multijoueur : Node.js avec WebSocket (`ws`), comptes stockés dans `data/lome.json` (non versionné).
- Polices : Fraunces et Nunito.

## Installation et lancement

Il faut **Node.js 22** ou plus récent (`node -v`).

```bash
npm install
npm run dev
```

- le jeu : http://localhost:5173
- le serveur (comptes, positions, causerie) : http://localhost:8787

Sous Windows, ces commandes fonctionnent dans PowerShell ou l'invite de commandes. Ouvre le jeu, crée un compte (pseudo, mot de passe, case 18 ans, quartier). Un deuxième navigateur avec un autre pseudo apparaît dans la rue.

Autres commandes : `npm run server` (serveur seul), `npm run build`, `npm run preview`, `npm run simcheck`.

| Variable | Rôle | Défaut |
| --- | --- | --- |
| `PORT` | Port du serveur | `8787` |
| `DATA_FILE` | Fichier des comptes | `data/lome.json` |
| `CORS_ORIGIN` | Origine autorisée | `*` |
| `VITE_API_URL` | Adresse du serveur vue par le client | `http://localhost:8787` |

## Roadmap

### Déjà fait
- [x] Prototype jouable « Ma vie à Lomé » (carte, métiers, loyer, relations, sauvegarde locale).
- [x] Monde ouvert 3D de Lomé à partir d'OpenStreetMap, avec quêtes, dialogues et petits boulots.
- [x] Comptes, joueurs en ligne, causerie et interface Rue / Maison / Carte / Téléphone.
- [x] Lancement du client et du serveur en une commande, sous Windows comme sous Linux.

### Prochaines étapes
- [ ] Mariage joué à plusieurs au monument.
- [ ] Enfants et vie de famille.
- [ ] Woro-woro avec de vrais passagers.
- [ ] Boîte de nuit, culte, karaoké, concerts.
- [ ] Animaux et saisons.
- [ ] Panneaux de commerces posés par les joueurs.
- [ ] Base Postgres à la place de `data/lome.json` et mise en ligne publique.
