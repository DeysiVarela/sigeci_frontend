// Traduce el nombre y la descripción de una línea temática.
// Los textos vienen de la base de datos (siempre en español), así que se busca
// su traducción en el bloque `topicCatalog` de global.json. Si no existe,
// se muestra el texto original tal cual.
//
// Uso: topicName(t, row.topic_subject) / topicDescription(t, row.topic_description)
// `t` es el de useTranslation(), para que el componente se vuelva a pintar al cambiar de idioma.

const toKey = (text) =>
    String(text)
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");

const translate = (t, group, text) => {
    if (typeof text !== "string" || text.trim() === "") return text;
    const key = toKey(text);
    if (key === "") return text;
    return t(`topicCatalog.${group}.${key}`, { defaultValue: text });
};

export const topicName = (t, name) => translate(t, "names", name);

export const topicDescription = (t, description) => translate(t, "descriptions", description);
