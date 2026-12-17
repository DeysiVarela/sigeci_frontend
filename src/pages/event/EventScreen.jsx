import { useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import DataTable from "react-data-table-component";
import HandlerApp from "../../utils/HandlerApp";
import { useFetch } from "../../hooks/useFetch";
import { AppContext } from "../../context/AppContext";
import Modal from "../../components/modals/Modal";
import ButtonSecondary from "../../components/buttons/ButtonSecondary";
import EventCalendarView from "./EventCalendarView";
import EventFormModal from "./EventFormModal";

const formatEventDate = (isoString, locale = "es-CO") => {
    if (!isoString) return "—";
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return isoString;
    return d.toLocaleString(locale, {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const EventScreen = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const api = useFetch();
    const handlerApp = HandlerApp();
    const { app } = useContext(AppContext);

    const currentLocale = (i18n.language || "es").startsWith("en") ? "en-US" : "es-CO";

    const [events, setEvents] = useState([]);
    const [viewMode, setViewMode] = useState("table"); // "table" | "calendar"
    const [search, setSearch] = useState("");
    const [formModalOpen, setFormModalOpen] = useState(false);
    const [editingEvent, setEditingEvent] = useState(null);
    const [deletingEvent, setDeletingEvent] = useState(null);

    const eventPermissions = app?.permissions?.["event"] || [];
    const canView = eventPermissions.includes("view");
    const canCreate = eventPermissions.includes("create");
    const canUpdate = eventPermissions.includes("update");
    const canDelete = eventPermissions.includes("delete");

    const getEvents = () => {
        handlerApp.setLoader(true);
        api.get("event")
            .then((res) => {
                if (res.success && Array.isArray(res.data)) {
                    setEvents(res.data);
                } else {
                    setEvents([]);
                }
            })
            .catch(() => {
                setEvents([]);
                handlerApp.showError(t("feedback.events.loadError"));
            })
            .finally(() => {
                handlerApp.setLoader(false);
            });
    };

    useEffect(() => {
        getEvents();
    }, [app?.profile]);

    const filteredEvents = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return events;
        return events.filter(
            (ev) =>
                (ev.event_name || "").toLowerCase().includes(term) ||
                (ev.event_description || "").toLowerCase().includes(term) ||
                (ev.event_address || "").toLowerCase().includes(term)
        );
    }, [events, search]);

    const handleOpenCreate = () => {
        setEditingEvent(null);
        setFormModalOpen(true);
    };

    const handleOpenEdit = (ev) => {
        setEditingEvent(ev);
        setFormModalOpen(true);
    };

    const handleSaveEvent = async (payload) => {
        handlerApp.setLoader(true);
        try {
            const res = editingEvent
                ? await api.put(`event/${editingEvent.event_id}/update`, payload)
                : await api.post("event/create", payload);
            handlerApp.setLoader(false);

            if (res.success) {
                setFormModalOpen(false);
                setEditingEvent(null);
                await handlerApp.showOk(t(editingEvent ? "feedback.events.updateSuccess" : "feedback.events.createSuccess"));
                getEvents();
            } else {
                handlerApp.showError(t("feedback.events.saveError"));
            }
        } catch {
            handlerApp.setLoader(false);
            handlerApp.showError(t("feedback.events.saveError"));
        }
    };

    const handleConfirmDelete = async () => {
        if (!deletingEvent) return;
        const targetId = deletingEvent.event_id;
        handlerApp.setLoader(true);
        try {
            const res = await api.deleteMethod(`event/${targetId}/delete`);
            setDeletingEvent(null);
            handlerApp.setLoader(false);
            if (res.success) {
                await handlerApp.showOk(t("feedback.events.deleteSuccess"));
                getEvents();
            } else {
                handlerApp.showError(t("feedback.events.deleteError"));
            }
        } catch {
            setDeletingEvent(null);
            handlerApp.setLoader(false);
            handlerApp.showError(t("feedback.events.deleteError"));
        }
    };

    const columns = [
        {
            name: t("eventScreen.table.id"),
            selector: (row) => row.event_id,
            sortable: true,
            center: true,
            grow: 0.4,
            cell: (row) => `#${row.event_id}`,
        },
        {
            name: t("eventScreen.table.event"),
            selector: (row) => row.event_name,
            sortable: true,
            grow: 2.5,
            cell: (row) => (
                <div className="w-100 overflow-hidden py-1">
                    <Link
                        to={`/event/${row.event_id}`}
                        className="d-block text-primary fw-semibold text-truncate text-decoration-none"
                        title={row.event_name}
                    >
                        {row.event_name}
                    </Link>
                    <small className="text-muted d-block text-truncate" title={row.event_description || ""}>
                        {row.event_description || t("eventScreen.noDescription")}
                    </small>
                </div>
            ),
        },
        {
            name: t("eventScreen.table.location"),
            selector: (row) => row.event_address || "",
            sortable: true,
            grow: 1.5,
            cell: (row) => (
                <span className="text-truncate d-block w-100" title={row.event_address || "—"}>
                    <i className="bi bi-geo-alt text-secondary me-1"></i>
                    {row.event_address || "—"}
                </span>
            ),
        },
        {
            name: t("eventScreen.table.dateTime"),
            selector: (row) => row.event_date || "",
            sortable: true,
            grow: 1.5,
            cell: (row) => (
                <span className="small text-nowrap">
                    <i className="bi bi-clock text-primary me-1"></i>
                    {formatEventDate(row.event_date, currentLocale)}
                </span>
            ),
        },
        {
            name: t("eventScreen.table.schedule"),
            selector: (row) => row.schedule_count ?? 0,
            sortable: true,
            center: true,
            grow: 0.9,
            cell: (row) => (
                <span className="badge bg-light text-dark border">
                    {t("eventScreen.slotsCount", { count: row.schedule_count ?? 0 })}
                </span>
            ),
        },
        {
            name: t("eventScreen.table.actions"),
            ignoreRowClick: true,
            center: true,
            grow: 1.4,
            cell: (row) => (
                <div className="table-actions">
                    {canView && (
                        <button
                            type="button"
                            className="btn-table-action btn-table-view"
                            title={t("eventScreen.actions.view")}
                            aria-label={t("eventScreen.actions.view")}
                            onClick={() => navigate(`/event/${row.event_id}`)}
                        >
                            <i className="bi bi-eye"></i>
                        </button>
                    )}
                    {canUpdate && (
                        <button
                            type="button"
                            className="btn-table-action btn-table-edit"
                            title={t("eventScreen.actions.edit")}
                            aria-label={t("eventScreen.actions.edit")}
                            onClick={() => handleOpenEdit(row)}
                        >
                            <i className="bi bi-pencil"></i>
                        </button>
                    )}
                    {canDelete && (
                        <button
                            type="button"
                            className="btn-table-action btn-table-delete"
                            title={t("eventScreen.actions.delete")}
                            aria-label={t("eventScreen.actions.delete")}
                            onClick={() => setDeletingEvent(row)}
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
            {/* Cabecera */}
            <div className="d-flex flex-wrap align-items-center justify-content-between mb-4 pb-2 border-bottom gap-3">
                <div>
                    <h2 className="fw-bold mb-1 d-flex align-items-center gap-2">
                        <i className="bi bi-calendar-event-fill text-primary"></i>
                        {t("eventScreen.title")}
                    </h2>
                    <p className="text-secondary mb-0">
                        {t("eventScreen.description")}
                    </p>
                </div>

                <div className="d-flex flex-wrap align-items-center gap-2">
                    <div className="btn-group shadow-sm" role="group" aria-label="View mode">
                        <button
                            type="button"
                            className={`btn btn-sm d-flex align-items-center gap-1 ${
                                viewMode === "table" ? "btn-primary" : "btn-outline-primary"
                            }`}
                            onClick={() => setViewMode("table")}
                        >
                            <i className="bi bi-table"></i>
                            <span>{t("eventScreen.tableView")}</span>
                        </button>
                        <button
                            type="button"
                            className={`btn btn-sm d-flex align-items-center gap-1 ${
                                viewMode === "calendar" ? "btn-primary" : "btn-outline-primary"
                            }`}
                            onClick={() => setViewMode("calendar")}
                        >
                            <i className="bi bi-calendar3"></i>
                            <span>{t("eventScreen.calendarView")}</span>
                        </button>
                    </div>

                    {canCreate && (
                        <button
                            type="button"
                            className="btn btn-primary btn-sm shadow-sm d-flex align-items-center gap-2 py-2 px-3"
                            onClick={handleOpenCreate}
                        >
                            <i className="bi bi-plus-circle"></i>
                            <span>{t("eventScreen.newEvent")}</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Barra de búsqueda */}
            <div className="row mb-3">
                <div className="col-md-5 col-lg-4">
                    <div className="input-group">
                        <span className="input-group-text bg-white">
                            <i className="bi bi-search text-muted"></i>
                        </span>
                        <input
                            type="text"
                            className="form-control"
                            placeholder={t("eventScreen.searchPlaceholder")}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                        {search && (
                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={() => setSearch("")}
                            >
                                <i className="bi bi-x-lg"></i>
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Vista seleccionada */}
            {viewMode === "table" ? (
                <div className="border rounded bg-white">
                    <DataTable
                        columns={columns}
                        data={filteredEvents}
                        pagination
                        paginationPerPage={10}
                        paginationRowsPerPageOptions={[10, 25, 50]}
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
                        responsive
                        highlightOnHover
                        noDataComponent={
                            <div className="py-5 text-center text-muted">
                                <i className="bi bi-calendar-x fs-1 d-block mb-2 text-secondary opacity-50"></i>
                                <p className="mb-0">{t("eventScreen.noEvents")}</p>
                            </div>
                        }
                    />
                </div>
            ) : (
                <EventCalendarView
                    events={filteredEvents}
                    canEdit={canUpdate}
                    onEditEvent={handleOpenEdit}
                />
            )}

            {/* Modal Crear / Editar */}
            <EventFormModal
                show={formModalOpen}
                onClose={() => {
                    setFormModalOpen(false);
                    setEditingEvent(null);
                }}
                initialEvent={editingEvent}
                onSubmitEvent={handleSaveEvent}
            />

            {/* Modal Eliminar */}
            <Modal
                show={Boolean(deletingEvent)}
                onClose={() => setDeletingEvent(null)}
                title={t("eventScreen.deleteModal.title")}
                size="md"
                footer={
                    <>
                        <ButtonSecondary label={t("eventScreen.deleteModal.cancel")} onClick={() => setDeletingEvent(null)} />
                        <button
                            type="button"
                            className="btn btn-danger d-flex align-items-center gap-1 shadow-sm"
                            onClick={handleConfirmDelete}
                        >
                            <i className="bi bi-trash-fill"></i>
                            <span>{t("eventScreen.deleteModal.confirm")}</span>
                        </button>
                    </>
                }
            >
                {deletingEvent && (
                    <div className="text-center py-3">
                        <div className="text-danger mb-3">
                            <i className="bi bi-exclamation-triangle-fill" style={{ fontSize: "3rem" }}></i>
                        </div>
                        <h5 className="fw-bold text-dark">{t("eventScreen.deleteModal.question")}</h5>
                        <p className="text-muted px-3 mb-0">
                            {t("eventScreen.deleteModal.warningPrefix")}{" "}
                            <strong>{deletingEvent.event_name}</strong>{" "}
                            {t("eventScreen.deleteModal.warningSuffix")}
                        </p>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default EventScreen;