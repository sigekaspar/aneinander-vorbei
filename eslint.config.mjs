import globals from "globals";
export default [{ files: ["**/*.js"], languageOptions: { ecmaVersion: 2022, sourceType: "module", globals: { ...globals.browser } }, rules: { "no-undef": "error" } }];
