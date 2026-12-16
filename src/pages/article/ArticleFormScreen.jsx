import { useForm } from "react-hook-form";
import { useEffect, useMemo, useState } from "react";
import { useFetch } from "../../hooks/useFetch";
import { uploadFile } from "../../utils/uploadFiles";
import { useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import Card from "../../components/cards/Card";
import HandlerApp from "../../utils/HandlerApp";
import { topicName } from "../../utils/topicLabel";
import InputPdf from "../../components/inputs/InputPdf";
import InputText from "../../components/inputs/InputText";
import InputSelect from "../../components/inputs/InputSelect";
import InputTextArea from "../../components/inputs/InputTextArea";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import ButtonSecondary from "../../components/buttons/ButtonSecondary";

const ArticleFormScreen = () => {
    const { t } = useTranslation();
    const { id } = useParams();
    const isEdit = Boolean(id);
    const nav = useNavigate();
    const handlerApp = HandlerApp();
    const api = useFetch();

    const [topics, setTopics] = useState([]);
    const topicOptions = useMemo(
        () => topics.map((option) => ({ ...option, label: topicName(t, option.label) })),
        [topics, t]
    );
    const [currentArticle, setCurrentArticle] = useState(null);

    const {
        register,
        control,
        handleSubmit,
        formState: { errors },
        reset,
    } = useForm({ mode: "onChange" });

    useEffect(() => {
        let cancelled = false;

        const loadInitialData = async () => {
            handlerApp.setLoader(true);
            try {
                const topicRes = await api.get("topic");
                if (!cancelled) {
                    if (topicRes.success && Array.isArray(topicRes.data)) {
                        setTopics(
                            topicRes.data.map((topic) => ({
                                value: String(topic.topic_id),
                                label: topic.topic_subject,
                            }))
                        );
                    } else {
                        handlerApp.showError(t("articleForm.topicsLoadError"));
                    }
                }

                if (isEdit) {
                    const articleRes = await api.get(`article/${id}`);
                    if (!cancelled) {
                        if (articleRes.success && articleRes.data) {
                            setCurrentArticle(articleRes.data);
                            reset({
                                article_subject: articleRes.data.article_subject || "",
                                topic_id: articleRes.data.topic_id ? String(articleRes.data.topic_id) : "",
                                article_description: articleRes.data.article_description || "",
                                article: articleRes.data.article || "",
                            });
                        } else {
                            handlerApp.showError(t("articleForm.loadError"));
                        }
                    }
                }
            } catch {
                if (!cancelled) handlerApp.showError();
            } finally {
                if (!cancelled) handlerApp.setLoader(false);
            }
        };

        loadInitialData();
        return () => {
            cancelled = true;
        };
    }, [id, isEdit, reset]);

    const submitData = async (formData) => {
        handlerApp.setLoader(true);
        try {
            const pdfFile = formData.pdfFile?.[0];
            let articleAttachedUrl = null;
            if (pdfFile) {
                articleAttachedUrl = await uploadFile(api, pdfFile, "articles");
            }

            const payload = {
                article_subject: formData.article_subject.trim(),
                topic_id: Number(formData.topic_id),
                article_description: (formData.article_description || "").trim(),
                article: formData.article.trim(),
                ...(!isEdit ? { article_date: new Date().toISOString().split("T")[0] } : {}),
                ...(articleAttachedUrl ? { article_attached_url: articleAttachedUrl } : {}),
            };

            const result = isEdit
                ? await api.put(`article/${id}/update`, payload)
                : await api.post("article/create", payload);

            handlerApp.setLoader(false);

            if (result.success) {
                await handlerApp.showOk(isEdit ? t("articleForm.updateSuccess") : t("articleForm.createSuccess"));
                reset();
                nav("/article");
            } else {
                handlerApp.showError(t("articleForm.saveError"));
            }
        } catch {
            handlerApp.setLoader(false);
            handlerApp.showError();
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
                            <i className="bi bi-arrow-left me-1" />{t("articleForm.back")}
                        </ButtonSecondary>
                    </div>
                    <Card title={isEdit ? t("articleForm.editTitle", { id }) : t("articleForm.createTitle")} outline outlineColor="primary">
                        <form onSubmit={handleSubmit(submitData)}>
                            <div className="row">
                                <div className="col-md-6">
                                    <InputText
                                        control={control}
                                        label={t("articleForm.titleLabel")}
                                        name="article_subject"
                                        errors={errors.article_subject}
                                        required={true}
                                        rules={{ minLength: 3 }}
                                        placeholder={t("articleForm.titlePlaceholder")}
                                    />
                                </div>
                                <div className="col-md-6">
                                    <InputSelect
                                        control={control}
                                        label={t("articleForm.topicLabel")}
                                        name="topic_id"
                                        options={topicOptions}
                                        errors={errors.topic_id}
                                        required={true}
                                        placeholder={t("articleForm.topicPlaceholder")}
                                    />
                                </div>
                            </div>

                            <InputTextArea
                                control={control}
                                label={t("articleForm.descriptionLabel")}
                                name="article_description"
                                errors={errors.article_description}
                                required={false}
                                rows={3}
                                placeholder={t("articleForm.descriptionPlaceholder")}
                            />

                            <InputTextArea
                                control={control}
                                label={t("articleForm.contentLabel")}
                                name="article"
                                errors={errors.article}
                                required={true}
                                rows={5}
                                placeholder={t("articleForm.contentPlaceholder")}
                            />

                            {isEdit && currentArticle?.article_attached_url && (
                                <div className="mb-3">
                                    <span className="small text-muted d-block mb-1">
                                        {t("articleForm.currentPdf", { version: currentArticle.article_attached_version || "1.0" })}
                                    </span>
                                    <a
                                        href={currentArticle.article_attached_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="small text-decoration-none d-inline-flex align-items-center gap-1"
                                    >
                                        <i className="bi bi-file-earmark-pdf text-danger"></i>
                                        <span>{t("articleForm.viewCurrentPdf")}</span>
                                    </a>
                                </div>
                            )}

                            <InputPdf
                                name="pdfFile"
                                label={isEdit ? t("articleForm.pdfReplaceLabel") : t("articleForm.pdfLabel")}
                                register={register}
                                errors={errors}
                                maxSizeMB={20}
                                required={!isEdit}
                            />

                            <div className="d-flex justify-content-end gap-2 mt-4">
                                <ButtonSecondary
                                    label={t("articleForm.cancel")}
                                    onClick={() => nav("/article")}
                                />
                                <ButtonPrimary
                                    type="submit"
                                    label={isEdit ? t("articleForm.saveEdit") : t("articleForm.saveCreate")}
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