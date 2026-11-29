import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import HandlerApp from "../../utils/HandlerApp";
import { useFetch } from "../../hooks/useFetch";
import { AppContext } from "../../context/AppContext";
import Card from "../../components/cards/Card";
import Modal from "../../components/modals/Modal";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import ButtonSecondary from "../../components/buttons/ButtonSecondary";
import ScheduleFormModal from "./ScheduleFormModal";

const formatEventDate = (isoString) => {
    if (!isoString) return "—";
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return isoString;
    return d.toLocaleString("es-CO", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const arrayMove = (list, fromIdx, toIdx) => {
    const copy = [...list];
    const [removed] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, removed);
    return copy;
};

const EventDetailScreen = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const api = useFetch();
    const handlerApp = HandlerApp();
    const { app } = useContext(AppContext);

    const [eventData, setEventData] = useState(null);
    const [notFound, setNotFound] = useState(false);
    const [allTopics, setAllTopics] = useState([]);

    const [orderedTopics, setOrderedTopics] = useState([]);
    const [topicsDirty, setTopicsDirty] = useState(false);
    const [dragTopicIdx, setDragTopicIdx] = useState(null);

    const [selectedTopicId, setSelectedTopicId] = useState(null);
    const [orderedArticles, setOrderedArticles] = useState([]);
    const [articlesDirty, setArticlesDirty] = useState(false);
    const [dragArticleIdx, setDragArticleIdx] = useState(null);

    const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
    const [editingSchedule, setEditingSchedule] = useState(null);
    const [deletingSchedule, setDeletingSchedule] = useState(null);

    const eventPermissions = app?.permissions?.["event"] || [];
    const canCreate = eventPermissions.includes("create");
    const canUpdate = eventPermissions.includes("update");
    const canDelete = eventPermissions.includes("delete");

    const loadEventDetail = useCallback(async () => {
        handlerApp.setLoader(true);
        try {
            const [eventRes, topicsRes] = await Promise.all([
                api.get(`event/${id}`),
                api.get("topic").catch(() => null), // un fallo de permisos en tópicos no debe tumbar el detalle
            ]);

            if (topicsRes?.success && Array.isArray(topicsRes.data)) {
                setAllTopics(
                    topicsRes.data.map((t) => ({
                        value: String(t.topic_id),
                        label: t.topic_subject,
                    }))
                );
            }

            if (eventRes?.success && eventRes.data) {
                const detail = eventRes.data;
                setNotFound(false);
                setEventData(detail);

                const topicsList = Array.isArray(detail.topics) ? detail.topics : [];
                setOrderedTopics(topicsList);
                setTopicsDirty(false);

                const assignableTopics = topicsList.filter((t) => t.topic_id !== null);
                setSelectedTopicId((prev) => {
                    if (prev !== null && assignableTopics.some((t) => t.topic_id === prev)) {
                        return prev;
                    }
                    return assignableTopics.length > 0 ? assignableTopics[0].topic_id : null;
                });
            } else {
                setNotFound(true);
                setEventData(null);
            }
        } catch (err) {
            // useFetch rechaza los HTTP 404: mostramos la pantalla de "no encontrado" en vez de quedar en blanco
            setNotFound(true);
            setEventData(null);
            handlerApp.showError(err.message);
        } finally {
            handlerApp.setLoader(false);
        }
    }, [id]);

    useEffect(() => {
        loadEventDetail();
    }, [loadEventDetail]);

    const activeTopic = useMemo(() => {
        if (selectedTopicId === null) return null;
        return orderedTopics.find((t) => t.topic_id === selectedTopicId) || null;
    }, [orderedTopics, selectedTopicId]);

    useEffect(() => {
        if (activeTopic && Array.isArray(activeTopic.articles)) {
            setOrderedArticles(activeTopic.articles);
        } else {
            setOrderedArticles([]);
        }
        setArticlesDirty(false);
    }, [activeTopic]);

    // --- Handlers de ordenamiento de Tópicos ---
    const moveTopic = (fromIdx, toIdx) => {
        if (toIdx < 0 || toIdx >= orderedTopics.length || fromIdx === toIdx) return;
        setOrderedTopics((prev) => arrayMove(prev, fromIdx, toIdx));
        setTopicsDirty(true);
    };

    const handleSaveTopicsOrder = async () => {
        const topicIds = orderedTopics
            .map((t) => t.topic_id)
            .filter((tid) => tid !== null && tid !== undefined);

        if (topicIds.length === 0) return;

        handlerApp.setLoader(true);
        try {
            const res = await api.put(`event/${id}/schedule/reorder-topics`, {
                topic_ids: topicIds,
            });
            handlerApp.setLoader(false);
            if (res.success) {
                await handlerApp.showOk(res.message);
                await loadEventDetail();
            } else {
                handlerApp.showError(res.message);
            }
        } catch (err) {
            handlerApp.setLoader(false);
            handlerApp.showError(err.message);
        }
    };

    // --- Handlers de ordenamiento de Artículos del Tópico seleccionado ---
    const moveArticle = (fromIdx, toIdx) => {
        if (toIdx < 0 || toIdx >= orderedArticles.length || fromIdx === toIdx) return;
        setOrderedArticles((prev) => arrayMove(prev, fromIdx, toIdx));
        setArticlesDirty(true);
    };

    const handleSaveArticlesOrder = async () => {
        if (!activeTopic?.topic_id || orderedArticles.length === 0) return;

        handlerApp.setLoader(true);
        try {
            const res = await api.put(
                `event/${id}/topic/${activeTopic.topic_id}/reorder-articles`,
                {
                    article_ids: orderedArticles.map((a) => a.article_id),
                }
            );
            handlerApp.setLoader(false);
            if (res.success) {
                await handlerApp.showOk(res.message);
                await loadEventDetail();
            } else {
                handlerApp.showError(res.message);
            }
        } catch (err) {
            handlerApp.setLoader(false);
            handlerApp.showError(err.message);
        }
    };

    // --- Handlers CRUD de Franjas (Schedule) ---
    const handleSaveSchedule = async (formPayload) => {
        handlerApp.setLoader(true);
        try {
            const res = editingSchedule
                ? await api.put(`schedule/${editingSchedule.schedule_id}/update`, formPayload)
                : await api.post("schedule/create", {
                      event_id: Number(id),
                      ...formPayload,
                  });
            handlerApp.setLoader(false);

            if (res.success) {
                setScheduleModalOpen(false);
                setEditingSchedule(null);
                await handlerApp.showOk(res.message);
                await loadEventDetail();
            } else {
                handlerApp.showError(res.message);
            }
        } catch (err) {
            handlerApp.setLoader(false);
            handlerApp.showError(err.message);
        }
    };

    const handleConfirmDeleteSchedule = async () => {
        if (!deletingSchedule) return;
        const scheduleId = deletingSchedule.schedule_id;
        handlerApp.setLoader(true);
        try {
            const res = await api.deleteMethod(`schedule/${scheduleId}/delete`);
            setDeletingSchedule(null);
            handlerApp.setLoader(false);
            if (res.success) {
                await handlerApp.showOk(res.message);
                await loadEventDetail();
            } else {
                handlerApp.showError(res.message);
            }
        } catch (err) {
            setDeletingSchedule(null);
            handlerApp.setLoader(false);
            handlerApp.showError(err.message);
        }
    };

    if (notFound) {
        return (
            <div className="container-fluid p-4">
                <div className="alert alert-warning shadow-sm d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
                    <div>
                        <i className="bi bi-exclamation-triangle-fill me-2"></i>
                        No se encontró ningún evento con el identificador <strong>#{id}</strong>.
                    </div>
                    <ButtonSecondary label="Volver a Eventos" onClick={() => navigate("/event")} />
                </div>
            </div>
        );
    }

    if (!eventData) return null;

    const schedules = Array.isArray(eventData.schedules) ? eventData.schedules : [];

    return (
        <div className="container-fluid p-3 p-md-4">
            {/* Cabecera */}
            <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between mb-4 pb-3 border-bottom gap-3">
                <div className="d-flex align-items-center gap-3">
                    <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{ width: "38px", height: "38px" }}
                        onClick={() => navigate("/event")}
                        title="Volver al listado de eventos"
                    >
                        <i className="bi bi-arrow-left fs-5"></i>
                    </button>
                    <div>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                            <h3 className="fw-bold mb-0 text-dark">{eventData.event_name}</h3>
                            <span className="badge bg-primary">Evento #{eventData.event_id}</span>
                        </div>
                        <div className="small text-muted mt-1 d-flex flex-wrap gap-3">
                            <span>
                                <i className="bi bi-calendar-event me-1 text-primary"></i>
                                {formatEventDate(eventData.event_date)}
                            </span>
                            {eventData.event_address && (
                                <span>
                                    <i className="bi bi-geo-alt me-1 text-danger"></i>
                                    {eventData.event_address}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="d-flex align-items-center gap-2 flex-wrap">
                    <ButtonSecondary
                        label="Volver a Eventos"
                        onClick={() => navigate("/event")}
                    />
                    {canCreate && (
                        <ButtonPrimary
                            label="+ Agregar Franja / Tópico"
                            onClick={() => {
                                setEditingSchedule(null);
                                setScheduleModalOpen(true);
                            }}
                        />
                    )}
                </div>
            </div>

            {eventData.event_description && (
                <div className="alert alert-light border mb-4">
                    <strong className="small text-uppercase text-muted d-block mb-1">
                        Descripción del Evento
                    </strong>
                    <p className="mb-0 text-dark">{eventData.event_description}</p>
                </div>
            )}

            {/* Sección principal: Orden de Tópicos vs Detalle de Tópico y Artículos */}
            <div className="row g-4">
                {/* Columna Izquierda: Tópicos en el Evento (reordenables) */}
                <div className="col-12 col-lg-5">
                    <Card
                        title={`Tópicos del Evento (${orderedTopics.length})`}
                        outline
                        outlineColor="primary"
                    >
                        <p className="small text-muted mb-3">
                            Selecciona un tópico para ver y ordenar sus artículos, o reordena los tópicos para ajustar la agenda del evento.
                        </p>

                        {orderedTopics.length === 0 ? (
                            <div className="text-center py-4 text-muted border rounded bg-light">
                                <i className="bi bi-journal-x fs-2 d-block mb-2 opacity-50"></i>
                                <p className="small mb-2">Aún no hay tópicos programados en este evento.</p>
                                {canCreate && (
                                    <button
                                        type="button"
                                        className="btn btn-outline-primary btn-sm"
                                        onClick={() => {
                                            setEditingSchedule(null);
                                            setScheduleModalOpen(true);
                                        }}
                                    >
                                        <i className="bi bi-plus-circle me-1"></i>Programar primer tópico
                                    </button>
                                )}
                            </div>
                        ) : (
                            <>
                                <div className="list-group mb-3">
                                    {orderedTopics.map((topic, idx) => {
                                        const isSelected =
                                            topic.topic_id !== null && topic.topic_id === selectedTopicId;
                                        return (
                                            <div
                                                key={topic.topic_id ?? `none-${idx}`}
                                                draggable={canUpdate && orderedTopics.length > 1}
                                                onDragStart={(e) => {
                                                    e.dataTransfer.effectAllowed = "move";
                                                    e.dataTransfer.setData("text/plain", String(idx)); // requerido por Firefox
                                                    setDragTopicIdx(idx);
                                                }}
                                                onDragEnd={() => setDragTopicIdx(null)}
                                                onDragOver={(e) => e.preventDefault()}
                                                onDrop={() => {
                                                    if (dragTopicIdx !== null) {
                                                        moveTopic(dragTopicIdx, idx);
                                                        setDragTopicIdx(null);
                                                    }
                                                }}
                                                onClick={() => {
                                                    if (topic.topic_id !== null) {
                                                        setSelectedTopicId(topic.topic_id);
                                                    }
                                                }}
                                                className={`list-group-item list-group-item-action d-flex align-items-center justify-content-between gap-2 ${
                                                    isSelected ? "active" : ""
                                                }`}
                                                style={{ cursor: "pointer" }}
                                            >
                                                <div className="d-flex align-items-center gap-2 overflow-hidden">
                                                    {canUpdate && (
                                                        <i
                                                            className={`bi bi-grip-vertical ${
                                                                isSelected ? "text-white-50" : "text-muted"
                                                            }`}
                                                            title="Arrastrar para reordenar"
                                                        ></i>
                                                    )}
                                                    <span
                                                        className={`badge rounded-pill ${
                                                            isSelected
                                                                ? "bg-white text-primary"
                                                                : "bg-primary text-white"
                                                        }`}
                                                    >
                                                        #{idx + 1}
                                                    </span>
                                                    <div className="text-truncate">
                                                        <div className="fw-semibold text-truncate">
                                                            {topic.topic_subject}
                                                        </div>
                                                        <small
                                                            className={
                                                                isSelected ? "text-white-50" : "text-muted"
                                                            }
                                                        >
                                                            <i className="bi bi-clock me-1"></i>
                                                            {topic.start_hour || "—"} ·{" "}
                                                            {topic.slots?.length || 0} franja(s) ·{" "}
                                                            {topic.articles?.length || 0} artículo(s)
                                                        </small>
                                                    </div>
                                                </div>

                                                {canUpdate && orderedTopics.length > 1 && (
                                                    <div
                                                        className="btn-group btn-group-sm flex-shrink-0"
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        <button
                                                            type="button"
                                                            className={`btn ${
                                                                isSelected
                                                                    ? "btn-outline-light"
                                                                    : "btn-outline-secondary"
                                                            }`}
                                                            disabled={idx === 0}
                                                            title="Subir tópico"
                                                            onClick={() => moveTopic(idx, idx - 1)}
                                                        >
                                                            <i className="bi bi-arrow-up"></i>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className={`btn ${
                                                                isSelected
                                                                    ? "btn-outline-light"
                                                                    : "btn-outline-secondary"
                                                            }`}
                                                            disabled={idx === orderedTopics.length - 1}
                                                            title="Bajar tópico"
                                                            onClick={() => moveTopic(idx, idx + 1)}
                                                        >
                                                            <i className="bi bi-arrow-down"></i>
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>

                                {canUpdate && topicsDirty && (
                                    <div className="d-flex justify-content-end gap-2">
                                        <ButtonSecondary
                                            label="Descartar"
                                            className="btn-sm"
                                            onClick={() => {
                                                setOrderedTopics(eventData.topics || []);
                                                setTopicsDirty(false);
                                            }}
                                        />
                                        <ButtonPrimary
                                            label="Guardar orden de tópicos"
                                            className="btn-sm"
                                            onClick={handleSaveTopicsOrder}
                                        />
                                    </div>
                                )}
                            </>
                        )}
                    </Card>
                </div>

                {/* Columna Derecha: Detalle del Tópico Seleccionado y Orden de sus Artículos */}
                <div className="col-12 col-lg-7">
                    <Card
                        title={
                            activeTopic
                                ? `Detalle de Tópico: ${activeTopic.topic_subject}`
                                : "Detalle de Tópico y Artículos"
                        }
                        outline
                        outlineColor="info"
                    >
                        {!activeTopic ? (
                            <div className="text-center py-5 text-muted">
                                <i className="bi bi-hand-index-thumb fs-2 d-block mb-2 opacity-50"></i>
                                <p className="mb-0">
                                    Selecciona un tópico en el panel izquierdo para ver su detalle y ordenar sus artículos.
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="mb-3 pb-3 border-bottom">
                                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                                        <h5 className="fw-bold text-primary mb-0">
                                            {activeTopic.topic_subject}
                                        </h5>
                                        <span className="badge bg-light text-dark border">
                                            <i className="bi bi-clock me-1 text-primary"></i>
                                            Horario: {activeTopic.start_hour || "—"}
                                            {activeTopic.end_hour && activeTopic.end_hour !== activeTopic.start_hour
                                                ? ` - ${activeTopic.end_hour}`
                                                : ""}
                                        </span>
                                    </div>
                                    <p className="text-muted small mb-0">
                                        {activeTopic.topic_description || "Sin descripción adicional para este tópico."}
                                    </p>
                                </div>

                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <h6 className="fw-bold mb-0">
                                        Artículos del Tópico ({orderedArticles.length})
                                    </h6>
                                    {canUpdate && orderedArticles.length > 1 && (
                                        <small className="text-muted">
                                            Arrastra o usa las flechas para definir el orden de presentación
                                        </small>
                                    )}
                                </div>

                                {orderedArticles.length === 0 ? (
                                    <div className="text-center py-4 text-muted border rounded bg-light">
                                        <i className="bi bi-file-earmark-text fs-2 d-block mb-2 opacity-50"></i>
                                        <p className="small mb-0">
                                            No hay artículos activos asociados a este tópico.
                                        </p>
                                    </div>
                                ) : (
                                    <>
                                        <div className="list-group mb-3">
                                            {orderedArticles.map((art, idx) => (
                                                <div
                                                    key={art.article_id}
                                                    draggable={canUpdate && orderedArticles.length > 1}
                                                    onDragStart={(e) => {
                                                        e.dataTransfer.effectAllowed = "move";
                                                        e.dataTransfer.setData("text/plain", String(idx)); // requerido por Firefox
                                                        setDragArticleIdx(idx);
                                                    }}
                                                    onDragEnd={() => setDragArticleIdx(null)}
                                                    onDragOver={(e) => e.preventDefault()}
                                                    onDrop={() => {
                                                        if (dragArticleIdx !== null) {
                                                            moveArticle(dragArticleIdx, idx);
                                                            setDragArticleIdx(null);
                                                        }
                                                    }}
                                                    className="list-group-item d-flex align-items-center justify-content-between gap-2"
                                                >
                                                    <div className="d-flex align-items-center gap-2 overflow-hidden">
                                                        {canUpdate && (
                                                            <i
                                                                className="bi bi-grip-vertical text-muted"
                                                                title="Arrastrar para reordenar"
                                                            ></i>
                                                        )}
                                                        <span className="badge bg-secondary rounded-pill">
                                                            {idx + 1}
                                                        </span>
                                                        <div className="text-truncate">
                                                            <Link
                                                                to={`/article/${art.article_id}`}
                                                                className="fw-semibold text-primary text-decoration-none d-block text-truncate"
                                                            >
                                                                {art.article_subject}
                                                            </Link>
                                                            <small className="text-muted d-block text-truncate">
                                                                {art.article_description || `Artículo #${art.article_id}`}
                                                            </small>
                                                        </div>
                                                    </div>

                                                    <div className="d-flex align-items-center gap-2 flex-shrink-0">
                                                        <span className="badge bg-light text-dark border">
                                                            {art.article_status || "PENDING"}
                                                        </span>

                                                        {canUpdate && orderedArticles.length > 1 && (
                                                            <div className="btn-group btn-group-sm">
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-outline-secondary"
                                                                    disabled={idx === 0}
                                                                    title="Subir artículo"
                                                                    onClick={() => moveArticle(idx, idx - 1)}
                                                                >
                                                                    <i className="bi bi-arrow-up"></i>
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-outline-secondary"
                                                                    disabled={idx === orderedArticles.length - 1}
                                                                    title="Bajar artículo"
                                                                    onClick={() => moveArticle(idx, idx + 1)}
                                                                >
                                                                    <i className="bi bi-arrow-down"></i>
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {canUpdate && articlesDirty && (
                                            <div className="d-flex justify-content-end gap-2">
                                                <ButtonSecondary
                                                    label="Descartar"
                                                    className="btn-sm"
                                                    onClick={() => {
                                                        setOrderedArticles(activeTopic.articles || []);
                                                        setArticlesDirty(false);
                                                    }}
                                                />
                                                <ButtonPrimary
                                                    label="Guardar orden de artículos"
                                                    className="btn-sm"
                                                    onClick={handleSaveArticlesOrder}
                                                />
                                            </div>
                                        )}
                                    </>
                                )}
                            </>
                        )}
                    </Card>
                </div>
            </div>

            {/* Tabla inferior: Franjas horarias exactas del Schedule */}
            <div className="mt-4">
                <Card
                    title={`Cronograma Detallado / Franjas Horarias (${schedules.length})`}
                    outline
                    outlineColor="secondary"
                >
                    {schedules.length === 0 ? (
                        <p className="text-muted small mb-0">
                            No hay franjas horarias registradas para este evento.
                        </p>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-hover align-middle mb-0">
                                <thead className="table-light">
                                    <tr>
                                        <th style={{ width: "110px" }}>Hora</th>
                                        <th>Tópico</th>
                                        <th>Descripción</th>
                                        {(canUpdate || canDelete) && (
                                            <th className="text-center" style={{ width: "130px" }}>
                                                Acciones
                                            </th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody>
                                    {schedules.map((slot) => (
                                        <tr key={slot.schedule_id}>
                                            <td>
                                                <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 fs-6 fw-semibold">
                                                    {slot.schedule_hour_short || slot.schedule_hour}
                                                </span>
                                            </td>
                                            <td className="fw-semibold">
                                                {slot.topic_subject || "Sin tópico"}
                                            </td>
                                            <td className="text-muted small">
                                                {slot.topic_description || "—"}
                                            </td>
                                            {(canUpdate || canDelete) && (
                                                <td className="text-center">
                                                    <div className="table-actions justify-content-center">
                                                        {canUpdate && (
                                                            <button
                                                                type="button"
                                                                className="btn-table-action btn-table-edit"
                                                                title="Editar franja"
                                                                onClick={() => {
                                                                    setEditingSchedule(slot);
                                                                    setScheduleModalOpen(true);
                                                                }}
                                                            >
                                                                <i className="bi bi-pencil"></i>
                                                            </button>
                                                        )}
                                                        {canDelete && (
                                                            <button
                                                                type="button"
                                                                className="btn-table-action btn-table-delete"
                                                                title="Eliminar franja"
                                                                onClick={() => setDeletingSchedule(slot)}
                                                            >
                                                                <i className="bi bi-trash"></i>
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Card>
            </div>

            {/* Modal Crear / Editar Franja */}
            <ScheduleFormModal
                show={scheduleModalOpen}
                onClose={() => {
                    setScheduleModalOpen(false);
                    setEditingSchedule(null);
                }}
                topics={allTopics}
                initialSchedule={editingSchedule}
                onSubmitSchedule={handleSaveSchedule}
            />

            {/* Modal Eliminar Franja */}
            <Modal
                show={Boolean(deletingSchedule)}
                onClose={() => setDeletingSchedule(null)}
                title="Confirmar Eliminación de Franja"
                size="md"
                footer={
                    <>
                        <ButtonSecondary label="Cancelar" onClick={() => setDeletingSchedule(null)} />
                        <button
                            type="button"
                            className="btn btn-danger d-flex align-items-center gap-1 shadow-sm"
                            onClick={handleConfirmDeleteSchedule}
                        >
                            <i className="bi bi-trash-fill"></i>
                            <span>Sí, eliminar</span>
                        </button>
                    </>
                }
            >
                {deletingSchedule && (
                    <div className="text-center py-3">
                        <div className="text-danger mb-3">
                            <i className="bi bi-exclamation-triangle-fill" style={{ fontSize: "2.5rem" }}></i>
                        </div>
                        <p className="text-muted mb-0">
                            ¿Eliminar la franja de las{" "}
                            <strong>{deletingSchedule.schedule_hour_short}</strong> (
                            <strong>{deletingSchedule.topic_subject || "Sin tópico"}</strong>)?
                        </p>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default EventDetailScreen;