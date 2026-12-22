import { useState, useEffect, useContext } from "react";
import { useFetch } from "../../hooks/useFetch";
import { useParams, useNavigate } from "react-router";
import { Trans, useTranslation } from "react-i18next";
import { AppContext } from "../../context/AppContext";
import Card from "../../components/cards/Card";
import Badge from "../../components/badges/Badge";
import HandlerApp from "../../utils/HandlerApp";
import { topicName } from "../../utils/topicLabel";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import ButtonSecondary from "../../components/buttons/ButtonSecondary";
import ApplyArticleModal from "./ApplyArticleModal";
import AssignReviewersModal from "./AssignReviewersModal";

// Estado de la postulación (application_status) -> clave de traducción y color de la insignia.
const APPLICATION_STATUS = {
    PENDING: { key: "pending", badge: "secondary" },
    IN_REVIEW: { key: "inReview", badge: "warning" },
    ACEPTADO: { key: "accepted", badge: "info" },
    RECHAZADO: { key: "rejected", badge: "danger" },
    "CON AVAL PARA PRESENTACIÓN": { key: "presentationApproved", badge: "primary" },
    "CON AVAL PARA PUBLICACIÓN": { key: "publicationApproved", badge: "success" },
};

// Veredicto de cada jurado (article_reviewer.status).
const REVIEW_STATUS = {
    PENDING: { key: "pending", badge: "secondary" },
    IN_REVIEW: { key: "inReview", badge: "warning" },
    APPROVED: { key: "approved", badge: "success" },
    REJECTED: { key: "rejected", badge: "danger" },
};

// Versión del adjunto (article_attached_version) -> etapa del flujo.
const VERSION_STAGE = {
    "1.0": "initial",
    "2.0": "presentation",
    "3.0": "publication",
};

const VERDICT_STATUSES = ["APPROVED", "REJECTED"];

// Perfil AUTHOR (profile_id 3): solo él puede postular artículos a eventos.
const AUTHOR_PROFILE_ID = 3;

const formatDate = (value, language, withTime = false) => {
    if (!value) return "";
    const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
    const date = new Date(isDateOnly ? `${value}T00:00:00` : value);
    if (Number.isNaN(date.getTime())) return String(value);
    return withTime
        ? date.toLocaleString(language, { dateStyle: "medium", timeStyle: "short" })
        : date.toLocaleDateString(language, { dateStyle: "medium" });
};

const ArticleViewScreen = () => {
    const { t, i18n } = useTranslation();
    const { app } = useContext(AppContext);
    const { id } = useParams();
    const navigate = useNavigate();
    const api = useFetch();
    const handlerApp = HandlerApp();

    const [article, setArticle] = useState();
    const [showApply, setShowApply] = useState(false);
    const [showAssignReviewers, setShowAssignReviewers] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);

    const [reviewComment, setReviewComment] = useState("");
    const [reviewVerdict, setReviewVerdict] = useState("APPROVED");

    const loadArticle = () => {
        handlerApp.setLoader(true);
        return api.get(`article/${id}`)
            .then((res) => {
                if (res.success) {
                    setArticle(res.data);
                } else {
                    setArticle(null);
                }
            })
            .catch(() => {
                setArticle(null);
            })
            .finally(() => {
                handlerApp.setLoader(false);
            });
    };

    useEffect(() => {
        loadArticle();
    }, [id, reloadKey, app?.profile]);

    const handleSubmitReview = (e, articleReviewerId) => {
        e.preventDefault();
        handlerApp.setLoader(true);
        api.patch(`article/reviewer/${articleReviewerId}/review`, {
            status: reviewVerdict,
            comment: reviewComment.trim(),
        })
        .then((res) => {
            if (res.success) {
                setReviewComment("");
                setReviewVerdict("APPROVED");
                handlerApp.showOk(t("articleDetail.reviewForm.success"));
                loadArticle();
            } else {
                handlerApp.showError(res.message);
            }
        })
        .catch((error) => {
            handlerApp.showError(error?.message);
        })
        .finally(() => {
            handlerApp.setLoader(false);
        });
    };

    if (article === null) {
        return (
            <div className="container-fluid p-3 p-md-4">
                <div className="alert alert-warning shadow-sm d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3" role="alert">
                    <div className="d-flex align-items-center">
                        <i className="bi bi-exclamation-triangle-fill me-2 fs-5"></i>
                        <span>
                            <Trans i18nKey="articleDetail.notFound" values={{ id }} components={{ strong: <strong /> }} />
                        </span>
                    </div>
                    <ButtonSecondary label={t("articleDetail.backToList")} onClick={() => navigate("/article")} />
                </div>
            </div>
        );
    }

    if (!article) {
        return null;
    }

    const coauthors = Array.isArray(article.coauthors) ? article.coauthors : [];
    const applications = Array.isArray(article.applications) ? article.applications : [];
    const attachments = Array.isArray(article.attachments) ? article.attachments : [];
    const reviews = Array.isArray(article.reviews) ? article.reviews : [];

    // Último adjunto activo (ordenado desc desde el backend)
    const latestAttachment = attachments.length > 0 ? attachments[0] : null;
    const latestReviews = latestAttachment
        ? reviews.filter((review) => review.article_attached_id === latestAttachment.article_attached_id)
        : [];
    const latestHasReviewers = latestReviews.length > 0;
    const latestHasVerdicts = latestReviews.some((review) => VERDICT_STATUSES.includes(review.status));
    const latestReviewerIds = latestReviews
        .map((review) => review.user_id)
        .filter((uid) => uid !== null && uid !== undefined);

    // Evaluaciones agrupadas por versión del adjunto, conservando el orden en que llegan.
    const reviewGroups = [];
    reviews.forEach((review) => {
        let group = reviewGroups.find((item) => item.version === review.article_attached_version);
        if (!group) {
            group = { version: review.article_attached_version, items: [] };
            reviewGroups.push(group);
        }
        group.items.push(review);
    });

    const stageLabel = (version) =>
        VERSION_STAGE[version]
            ? t(`articleDetail.stage.${VERSION_STAGE[version]}`, { version })
            : t("articleDetail.stage.other", { version });

    return (
        <div className="container-fluid p-3 p-md-4">
            {/* Header de Navegación y Acciones */}
            <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between mb-4 pb-3 border-bottom gap-3">
                <div className="d-flex align-items-center gap-3 w-100 w-md-auto">
                    <button
                        className="btn btn-outline-secondary btn-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{ width: "38px", height: "38px" }}
                        onClick={() => navigate("/article")}
                        title={t("articleDetail.back")}
                    >
                        <i className="bi bi-arrow-left fs-5"></i>
                    </button>
                    <div className="text-truncate">
                        <h3 className="fw-bold mb-0 text-dark text-truncate">{article.article_subject} - #{article.article_id}</h3>
                    </div>
                </div>

                <div className="d-flex align-items-center gap-2 w-100 w-md-auto justify-content-end flex-wrap">
                    <ButtonSecondary
                        label={t("articleDetail.backToList")}
                        onClick={() => navigate("/article")}
                        className="flex-grow-1 flex-md-grow-0"
                    />
                    {
                        app?.permissions?.["article"]?.includes("update") &&
                        <ButtonPrimary
                            label={t("articleDetail.edit")}
                            onClick={() => navigate(`/article/edit/${article.article_id}`)}
                            className="flex-grow-1 flex-md-grow-0"
                        />
                    }
                </div>
            </div>

            <div className="row">
                <div className="col-12 col-lg-8">
                    <Card title={t("articleDetail.info")} outline outlineColor="primary">
                        <div className="row mb-3">
                            <div className="col-md-4 mb-2">
                                <span className="text-muted fw-semibold d-block mb-1">{t("articleDetail.topic")}</span>
                                <Badge type="info" text={topicName(t, article.topic_subject)} />
                            </div>
                            <div className="col-md-4 mb-2">
                                <span className="text-muted fw-semibold d-block mb-1">{t("articleDetail.date")}</span>
                                <span>{formatDate(article.article_date, i18n.language)}</span>
                            </div>
                            <div className="col-md-4 mb-2">
                                <span className="text-muted fw-semibold d-block mb-1">{t("articleDetail.mainAuthor")}</span>
                                <span>{article.article_created_by_name}</span>
                            </div>
                        </div>

                        {article.article_description && (
                            <div className="mb-3">
                                <span className="text-muted fw-semibold d-block mb-1">{t("articleDetail.description")}</span>
                                <p className="mb-0" style={{ whiteSpace: "pre-wrap" }}>{article.article_description}</p>
                            </div>
                        )}

                        <div>
                            <span className="text-muted fw-semibold d-block mb-1">{t("articleDetail.content")}</span>
                            <p className="mb-0" style={{ whiteSpace: "pre-wrap" }}>{article.article}</p>
                        </div>
                    </Card>

                    <Card title={t("articleDetail.coauthors")} outline outlineColor="secondary">
                        {coauthors.length === 0 ? (
                            <p className="text-muted small mb-0">{t("articleDetail.noCoauthors")}</p>
                        ) : (
                            <ul className="list-group list-group-flush">
                                {coauthors.map((coauthor) => (
                                    <li key={coauthor.coauthor_id} className="list-group-item px-0">
                                        <div className="fw-semibold">{coauthor.coauthor_fullname}</div>
                                        <div className="small text-muted">
                                            {coauthor.coauthor_email}
                                            {coauthor.coauthor_collage && ` · ${coauthor.coauthor_collage}`}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>
                </div>

                <div className="col-12 col-lg-4">
                    <Card title={t("articleDetail.document")} outline outlineColor="info">
                        <span className="text-muted fw-semibold d-block mb-1">{t("articleDetail.currentVersion")}</span>
                        {article.article_attached_url ? (
                            <a
                                href={article.article_attached_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="small text-decoration-none d-inline-flex align-items-center gap-1"
                            >
                                <i className="bi bi-file-earmark-pdf text-danger"></i>
                                <span>{`${article.article_subject}.pdf (V${article.article_attached_version})`}</span>
                            </a>
                        ) : (
                            <span className="text-muted small">{t("articleDetail.noFile")}</span>
                        )}

                        {attachments.length > 1 && (
                            <div className="mt-3">
                                <span className="text-muted fw-semibold d-block mb-1">{t("articleDetail.versionHistory")}</span>
                                <ul className="list-unstyled mb-0">
                                    {attachments.map((attachment) => (
                                        <li key={attachment.article_attached_id} className="small mb-1">
                                            <a
                                                href={attachment.article_attached_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-decoration-none"
                                            >
                                                {stageLabel(attachment.article_attached_version)}
                                            </a>
                                            <span className="text-muted">
                                                {` · ${formatDate(attachment.article_attached_created_at, i18n.language)}`}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <div className="mt-3">
                            <span className="text-muted fw-semibold d-block mb-1">{t("articleDetail.copyright")}</span>
                            {article.article_copyright_url ? (
                                <a
                                    href={article.article_copyright_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="small text-decoration-none d-inline-flex align-items-center gap-1"
                                >
                                    <i className="bi bi-file-earmark-check text-success"></i>
                                    <span>{t("articleDetail.viewCopyright")}</span>
                                </a>
                            ) : (
                                <span className="text-muted small">{t("articleDetail.noCopyright")}</span>
                            )}
                        </div>

                        <div className="mt-4 pt-3 border-top">
                            <small className="text-muted d-block mb-2 fw-semibold">{t("articleDetail.quickActions")}</small>
                            <div className="d-grid gap-2">
                                <button
                                    className="btn btn-outline-secondary btn-sm d-flex align-items-center justify-content-center gap-2 py-2"
                                    onClick={() => window.print()}
                                >
                                    <i className="bi bi-printer"></i>
                                    <span>{t("articleDetail.print")}</span>
                                </button>
                            </div>
                        </div>
                    </Card>

                    <Card title={t("articleDetail.application")} outline outlineColor="warning">
                        {
                            applications.length === 0 &&
                            app?.permissions?.["application"]?.includes("create") &&
                            Number(app?.profile || localStorage.getItem("profile") || 0) === AUTHOR_PROFILE_ID &&
                            Number(article.article_created_by) === Number(localStorage.getItem("id")) &&
                            <div className="mb-3">
                                <ButtonPrimary
                                    label={t("articleApply.button")}
                                    onClick={() => setShowApply(true)}
                                    className="w-100"
                                />
                            </div>
                        }
                        {applications.length === 0 ? (
                            <p className="text-muted small mb-0">{t("articleDetail.noApplication")}</p>
                        ) : (
                            <ul className="list-group list-group-flush">
                                {applications.map((application) => {
                                    const status = APPLICATION_STATUS[application.application_status];
                                    return (
                                        <li key={application.application_id} className="list-group-item px-0">
                                            <div className="fw-semibold">{application.event_name}</div>
                                            <div className="small text-muted mb-1">
                                                {formatDate(application.event_date, i18n.language)}
                                            </div>
                                            <Badge
                                                type={status ? status.badge : "secondary"}
                                                text={status
                                                    ? t(`articleDetail.applicationStatus.${status.key}`)
                                                    : application.application_status}
                                            />
                                            {(application.event_application_date ||
                                                application.event_review_end_date ||
                                                application.event_fix_application_date ||
                                                application.event_fix_review_end_date ||
                                                application.event_post_date ||
                                                application.event_review_post_date ||
                                                application.event_post_schedule) && (
                                                <div className="mt-2 pt-2 border-top small text-muted">
                                                    <div className="fw-semibold text-dark mb-1">{t("eventPhases.title")}</div>
                                                    {application.event_application_date && (
                                                        <div>{t("eventPhases.applicationDate")}: {formatDate(application.event_application_date, i18n.language)}</div>
                                                    )}
                                                    {application.event_review_end_date && (
                                                        <div>{t("eventPhases.reviewEndDate")}: {formatDate(application.event_review_end_date, i18n.language)}</div>
                                                    )}
                                                    {application.event_fix_application_date && (
                                                        <div>{t("eventPhases.fixApplicationDate")}: {formatDate(application.event_fix_application_date, i18n.language)}</div>
                                                    )}
                                                    {application.event_fix_review_end_date && (
                                                        <div>{t("eventPhases.fixReviewEndDate")}: {formatDate(application.event_fix_review_end_date, i18n.language)}</div>
                                                    )}
                                                    {application.event_post_date && (
                                                        <div>{t("eventPhases.postDate")}: {formatDate(application.event_post_date, i18n.language)}</div>
                                                    )}
                                                    {application.event_review_post_date && (
                                                        <div>{t("eventPhases.reviewPostDate")}: {formatDate(application.event_review_post_date, i18n.language)}</div>
                                                    )}
                                                    {application.event_post_schedule && (
                                                        <div>{t("eventPhases.postSchedule")}: {formatDate(application.event_post_schedule, i18n.language)}</div>
                                                    )}
                                                </div>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </Card>

                    <Card title={t("articleDetail.reviews")} outline outlineColor="success">
                        {
                            app?.permissions?.["article"]?.includes("view") &&
                            Number(app?.profile) === 1 &&
                            latestAttachment &&
                            (!latestHasReviewers || !latestHasVerdicts) &&
                            <div className="mb-3">
                                <ButtonPrimary
                                    label={latestHasReviewers ? t("assignReviewers.editButton") : t("assignReviewers.button")}
                                    onClick={() => setShowAssignReviewers(true)}
                                    className="w-100"
                                />
                            </div>
                        }
                        {reviewGroups.length === 0 ? (
                            <p className="text-muted small mb-0">{t("articleDetail.noReviews")}</p>
                        ) : (
                            reviewGroups.map((group) => {
                                const done = group.items.filter((item) => VERDICT_STATUSES.includes(item.status)).length;
                                return (
                                    <div key={group.version} className="mb-3">
                                        <div className="fw-semibold">{stageLabel(group.version)}</div>
                                        <div className="small text-muted mb-2">
                                            {t("articleDetail.reviewProgress", { done, total: group.items.length })}
                                        </div>
                                        <ul className="list-group list-group-flush">
                                            {group.items.map((review, index) => {
                                                const status = REVIEW_STATUS[review.status];
                                                const isLatestVersion =
                                                    latestAttachment &&
                                                    review.article_attached_id === latestAttachment.article_attached_id;
                                                return (
                                                    <li key={review.article_reviewer_id} className="list-group-item px-0">
                                                        <div className="d-flex align-items-center justify-content-between gap-2">
                                                            <span className="small d-flex align-items-center gap-1 flex-wrap">
                                                                <span>
                                                                    {review.reviewer_name
                                                                        ? review.reviewer_name
                                                                        : t("articleDetail.reviewer", { number: index + 1 })}
                                                                </span>
                                                                {review.is_mine && (
                                                                    <Badge type="primary" text={t("articleDetail.reviewForm.mine")} />
                                                                )}
                                                            </span>
                                                            <Badge
                                                                type={status ? status.badge : "secondary"}
                                                                text={status
                                                                    ? t(`articleDetail.reviewStatus.${status.key}`)
                                                                    : review.status}
                                                            />
                                                        </div>
                                                        {review.comment && (
                                                            <p className="small text-muted mt-1 mb-0" style={{ whiteSpace: "pre-wrap" }}>
                                                                {review.comment}
                                                            </p>
                                                        )}

                                                        {
                                                            app?.permissions?.["article"]?.includes("view") &&
                                                            review.is_mine === true &&
                                                            review.status === "IN_REVIEW" &&
                                                            isLatestVersion &&
                                                            <form
                                                                className="mt-2 pt-2 border-top"
                                                                onSubmit={(e) => handleSubmitReview(e, review.article_reviewer_id)}
                                                            >
                                                                <div className="mb-2">
                                                                    <label className="form-label small fw-semibold mb-1">
                                                                        {t("articleDetail.reviewForm.verdict")}
                                                                    </label>
                                                                    <select
                                                                        className="form-select form-select-sm"
                                                                        value={reviewVerdict}
                                                                        onChange={(e) => setReviewVerdict(e.target.value)}
                                                                    >
                                                                        <option value="APPROVED">{t("articleDetail.reviewForm.approve")}</option>
                                                                        <option value="REJECTED">{t("articleDetail.reviewForm.reject")}</option>
                                                                    </select>
                                                                </div>
                                                                <div className="mb-2">
                                                                    <label className="form-label small fw-semibold mb-1">
                                                                        {t("articleDetail.reviewForm.comment")}
                                                                    </label>
                                                                    <textarea
                                                                        className="form-control form-control-sm"
                                                                        rows="2"
                                                                        placeholder={t("articleDetail.reviewForm.commentPlaceholder")}
                                                                        value={reviewComment}
                                                                        onChange={(e) => setReviewComment(e.target.value)}
                                                                    />
                                                                </div>
                                                                <ButtonPrimary
                                                                    type="submit"
                                                                    label={t("articleDetail.reviewForm.submit")}
                                                                    className="w-100"
                                                                />
                                                            </form>
                                                        }
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                );
                            })
                        )}
                    </Card>
                </div>
            </div>

            <ApplyArticleModal
                show={showApply}
                onClose={() => setShowApply(false)}
                articleId={article.article_id}
                appliedEventIds={applications.map((application) => application.event_id)}
                onApplied={() => setReloadKey((key) => key + 1)}
            />
            {latestAttachment && (
                <AssignReviewersModal
                    show={showAssignReviewers}
                    onClose={() => setShowAssignReviewers(false)}
                    articleId={article.article_id}
                    articleAttachedId={latestAttachment.article_attached_id}
                    articleAttachedVersion={latestAttachment.article_attached_version}
                    authorId={article.article_created_by}
                    initialReviewerIds={latestReviewerIds}
                    isEdit={latestHasReviewers}
                    onAssigned={() => setReloadKey((key) => key + 1)}
                />
            )}
        </div>
    );
};

export default ArticleViewScreen;