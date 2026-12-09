// Add languages here when editors are ready to maintain those versions.
export const editorLanguages = [
  { id: "sv", title: "Svenska", isDefault: true },
  // { id: "en", title: "English" },
];

export function getLocalizedDocumentId(schemaType: string, language: string) {
  return schemaType === "footer" && language === "sv" ? "footer" : `${schemaType}_${language}`;
}

const base = editorLanguages.find((item) => item.isDefault)?.id || editorLanguages[0].id;
const i18n = {
  languages: editorLanguages,
  base,
};

const googleTranslateLanguages = editorLanguages.map(({ id, title }) => ({
  id,
  title,
}));

// For v2 studio
// module.exports = {i18n, googleTranslateLanguages}

// For v3 studio
export { i18n, googleTranslateLanguages };
