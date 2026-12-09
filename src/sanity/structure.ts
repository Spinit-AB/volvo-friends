import type { StructureResolver } from "sanity/structure";
import { editorLanguages, getLocalizedDocumentId } from "../../languages";

export const localizedSingletons = [
  { schemaType: "footer", title: "Sidfot" },
  { schemaType: "contactForm", title: "Kontakt" },
  { schemaType: "aboutPage", title: "Om oss" },
  { schemaType: "becomeMemberPage", title: "Bli medlem" },
];

// https://www.sanity.io/docs/structure-builder-cheat-sheet
export const structure: StructureResolver = (S) =>
  S.list()
    .title("Content")
    .items([
      S.listItem()
        .title("Bilder & Berättelser")
        .child(
          S.list().title("Bilder & Berättelser språk").items(
            editorLanguages.map((language) =>
              S.listItem().id(`stories-${language.id}`).title(language.title).child(
                S.list().title(`Bilder & Berättelser – ${language.title}`).items([
                  S.listItem().title("Introduktion").child(
                    S.document().schemaType("storiesPage").documentId(`storiesPage_${language.id}`)
                      .title("Introduktion"),
                  ),
                  S.listItem().title("Kategorier").child(
                    S.documentTypeList("storyCategory").title("Kategorier")
                      .apiVersion("2025-12-15")
                      .filter('_type == "storyCategory" && coalesce(language, "sv") == $language')
                      .params({ language: language.id })
                      .initialValueTemplates([S.initialValueTemplateItem("story-category", { language: language.id })])
                      .child((id) => {
                        const categoryId = id.replace(/^drafts\./, "");
                        return S.list().title("Kategori").items([
                          S.listItem().title("Kategoriinställningar").child(
                            S.document().schemaType("storyCategory").documentId(categoryId),
                          ),
                          S.listItem().title("Berättelser").child(
                            S.documentTypeList("story").title("Berättelser i kategorin")
                              .apiVersion("2025-12-15")
                              .filter('_type == "story" && category._ref == $categoryId && coalesce(language, "sv") == $language')
                              .params({ categoryId, language: language.id })
                              .initialValueTemplates([
                                S.initialValueTemplateItem("story-with-category", { categoryId, language: language.id }),
                              ]),
                          ),
                        ]);
                      }),
                  ),
                  S.listItem().title("Alla berättelser").child(
                    S.documentTypeList("story").title("Alla berättelser")
                      .apiVersion("2025-12-15")
                      .filter('_type == "story" && coalesce(language, "sv") == $language')
                      .params({ language: language.id })
                      .initialValueTemplates([S.initialValueTemplateItem("story-language", { language: language.id })]),
                  ),
                ]),
              ),
            ),
          ),
        ),
      ...localizedSingletons.map(({ schemaType, title }) =>
        S.listItem().title(title).child(
          S.list()
            .title(`${title} språk`)
            .items(editorLanguages.map((language) =>
              S.listItem()
                .title(language.title)
                .child(
                  S.document()
                    .schemaType(schemaType)
                    .documentId(getLocalizedDocumentId(schemaType, language.id))
                    .initialValueTemplate(`${schemaType}-language`, { language: language.id }),
                ),
            )),
        ),
      ),
      ...S.documentTypeListItems().filter(
        (item) =>
          ![
            ...localizedSingletons.map(({ schemaType }) => schemaType),
            "storiesPage",
            "storyCategory",
            "story",
            "translation.metadata",
          ].includes(
            item.getId() || "",
          ),
      ),
    ]);
