import { useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import DataTable from "react-data-table-component";
import Swal from "sweetalert2";
import { AppContext } from "../../context/AppContext";
import { useFetch } from "../../hooks/useFetch";
import HandlerApp from "../../utils/HandlerApp";
import { topicName } from "../../utils/topicLabel";
import Badge from "../../components/badges/Badge";

const APPLICATION_STATUS = {
    PENDING: { key: "pending", badge: "secondary" },
    IN_REVIEW: { key: "inReview", badge: "warning" },
    ACEPTADO: { key: "accepted", badge: "info" },
    RECHAZADO: { key: "rejected", badge: "danger" },
    "CON AVAL PARA PRESENTACIÓN": { key: "presentationApproved", badge: "primary" },
    "CON AVAL PARA PUBLICACIÓN": { key: "publicationApproved", badge: "success" },
};

const ApplicationScreen = () => {
    const { t } = useTranslation();
    const { app } = useContext(AppContext);
    const navigate = useNavigate();
    const api = useFetch();
    const handlerApp = HandlerApp();

    const [applications, setApplications] = useState([]);
    const [searchFilter, setSearchFilter] = useState("");
    const [eventFilter, setEventFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    const loadApplications = () => {
        handlerApp.setLoader(true);
        api.get("application")
            .then((res) => {
                if (res.success && Array.isArray(res.data)) {
                    setApplications(res.data);
                } else {
                    setApplications([]);
                    handlerApp.showError(res.message || t("applicationScreen.loadError"));
                }
            })
            .catch(() => {
                setApplications([]);
                handlerApp.showError(t("applicationScreen.loadError"));
            })
            .finally(() => {
                handlerApp.setLoader(false);
            });
    };

    useEffect(() => {
        loadApplications();
    }, [app?.profile]);

    const handleDelete = async (applicationId) => {
        const confirm = await Swal.fire({
            title: t("applicationScreen.deleteTitle"),
            text: t("applicationScreen.deleteWarning"),
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            cancelButtonColor: "#3085d6",
            confirmButtonText: t("applicationScreen.deleteConfirm"),
            cancelButtonText: t("applicationScreen.deleteCancel"),
        });

        if (!confirm.isConfirmed) return;

        handlerApp.setLoader(true);
        api.deleteMethod(`application/${applicationId}/delete`)
            .then((res) => {
                if (res.success) {
                    handlerApp.showOk(t("applicationScreen.deleteSuccess"));
                    loadApplications();
                } else {
                    handlerApp.showError(res.message || t("applicationScreen.deleteError"));
                }
            })
            .catch((error) => {
                handlerApp.showError(error?.message || t("applicationScreen.deleteError"));
            })
            .finally(() => {
                handlerApp.setLoader(false);
            });
    };

    const eventOptions = useMemo(() => {
        const byId = new Map();
        applications.forEach((item) => {
            if (!byId.has(item.event_id)) {
                byId.set(item.event_id, item.event_name);
            }
        });
        return [...byId.entries()].map(([value, label]) => ({
            value: String(value),
            label,
        }));
    }, [applications]);

    const filteredApplications = useMemo(() => {
        const term = searchFilter.trim().toLowerCase();
        return applications.filter((item) => {
            if (term !== "") {
                const haystack = `${item.article_subject} ${item.event_name} ${item.topic_subject}`.toLowerCase();
                if (!haystack.includes(term)) return false;
            }
            if (eventFilter !== "" && String(item.event_id) !== eventFilter) return false;
            if (statusFilter !== "" && item.application_status !== statusFilter) return false;
            return true;
        });
    }, [applications, searchFilter, eventFilter, statusFilter]);

    const hasActiveFilters = searchFilter.trim() !== "" || eventFilter !== "" || statusFilter !== "";

    const columns = [
        {
            name: "ID",
            selector: (row) => row.application_id,
            sortable: true,
            center: true,
            grow: 0.5,
            cell: (row) => `#${row.application_id}`,
        },
        {
            name: t("applicationScreen.table.article"),
            selector: (row) => row.article_subject,
            sortable: true,
            grow: 2.5,
            cell: (row) => (
                <div className="w-100 overflow-hidden py-1">
                    <Link
                        to={`/article/${row.article_id}`}
                        className="d-block text-primary text-truncate text-decoration-none"
                        title={row.article_subject}
                    >
                        {row.article_subject}
                    </Link>
                    <small className="text-muted d-block text-truncate">
                        {topicName(t, row.topic_subject)}
                    </small>
                </div>
            ),
        },
        {
            name: t("applicationScreen.table.event"),
            selector: (row) => row.event_name,
            sortable: true,
            grow: 2,
            cell: (row) => (
                <Link
                    to={`/event/${row.event_id}`}
                    className="text-truncate d-block w-100 text-decoration-none"
                    title={row.event_name}
                >
                    {row.event_name}
                </Link>
            ),
        },
        {
            name: t("applicationScreen.table.status"),
            selector: (row) => row.application_status,
            sortable: true,
            center: true,
            grow: 1.5,
            cell: (row) => {
                const status = APPLICATION_STATUS[row.application_status];
                return (
                    <Badge
                        type={status ? status.badge : "secondary"}
                        text={
                            status
                                ? t(`articleDetail.applicationStatus.${status.key}`)
                                : row.application_status
                        }
                        pill
                    />
                );
            },
        },
        {
            name: t("applicationScreen.table.date"),
            selector: (row) => row.application_created_at || "",
            sortable: true,
            grow: 1,
            cell: (row) => (
                <span className="small text-muted text-nowrap">
                    {row.application_created_at ? row.application_created_at.split("T")[0] : "—"}
                </span>
            ),
        },
        {
            name: t("applicationScreen.table.actions"),
            ignoreRowClick: true,
            center: true,
            grow: 1.2,
            cell: (row) => (
                <div className="table-actions">
                    <button
                        type="button"
                        className="btn-table-action btn-table-view"
                        title={t("view")}
                        aria-label={t("view")}
                        onClick={() => navigate(`/article/${row.article_id}`)}
                    >
                        <i className="bi bi-eye"></i>
                    </button>
                    {app?.permissions?.["application"]?.includes("delete") &&
                        (Number(app?.profile) === 1 ||
                            ["PENDING", "IN_REVIEW"].includes(row.application_status)) && (
                            <button
                                type="button"
                                className="btn-table-action btn-table-delete"
                                title={t("applicationScreen.deleteConfirm")}
                                aria-label={t("applicationScreen.deleteConfirm")}
                                onClick={() => handleDelete(row.application_id)}
                            >
                                <i className="bi bi-trash"></i>
                            </button>
                        )}
                </div>
            ),
        },
    ];

    return (
        <div className="container-fluid p-4">
            <div className="d-flex flex-wrap align-items-center justify-content-between mb-4 pb-2 border-bottom gap-3">
                <div>
                    <h2 className="fw-bold mb-1 d-flex align-items-center gap-2">
                        <i className="bi bi-send-check-fill text-primary"></i>
                        {t("applicationScreen.title")}
                    </h2>
                    <p className="text-secondary mb-0">{t("applicationScreen.description")}</p>
                </div>
            </div>

            <div className="card shadow-sm mb-3">
                <div className="card-body py-3">
                    <div className="row g-3 align-items-end">
                        <div className="col-12 col-md-4">
                            <label htmlFor="application-filter-search" className="form-label fw-semibold small mb-1">
                                {t("applicationScreen.searchLabel")}
                            </label>
                            <input
                                id="application-filter-search"
                                type="text"
                                className="form-control"
                                placeholder={t("applicationScreen.searchPlaceholder")}
                                value={searchFilter}
                                onChange={(e) => setSearchFilter(e.target.value)}
                            />
                        </div>
                        <div className="col-12 col-md-3">
                            <label htmlFor="application-filter-event" className="form-label fw-semibold small mb-1">
                                {t("applicationScreen.eventLabel")}
                            </label>
                            <select
                                id="application-filter-event"
                                className="form-select"
                                value={eventFilter}
                                onChange={(e) => setEventFilter(e.target.value)}
                            >
                                <option value="">{t("applicationScreen.allEvents")}</option>
                                {eventOptions.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="col-12 col-md-3">
                            <label htmlFor="application-filter-status" className="form-label fw-semibold small mb-1">
                                {t("applicationScreen.statusLabel")}
                            </label>
                            <select
                                id="application-filter-status"
                                className="form-select"
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                            >
                                <option value="">{t("articleFilters.allStatuses")}</option>
                                {Object.entries(APPLICATION_STATUS).map(([value, status]) => (
                                    <option key={value} value={value}>
                                        {t(`articleDetail.applicationStatus.${status.key}`)}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="col-12 col-md-2 d-flex align-items-center justify-content-end gap-2">
                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    className="btn btn-outline-secondary"
                                    onClick={() => {
                                        setSearchFilter("");
                                        setEventFilter("");
                                        setStatusFilter("");
                                    }}
                                >
                                    {t("articleFilters.clear")}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="border rounded">
                <DataTable
                    columns={columns}
                    data={filteredApplications}
                    pagination
                    paginationPerPage={10}
                    paginationRowsPerPageOptions={[10, 50, 100]}
                    responsive
                    highlightOnHover
                    paginationComponentOptions={{
                        rowsPerPageText: t("tablePagination.rowsPerPage"),
                        rangeSeparatorText: t("tablePagination.of"),
                    }}
                    noDataComponent={
                        <div className="py-5 text-center text-muted">
                            <i className="bi bi-inbox fs-1 d-block mb-2 text-secondary opacity-50"></i>
                            <p className="mb-0">{t("applicationScreen.empty")}</p>
                        </div>
                    }
                />
            </div>
        </div>
    );
};

export default ApplicationScreen;
