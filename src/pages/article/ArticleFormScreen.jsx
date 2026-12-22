import { useFieldArray, useForm } from "react-hook-form";
import { useContext, useEffect, useMemo, useState } from "react";
import { useFetch } from "../../hooks/useFetch";
import { uploadFile } from "../../utils/uploadFiles";
import { useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { AppContext } from "../../context/AppContext";
import Card from "../../components/cards/Card";
import HandlerApp from "../../utils/HandlerApp";
import { topicName } from "../../utils/topicLabel";
import InputPdf from "../../components/inputs/InputPdf";
import InputText from "../../components/inputs/InputText";
import InputEmail from "../../components/inputs/InputEmail";
import InputSelect from "../../components/inputs/InputSelect";
import InputTextArea from "../../components/inputs/InputTextArea";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import ButtonSecondary from "../../components/buttons/ButtonSecondary";

const MAX_COAUTHORS = 10;

const ArticleFormScreen = () => {
    const { t } = useTranslation();
    const { app } = useContext(AppContext);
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
        getValues,
        formState: { errors },
        reset,
    } = useForm({ mode: "onChange", defaultValues: { coauthors: [] } });

    const { fields: coauthorFields, append: appendCoauthor, remove: removeCoauthor } = useFieldArray({
        control,
        name: "coauthors",
    });
    // Al crear, el autor principal es quien tiene la sesión. Al editar, el backend valida contra el creador.
    const authorEmail = isEdit ? "" : String(app?.email || "").trim().toLowerCase();

    const validateMaxLength = (value, length) =>
        String(value || "").trim().length <= length || t("coauthors.maxLength", { length });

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
                                coauthors: Array.isArray(articleRes.data.coauthors)
                                    ? articleRes.data.coauthors.map((coauthor) => ({
                                        coauthor_id: coauthor.coauthor_id,
                                        coauthor_fullname: coauthor.coauthor_fullname,
                                        coauthor_email: coauthor.coauthor_email,
                                        coauthor_collage: coauthor.coauthor_collage || "",
                                    }))
                                    : [],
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
                if (!articleAttachedUrl) {
                    handlerApp.setLoader(false);
                    handlerApp.showError(t("articleForm.uploadError"));
                    return;
                }
            }

            const copyrightPdfFile = formData.copyrightPdfFile?.[0];
            let articleCopyrightUrl = null;
            if (copyrightPdfFile) {
                articleCopyrightUrl = await uploadFile(api, copyrightPdfFile, "copyrights");
                if (!articleCopyrightUrl) {
                    handlerApp.setLoader(false);
                    handlerApp.showError(t("articleForm.copyrightUploadError"));
                    return;
                }
            }

            const payload = {
                article_subject: formData.article_subject.trim(),
                topic_id: Number(formData.topic_id),
                article_description: (formData.article_description || "").trim(),
                article: formData.article.trim(),
                coauthors: formData.coauthors.map((coauthor) => ({
                    ...(coauthor.coauthor_id ? { coauthor_id: coauthor.coauthor_id } : {}),
                    coauthor_fullname: coauthor.coauthor_fullname.trim(),
                    coauthor_email: coauthor.coauthor_email.trim(),
                    coauthor_collage: (coauthor.coauthor_collage || "").trim(),
                })),
                ...(!isEdit ? { article_date: new Date().toISOString().split("T")[0] } : {}),
                ...(articleAttachedUrl ? { article_attached_url: articleAttachedUrl } : {}),
                ...(articleCopyrightUrl ? { article_copyright_url: articleCopyrightUrl } : {}),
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
                handlerApp.showError(result.message || t("articleForm.saveError"));
            }
        } catch (error) {
            handlerApp.setLoader(false);
            handlerApp.showError(error?.message || t("articleForm.saveError"));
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

                            <div className="border rounded p-3 mb-3">
                                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
                                    <div>
                                        <h5 className="mb-0">{t("coauthors.title")}</h5>
                                        <small className="text-muted">
                                            {t("coauthors.counter", { current: coauthorFields.length, max: MAX_COAUTHORS })}
                                        </small>
                                    </div>
                                    <ButtonSecondary
                                        className="btn-sm"
                                        disabled={coauthorFields.length >= MAX_COAUTHORS}
                                        onClick={() => appendCoauthor({ coauthor_fullname: "", coauthor_email: "", coauthor_collage: "" })}
                                    >
                                        <i className="bi bi-plus-lg me-1" />{t("coauthors.add")}
                                    </ButtonSecondary>
                                </div>

                                {coauthorFields.length === 0 && (
                                    <p className="text-muted small mb-0">{t("coauthors.empty", { max: MAX_COAUTHORS })}</p>
                                )}
                                {coauthorFields.length >= MAX_COAUTHORS && (
                                    <p className="text-warning small mb-2">{t("coauthors.maxReached", { max: MAX_COAUTHORS })}</p>
                                )}

                                {coauthorFields.map((field, index) => (
                                    <div key={field.id} className="border rounded p-3 mt-3 bg-light">
                                        <div className="d-flex align-items-center justify-content-between mb-2">
                                            <strong className="small">{t("coauthors.itemTitle", { number: index + 1 })}</strong>
                                            <button
                                                type="button"
                                                className="btn btn-outline-danger btn-sm"
                                                onClick={() => removeCoauthor(index)}
                                                title={t("coauthors.remove")}
                                                aria-label={t("coauthors.remove")}
                                            >
                                                <i className="bi bi-trash" />
                                            </button>
                                        </div>
                                        <div className="row">
                                            <div className="col-md-4">
                                                <InputText
                                                    control={control}
                                                    label={t("coauthors.fullnameLabel")}
                                                    name={`coauthors.${index}.coauthor_fullname`}
                                                    errors={errors.coauthors?.[index]?.coauthor_fullname}
                                                    required={true}
                                                    rules={{
                                                        validate: (value) => {
                                                            if (String(value || "").trim() === "") return t("validation.required");
                                                            return validateMaxLength(value, 150);
                                                        },
                                                    }}
                                                    placeholder={t("coauthors.fullnamePlaceholder")}
                                                />
                                            </div>
                                            <div className="col-md-4">
                                                <InputEmail
                                                    control={control}
                                                    label={t("coauthors.emailLabel")}
                                                    name={`coauthors.${index}.coauthor_email`}
                                                    errors={errors.coauthors?.[index]?.coauthor_email}
                                                    required={true}
                                                    rules={{
                                                        validate: (value) => {
                                                            const email = String(value || "").trim().toLowerCase();
                                                            if (email.length > 120) return t("coauthors.maxLength", { length: 120 });
                                                            if (authorEmail && email === authorEmail) return t("coauthors.sameAsAuthor");
                                                            const repeated = getValues("coauthors").some(
                                                                (other, otherIndex) =>
                                                                    otherIndex !== index &&
                                                                    String(other.coauthor_email || "").trim().toLowerCase() === email
                                                            );
                                                            return repeated ? t("coauthors.duplicateEmail") : true;
                                                        },
                                                    }}
                                                    placeholder={t("coauthors.emailPlaceholder")}
                                                />
                                            </div>
                                            <div className="col-md-4">
                                                <InputText
                                                    control={control}
                                                    label={t("coauthors.collageLabel")}
                                                    name={`coauthors.${index}.coauthor_collage`}
                                                    errors={errors.coauthors?.[index]?.coauthor_collage}
                                                    required={false}
                                                    rules={{ validate: (value) => validateMaxLength(value, 200) }}
                                                    placeholder={t("coauthors.collagePlaceholder")}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <InputPdf
                                name="pdfFile"
                                label={isEdit ? t("articleForm.pdfReplaceLabel") : t("articleForm.pdfLabel")}
                                register={register}
                                errors={errors}
                                maxSizeMB={20}
                                required={!isEdit}
                            />

                            {isEdit &&
                                Array.isArray(currentArticle?.applications) &&
                                currentArticle.applications.some(
                                    (ap) => ap.application_status === "CON AVAL PARA PRESENTACIÓN"
                                ) && (
                                    <div className="border rounded p-3 mt-3 bg-light">
                                        {currentArticle?.article_copyright_url && (
                                            <div className="mb-2">
                                                <span className="small text-muted d-block mb-1">
                                                    {t("articleForm.currentCopyright")}
                                                </span>
                                                <a
                                                    href={currentArticle.article_copyright_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="small text-decoration-none d-inline-flex align-items-center gap-1"
                                                >
                                                    <i className="bi bi-file-earmark-check text-success"></i>
                                                    <span>{t("articleForm.viewCurrentCopyright")}</span>
                                                </a>
                                            </div>
                                        )}
                                        <InputPdf
                                            name="copyrightPdfFile"
                                            label={t("articleForm.copyrightLabel")}
                                            register={register}
                                            errors={errors}
                                            maxSizeMB={20}
                                            required={!currentArticle?.article_copyright_url}
                                        />
                                    </div>
                                )}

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