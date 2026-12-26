// Zugriff auf die Seite des Landschaftsbauers. Sie steckt in einem Shadow DOM, damit sich ihre Gestaltung und die des Spiels nicht stören.
let wurzel = document;
export const setzeWurzel = w => {
  wurzel = w;
};
export const $ = s => wurzel.querySelector(s);
export const $$ = s => wurzel.querySelectorAll(s);
