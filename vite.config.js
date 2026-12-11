import { defineConfig } from 'vite'

// base relative : le site marche aussi bien à la racine d'un domaine que dans un sous-dossier
// (sur GitHub Pages, l'adresse est https://<compte>.github.io/<nom-du-dépôt>/)
export default defineConfig({
  base: './',
})
