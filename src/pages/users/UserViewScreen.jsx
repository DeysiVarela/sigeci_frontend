import { useContext, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import Card from "../../components/cards/Card";
import Badge from "../../components/badges/Badge";
import HandlerApp from "../../utils/HandlerApp";
import { topicName } from "../../utils/topicLabel";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import ButtonSecondary from "../../components/buttons/ButtonSecondary";
import { useFetch } from "../../hooks/useFetch";
import { AppContext } from "../../context/AppContext";

const UserViewScreen = () => {
    const { t } = useTranslation();
    const { id } = useParams();
    const navigate = useNavigate();
    const api = useFetch();
    const handlerApp = HandlerApp();
    const { app } = useContext(AppContext);

    const [user, setUser] = useState();
    const [publishedArticles, setPublishedArticles] = useState([]);
    const currentUserId = Number(localStorage.getItem("id"));

    useEffect(() => {
        let isMounted = true;
        handlerApp.setLoader(true);

        const requests = [api.get(`users/${id}/`)];
        if (app?.permissions?.["articles"]?.includes("view")) {
            requests.push(api.get("articles/"));
        }

        Promise.allSettled(requests)
            .then(([userResult, articlesResult]) => {
                if (!isMounted) return;

                if (userResult.status === "fulfilled" && userResult.value.success) {
                    setUser(userResult.value.data);
                } else {
                    setUser(null);
                    const msg = userResult.status === "fulfilled"
                        ? userResult.value.message
                        : userResult.reason?.message;
                    handlerApp.showError(msg);
                }

                if (
                    articlesResult &&
                    articlesResult.status === "fulfilled" &&
                    articlesResult.value.success &&
                    Array.isArray(articlesResult.value.data)
                ) {
                    const targetId = Number(id);
                    const userArticles = articlesResult.value.data.filter(
                        (art) => Number(art.user_id) === targetId && art.article_active
                    );
                    setPublishedArticles(userArticles);
                } else {
                    setPublishedArticles([]);
                }
            })
            .finally(() => {
                if (isMounted) handlerApp.setLoader(false);
            });

        return () => {
            isMounted = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    if (user === null) {
        return (
            <div className="container-fluid p-3 p-md-4">
                <div
                    className="alert alert-warning shadow-sm d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3"
                    role="alert"
                >
                    <div className="d-flex align-items-center">
                        <i className="bi bi-exclamation-triangle-fill me-2 fs-5"></i>
                        <span>
                            {t("userScreen.view.notFound")} <strong>#{id}</strong>.
                        </span>
                    </div>
                    <ButtonSecondary
                        label={t("userScreen.view.backToList")}
                        onClick={() => navigate("/users")}
                    />
                </div>
            </div>
        );
    }

    return (
        user && (
            <div className="container-fluid p-3 p-md-4">
                <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between mb-4 pb-3 border-bottom gap-3">
                    <div className="d-flex align-items-center gap-3 w-100 w-md-auto">
                        <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                            style={{ width: "38px", height: "38px" }}
                            onClick={() => navigate("/users")}
                            title={t("userScreen.view.backTooltip")}
                            aria-label={t("userScreen.view.backTooltip")}
                        >
                            <i className="bi bi-arrow-left fs-5"></i>
                        </button>
                        <div className="text-truncate">
                            <h3 className="fw-bold mb-0 text-dark text-truncate">
                                {`${user.user_name} ${user.user_lastname}`.trim()} - #{user.user_id}
                            </h3>
                        </div>
                    </div>

                    <div className="d-flex align-items-center gap-2 w-100 w-md-auto justify-content-end flex-wrap">
                        <ButtonSecondary
                            label={t("userScreen.view.backToList")}
                            onClick={() => navigate("/users")}
                            className="flex-grow-1 flex-md-grow-0"
                        />
                        {(app?.permissions?.["users"]?.includes("update") || Number(user.user_id) === currentUserId) && (
                            <ButtonPrimary
                                label={t("userScreen.view.editUser")}
                                onClick={() => navigate(`/users/edit/${user.user_id}`)}
                                className="flex-grow-1 flex-md-grow-0"
                            />
                        )}
                    </div>
                </div>

                <div className="row g-4">
                    <div className="col-12 col-lg-6">
                        <Card title={t("userScreen.view.infoTitle")} outline outlineColor="primary">
                            <ul className="list-group list-group-flush">
                                <li className="list-group-item d-flex justify-content-between align-items-center px-0 py-3">
                                    <span className="text-muted fw-semibold">{t("userScreen.view.fullName")}</span>
                                    <span>{`${user.user_name} ${user.user_lastname}`.trim()}</span>
                                </li>
                                <li className="list-group-item d-flex justify-content-between align-items-center px-0 py-3">
                                    <span className="text-muted fw-semibold">{t("userScreen.view.email")}</span>
                                    <span>{user.user_email}</span>
                                </li>
                                <li className="list-group-item d-flex justify-content-between align-items-center px-0 py-3">
                                    <span className="text-muted fw-semibold">{t("userScreen.view.profiles")}</span>
                                    <span className="fw-semibold">
                                        {Array.isArray(user.profiles) && user.profiles.length > 0
                                            ? user.profiles.map((p) => p.profile_name).join(", ")
                                            : "—"}
                                    </span>
                                </li>
                                <li className="list-group-item d-flex justify-content-between align-items-center px-0 py-3">
                                    <span className="text-muted fw-semibold">{t("userScreen.view.status")}</span>
                                    <span>
                                        {user.user_active
                                            ? <Badge type="Success" text={t("userScreen.status.active")} pill />
                                            : <Badge type="Danger" text={t("userScreen.status.inactive")} pill />}
                                    </span>
                                </li>
                            </ul>
                        </Card>
                    </div>

                    {app?.permissions?.["articles"]?.includes("view") && (
                        <div className="col-12 col-lg-6">
                            <Card
                                title={t("userScreen.view.articlesTitle", { count: publishedArticles.length })}
                                outline
                                outlineColor="secondary"
                            >
                                {publishedArticles.length === 0 ? (
                                    <div className="py-4 text-center text-muted">
                                        <i className="bi bi-journal-text fs-2 d-block mb-2 opacity-50"></i>
                                        <p className="mb-0">{t("userScreen.view.noArticles")}</p>
                                    </div>
                                ) : (
                                    <ul className="list-group list-group-flush">
                                        {publishedArticles.map((article) => (
                                            <li
                                                key={article.article_id}
                                                className="list-group-item px-0 py-3 d-flex justify-content-between align-items-start gap-3"
                                            >
                                                <div className="overflow-hidden">
                                                    <Link
                                                        to={`/articles/${article.article_id}`}
                                                        className="fw-semibold text-primary text-decoration-none d-block text-truncate"
                                                        title={article.article_title}
                                                    >
                                                        {article.article_title}
                                                    </Link>
                                                    {article.topic_name && (
                                                        <small className="text-muted d-block">
                                                            {t("userScreen.view.articleTopic")} {topicName(t, article.topic_name)}
                                                        </small>
                                                    )}
                                                </div>
                                                {article.application_status && (
                                                    <Badge type="Primary" text={article.application_status} pill />
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </Card>
                        </div>
                    )}
                </div>
            </div>
        )
    );
};

export default UserViewScreen;