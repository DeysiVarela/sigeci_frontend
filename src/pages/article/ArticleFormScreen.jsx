import { useForm } from "react-hook-form";
import { useEffect, useState } from "react";
import { useFetch } from "../../hooks/useFetch";
import { uploadFile } from "../../utils/uploadFiles";
import { useNavigate, useParams } from "react-router";
import Card from "../../components/cards/Card";
import HandlerApp from "../../utils/HandlerApp";
import InputPdf from "../../components/inputs/InputPdf";
import InputText from "../../components/inputs/InputText";
import InputSelect from "../../components/inputs/InputSelect";
import InputTextArea from "../../components/inputs/InputTextArea";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import ButtonSecondary from "../../components/buttons/ButtonSecondary";

const ArticleFormScreen = () => {
    const { id } = useParams();
    const nav = useNavigate();
    const handlerApp = HandlerApp();
    const api = useFetch();
    const [topics, setTopics] = useState([]);
    const [currentArticle, setCurrentArticle] = useState(null);

    const {
        register,
        control,
        handleSubmit,
        formState: { errors },
        reset,
    } = useForm({ mode: "onChange" });

    useEffect(() => {
        handlerApp.setLoader(true);
        const requests = [api.get("topic")];
        if (id) {
            requests.push(api.get(`article/${id}`));
        }

        Promise.all(requests)
            .then(([topicRes, articleRes]) => {
                if (topicRes.success) {
                    setTopics(
                        topicRes.data.map((item) => ({
                            value: String(item.topic_id),
                            label: item.topic_subject,
                        }))
                    );
                } else {
                    handlerApp.showError(topicRes.message);
                }

                if (id && articleRes) {
                    if (articleRes.success) {
                        const art = articleRes.data;
                        setCurrentArticle(art);
                        reset({
                            article_subject: art.article_subject,
                            topic_id: art.topic_id ? String(art.topic_id) : "",
                            article_description: art.article_description,
                            article: art.article,
                        });
                    } else {
                        handlerApp.showError(articleRes.message);
                        nav("/article");
                    }
                }
            })
            .catch((err) => {
                handlerApp.showError(err.message);
            })
            .finally(() => {
                handlerApp.setLoader(false);
            });
    }, [id, reset, nav]);

    const submitData = async (data) => {
        handlerApp.setLoader(true);
        try {
            const pdfFile = data.pdfFile?.[0];
            let articleAttachedUrl = null;
            if (pdfFile) {
                articleAttachedUrl = await uploadFile(api, pdfFile, "articles");
                if (!articleAttachedUrl) {
                    handlerApp.setLoader(false);
                    handlerApp.showError("No fue posible subir el documento PDF.");
                    return;
                }
            }

            const payload = {
                article_subject: data.article_subject.trim(),
                topic_id: Number(data.topic_id),
                article_description: data.article_description ? data.article_description.trim() : "",
                article: data.article.trim(),
                ...(articleAttachedUrl ? { article_attached_url: articleAttachedUrl } : {}),
            };

            let result;
            if (Boolean(id)) {
                result = await api.put(`article/${id}`, payload);
            } else {
                result = await api.post("article", payload);
            }

            handlerApp.setLoader(false);
            if (result.success) {
                await handlerApp.showOk(result.message);
                reset();
                nav("/article");
            } else {
                handlerApp.showError(result.message);
            }
        } catch (err) {
            handlerApp.setLoader(false);
            handlerApp.showError(err.message);
        }
    };

    return (
        <div className="container-fluid pt-4">
            <div className="row justify-content-center">
                <div className="col-md-10 col-lg-8">
                    <div className="d-flex align-items-center gap-3 mb-3">
                        <ButtonSecondary
                            onClick={() => nav("/article")}
                            className="btn-sm"
                        >
                            <i className="bi bi-arrow-left me-1" />Volver
                        </ButtonSecondary>
                    </div>
                    <Card title={id ? `Editar Artículo #${id}` : "Crear Artículo"} outline outlineColor="primary">
                        <form onSubmit={handleSubmit(submitData)}>
                            <div className="row">
                                <div className="col-md-6">
                                    <InputText
                                        control={control}
                                        label="Título del Artículo"
                                        name="article_subject"
                                        errors={errors.article_subject}
                                        required={true}
                                        rules={{ minLength: 3 }}
                                        placeholder="Escribe el título del artículo"
                                    />
                                </div>
                                <div className="col-md-6">
                                    <InputSelect
                                        control={control}
                                        label="Línea Temática"
                                        name="topic_id"
                                        options={topics}
                                        errors={errors.topic_id}
                                        required={true}
                                        placeholder="Selecciona una línea temática"
                                    />
                                </div>
                            </div>

                            <InputTextArea
                                control={control}
                                label="Descripción / Resumen"
                                name="article_description"
                                errors={errors.article_description}
                                required={false}
                                rows={3}
                                placeholder="Breve descripción o resumen del artículo"
                            />

                            <InputTextArea
                                control={control}
                                label="Contenido del Artículo"
                                name="article"
                                errors={errors.article}
                                required={true}
                                rows={5}
                                placeholder="Escribe el contenido principal del artículo"
                            />

                            {id && currentArticle?.article_attached_url && (
                                <div className="mb-3">
                                    <span className="small text-muted d-block mb-1">
                                        PDF actual (v{currentArticle.article_attached_version ? currentArticle.article_attached_version : "1.0"}):
                                    </span>
                                    <a
                                        href={currentArticle.article_attached_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="small text-decoration-none d-inline-flex align-items-center gap-1"
                                    >
                                        <i className="bi bi-file-earmark-pdf text-danger"></i>
                                        <span>Ver documento actual</span>
                                    </a>
                                </div>
                            )}

                            <InputPdf
                                name="pdfFile"
                                label={id ? "Reemplazar Documento PDF (opcional)" : "Documento PDF"}
                                register={register}
                                errors={errors}
                                maxSizeMB={20}
                                required={!id}
                            />

                            <div className="d-flex justify-content-end gap-2 mt-4">
                                <ButtonSecondary
                                    label="Cancelar"
                                    onClick={() => nav("/article")}
                                />
                                <ButtonPrimary
                                    type="submit"
                                    label={id ? "Guardar Cambios" : "Guardar Artículo"}
                                />
                            </div>
                        </form>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default ArticleFormScreen;
