import HandlerApp from "../../utils/HandlerApp";
import { topicName } from "../../utils/topicLabel";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { useFetch } from "../../hooks/useFetch";
import { AppContext } from "../../context/AppContext";
import { useContext, useEffect, useMemo, useState } from "react";
import DataTable from "react-data-table-component";
import Swal from "sweetalert2";
import Badge from "../../components/badges/Badge";

// Estado de la postulación (application_status) -> clave de traducción y color de la insignia.
const APPLICATION_STATUS = {
    PENDING: { key: "pending", badge: "secondary" },
    IN_REVIEW: { key: "inReview", badge: "warning" },
    ACEPTADO: { key: "accepted", badge: "info" },
    RECHAZADO: { key: "rejected", badge: "danger" },
    "CON AVAL PARA PRESENTACIÓN": { key: "presentationApproved", badge: "primary" },
    "CON AVAL PARA PUBLICACIÓN": { key: "publicationApproved", badge: "success" },
};

// Valor del filtro para los artículos que todavía no están postulados a ningún evento.
const NOT_APPLIED = "NOT_APPLIED";

const ArticleScreen = () => {
    const navigate      = useNavigate();
    const { t }         = useTranslation();
    const api           = useFetch();
    const handlerApp    = HandlerApp();

    const { app } = useContext(AppContext);
    
    const [articles, setArticles] = useState([]);
    const [searchFilter, setSearchFilter] = useState("");
    const [topicFilter, setTopicFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    // El listado depende del perfil activo (admin ve todo, autor solo lo suyo): se recarga al cambiar de perfil.
    useEffect(() => {
        getArticles();
    }, [app?.profile]);

    const getArticles = async () => {
        handlerApp.setLoader(true);
        api.get("article")
        .then( res =>{
            if (res.success){
                setArticles(res.data);
            } else {
                setArticles([]);
            }
        }).catch(() =>{
            handlerApp.showError(t("articleScreen.loadError"));
            setArticles([]);
        }).finally(() =>{
            handlerApp.setLoader(false);
        });
    };

    const handleDeactivate = async (articleId) => {
        const confirm = await Swal.fire({
            title: t("articleDeactivate.title"),
            text: t("articleDeactivate.warning"),
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            cancelButtonColor: "#3085d6",
            confirmButtonText: t("articleDeactivate.confirm"),
            cancelButtonText: t("articleDeactivate.cancel")
        });

        if (!confirm.isConfirmed) return;

        handlerApp.setLoader(true);
        api.patch(`article/${articleId}/inactive`)
        .then( () =>{
            handlerApp.showOk(t("articleDeactivate.success"));
            getArticles();
        }).catch(() =>{
            handlerApp.showError(t("articleDeactivate.error"));
        }).finally(() =>{
            handlerApp.setLoader(false);
        });
    };

    // Tópicos presentes en el listado (sin pedir otro endpoint).
    const topicOptions = useMemo(() => {
        const byId = new Map();
        articles.forEach((a) => {
            if (!byId.has(a.topic_id)) {
                byId.set(a.topic_id, topicName(t, a.topic_subject));
            }
        });
        return [...byId.entries()]
            .map(([value, label]) => ({ value: String(value), label }))
            .sort((a, b) => String(a.label).localeCompare(String(b.label)));
    }, [articles, t]);

    const filteredArticles = useMemo(() => {
        const term = searchFilter.trim().toLowerCase();
        return articles.filter((a) => {
            if (term !== "") {
                const haystack = `${a.article_subject} ${a.article_description} ${a.article_created_by_name}`.toLowerCase();
                if (!haystack.includes(term)) return false;
            }
            if (topicFilter !== "" && String(a.topic_id) !== topicFilter) return false;
            if (statusFilter === NOT_APPLIED) return !a.application_status;
            if (statusFilter !== "" && a.application_status !== statusFilter) return false;
            return true;
        });
    }, [articles, searchFilter, topicFilter, statusFilter]);

    const hasActiveFilters = searchFilter.trim() !== "" || topicFilter !== "" || statusFilter !== "";

    const handleClearFilters = () => {
        setSearchFilter("");
        setTopicFilter("");
        setStatusFilter("");
    };

    const columns = [
        {
            name: "ID",
            selector: row => row.article_id,
            sortable: true,
            center: true,
            grow: 0.5,
            cell: row => `#${row.article_id}`
        },
        {
            name: t("articleScreen.table.title"),
            selector: row => row.article_subject,
            sortable: true,
            grow: 3,
            cell: row => (
                <div className="w-100 overflow-hidden py-1">
                    <Link
                        to={`/article/${row.article_id}`}
                        className="d-block text-primary text-truncate text-decoration-none"
                        title={row.article_subject}
                    >
                        {row.article_subject} - <span className="small text-muted">v{row.article_attached_version || "1.0"}</span>
                    </Link>
                    <small className="text-muted d-block text-truncate" title={row.article_description}>
                        {row.article_description}
                    </small>
                </div>
            )
        },
        {
            name: t("articleScreen.table.topic"),
            selector: row => row.topic_id,
            sortable: true,
            grow: 1.3,
            cell: row => (
                <span
                    className="badge bg-light text-dark border text-truncate d-inline-block mw-100"
                    title={topicName(t, row.topic_subject)}
                >
                    {topicName(t, row.topic_subject)}
                </span>
            )
        },
        {
            name: t("articleScreen.table.state"),
            selector: row => row.application_status || "",
            sortable: true,
            center: true,
            grow: 1.4,
            cell: row => {
                if (!row.application_status) {
                    return <Badge type="light" text={t("articleFilters.notApplied")} pill />;
                }
                const status = APPLICATION_STATUS[row.application_status];
                return (
                    <Badge
                        type={status ? status.badge : "secondary"}
                        text={status ? t(`articleDetail.applicationStatus.${status.key}`) : row.application_status}
                        pill
                    />
                );
            }
        },
        {
            name: t("articleScreen.table.author"),
            selector: row => row.article_created_by,
            sortable: true,
            grow: 1.2,
            cell: row => (
                <span className="text-truncate d-block w-100" title={row.article_created_by_name || "—"}>
                    {row.article_created_by_name || "—"}
                </span>
            )
        },
        {
            name: t("articleScreen.table.date"),
            selector: row => row.article_date || row.article_created_at || "",
            sortable: true,
            grow: 1,
            cell: row => (
                <span className="small text-muted text-nowrap">
                    {row.article_date || (row.article_created_at ? row.article_created_at.split("T")[0] : "—")}
                </span>
            )
        },
        {
            name: t("articleScreen.table.actions"),
            ignoreRowClick: true,
            center: true,
            grow: 1.6,
            cell: row => (
                <div className="table-actions">
                    {
                        app?.permissions["article"]?.includes('view') &&
                        <button
                            type="button"
                            className="btn-table-action btn-table-view"
                            title={t("view")}
                            aria-label={t("view")}
                            onClick={() => navigate(`/article/${row.article_id}`)}
                        >
                            <i className="bi bi-eye"></i>
                        </button>
                    }
                    {
                        app?.permissions["article"]?.includes('update') &&
                        <button
                            type="button"
                            className="btn-table-action btn-table-edit"
                            title={t("edit")}
                            aria-label={t("edit")}
                            onClick={() => navigate(`/article/edit/${row.article_id}`)}
                        >
                            <i className="bi bi-pencil"></i>
                        </button>
                    }
                    {
                        app?.permissions["article"]?.includes('inactive') &&
                        <button
                            type="button"
                            className="btn-table-action btn-table-delete"
                            title={t("articleDeactivate.button")}
                            aria-label={t("articleDeactivate.button")}
                            onClick={() => handleDeactivate(row.article_id)}
                        >
                            <i className="bi bi-slash-circle"></i>
                        </button>
                    }
                </div>
            )
        }
    ];

    return (
        <div className="container-fluid p-4">
            {/* Cabecera de la sección */}
            <div className="d-flex flex-wrap align-items-center justify-content-between mb-4 pb-2 border-bottom gap-3">
                <div>
                    <h2 className="fw-bold mb-1 d-flex align-items-center gap-2">
                        <i className="bi bi-file-earmark-text-fill text-primary"></i>
                        {t("articleScreen.title")}
                    </h2>
                    <p className="text-secondary mb-0">
                        {t("articleScreen.description")}
                    </p>
                </div>
                {
                    app?.permissions["article"]?.includes('create') &&
                    <div className="d-flex gap-2">
                        <button
                            className="btn btn-primary shadow-sm d-flex align-items-center gap-2"
                            onClick={() => navigate("/article/create")}
                        >
                            <i className="bi bi-plus-circle"></i>
                            <span>{t("articleScreen.newArticle")}</span>
                        </button>
                    </div>
                }
            </div>
            {/* Filtros combinables (texto + tópico + estado) */}
            <div className="card shadow-sm mb-3">
                <div className="card-body py-3">
                    <div className="row g-3 align-items-end">
                        <div className="col-12 col-md-4 col-lg-4">
                            <label htmlFor="article-filter-search" className="form-label fw-semibold small mb-1">
                                {t("articleFilters.searchLabel")}
                            </label>
                            <div className="input-group">
                                <span className="input-group-text bg-white">
                                    <i className="bi bi-search text-muted"></i>
                                </span>
                                <input
                                    id="article-filter-search"
                                    type="text"
                                    className="form-control"
                                    placeholder={t("articleFilters.searchPlaceholder")}
                                    value={searchFilter}
                                    onChange={(e) => setSearchFilter(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="col-12 col-md-4 col-lg-3">
                            <label htmlFor="article-filter-topic" className="form-label fw-semibold small mb-1">
                                {t("articleFilters.topicLabel")}
                            </label>
                            <select
                                id="article-filter-topic"
                                className="form-select"
                                value={topicFilter}
                                onChange={(e) => setTopicFilter(e.target.value)}
                            >
                                <option value="">{t("articleFilters.allTopics")}</option>
                                {topicOptions.map((o) => (
                                    <option key={o.value} value={o.value}>{o.label}</option>
                                ))}
                            </select>
                        </div>

                        <div className="col-12 col-md-4 col-lg-3">
                            <label htmlFor="article-filter-status" className="form-label fw-semibold small mb-1">
                                {t("articleFilters.statusLabel")}
                            </label>
                            <select
                                id="article-filter-status"
                                className="form-select"
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                            >
                                <option value="">{t("articleFilters.allStatuses")}</option>
                                <option value={NOT_APPLIED}>{t("articleFilters.notApplied")}</option>
                                {Object.entries(APPLICATION_STATUS).map(([value, status]) => (
                                    <option key={value} value={value}>
                                        {t(`articleDetail.applicationStatus.${status.key}`)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="col-12 col-lg-2 d-flex flex-wrap align-items-center justify-content-between gap-2">
                            {hasActiveFilters ? (
                                <button
                                    type="button"
                                    className="btn btn-outline-secondary d-flex align-items-center gap-1"
                                    onClick={handleClearFilters}
                                >
                                    <i className="bi bi-x-circle"></i>
                                    <span>{t("articleFilters.clear")}</span>
                                </button>
                            ) : (
                                <span />
                            )}
                            <span className="text-muted small ms-auto">
                                {t("articleFilters.foundCount", { count: filteredArticles.length })}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
            {/* Tabla */}
            <div className="border rounded">
                <DataTable
                    columns={columns}
                    data={filteredArticles}
                    pagination
                    paginationPerPage={10}
                    paginationRowsPerPageOptions={[10, 50, 100]}
                    responsive
                    highlightOnHover
                    paginationComponentOptions={{
                        rowsPerPageText: t("tablePagination.rowsPerPage"),
                        rangeSeparatorText: t("tablePagination.of")
                    }}
                    localization={{
                        pagination: {
                            navigationAriaLabel: t("tablePagination.navigation"),
                            firstPageAriaLabel: t("tablePagination.first"),
                            previousPageAriaLabel: t("tablePagination.previous"),
                            nextPageAriaLabel: t("tablePagination.next"),
                            lastPageAriaLabel: t("tablePagination.last")
                        }
                    }}
                    noDataComponent={
                        <div className="py-5 text-center text-muted">
                            <i className="bi bi-file-earmark-x fs-1 d-block mb-2 text-secondary opacity-50"></i>
                            <p className="mb-0">{hasActiveFilters ? t("articleFilters.noResults") : t("articleScreen.empty")}</p>
                        </div>
                    }
                />
            </div>
        </div>
    );
};

export default ArticleScreen;