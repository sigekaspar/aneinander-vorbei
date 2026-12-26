import globals from "globals";
export default [{ ignores: ["src/welt3d/lib/**"] }, { files: ["**/*.js"], languageOptions: { ecmaVersion: 2022, sourceType: "module", globals: { ...globals.browser } }, rules: { "no-undef": "error" } }];
