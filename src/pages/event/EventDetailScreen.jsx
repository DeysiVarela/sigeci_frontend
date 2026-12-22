import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import HandlerApp from "../../utils/HandlerApp";
import { topicName, topicDescription } from "../../utils/topicLabel";
import { useFetch } from "../../hooks/useFetch";
import { AppContext } from "../../context/AppContext";
import Card from "../../components/cards/Card";
import Modal from "../../components/modals/Modal";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import ButtonSecondary from "../../components/buttons/ButtonSecondary";
import ScheduleFormModal from "./ScheduleFormModal";

const formatEventDate = (isoString, locale = "es-CO") => {
    if (!isoString) return "—";
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return isoString;
    return d.toLocaleString(locale, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const toBogotaDate = (isoString) => {
    if (!isoString) return "";
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "";
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Bogota",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    })
        .formatToParts(date)
        .reduce((dateParts, part) => {
            dateParts[part.type] = part.value;
            return dateParts;
        }, {});
    return `${parts.year}-${parts.month}-${parts.day}`;
};

const arrayMove = (list, fromIdx, toIdx) => {
    const copy = [...list];
    const [removed] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, removed);
    return copy;
};

const EventDetailScreen = () => {
    const { t, i18n } = useTranslation();
    const { id } = useParams();
    const navigate = useNavigate();
    const api = useFetch();
    const handlerApp = HandlerApp();
    const { app } = useContext(AppContext);

    const currentLocale = (i18n.language || "es").startsWith("en") ? "en-US" : "es-CO";

    const [eventData, setEventData] = useState(null);
    const [notFound, setNotFound] = useState(false);
    const [scheduleLoadError, setScheduleLoadError] = useState(false);
    const [selectedScheduleDate, setSelectedScheduleDate] = useState("");
    const [allTopics, setAllTopics] = useState([]);
    const topicOptions = useMemo(
        () => allTopics.map((option) => ({ ...option, label: topicName(t, option.label) })),
        [allTopics, t]
    );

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

    const loadEventDetail = useCallback(async (preferredDate = "") => {
        handlerApp.setLoader(true);
        try {
            const [eventRes, topicsRes] = await Promise.all([
                api.get(`event/${id}`),
                api.get("topic").catch(() => null),
            ]);

            if (topicsRes?.success && Array.isArray(topicsRes.data)) {
                setAllTopics(
                    topicsRes.data.map((tp) => ({
                        value: String(tp.topic_id),
                        label: tp.topic_subject,
                    }))
                );
            }

            if (eventRes?.success && eventRes.data) {
                const detail = eventRes.data;
                let schedulesRes;
                try {
                    schedulesRes = await api.get(`event/${id}/schedule`);
                } catch {
                    schedulesRes = null;
                }
                const scheduleLoaded =
                    schedulesRes?.success &&
                    Array.isArray(schedulesRes.data) &&
                    Array.isArray(schedulesRes.topics);
                setScheduleLoadError(!scheduleLoaded);
                if (!scheduleLoaded) {
                    handlerApp.showError(
                        i18n.t("eventScreen.detail.scheduleLoadError")
                    );
                }

                setNotFound(false);
                setEventData({
                    ...detail,
                    schedules: scheduleLoaded ? schedulesRes.data : [],
                    topics: scheduleLoaded ? schedulesRes.topics : [],
                });

                const topicsList = scheduleLoaded ? schedulesRes.topics : [];
                const startDate = toBogotaDate(detail.event_date);
                const endDate = detail.event_end_date || startDate;
                const targetDate =
                    preferredDate >= startDate && preferredDate <= endDate
                        ? preferredDate
                        : startDate;
                setSelectedScheduleDate(targetDate);
                const dateTopics = topicsList.filter(
                    (topic) => topic.schedule_date === targetDate
                );
                setOrderedTopics(dateTopics);
                setTopicsDirty(false);

                const assignableTopics = dateTopics.filter((tp) => tp.topic_id !== null);
                setSelectedTopicId((prev) => {
                    if (prev !== null && assignableTopics.some((tp) => tp.topic_id === prev)) {
                        return prev;
                    }
                    return assignableTopics.length > 0 ? assignableTopics[0].topic_id : null;
                });
            } else {
                setNotFound(true);
                setEventData(null);
            }
        } catch {
            setNotFound(true);
            setEventData(null);
            handlerApp.showError(i18n.t("feedback.events.detailLoadError"));
        } finally {
            handlerApp.setLoader(false);
        }
    }, [id, i18n, app?.profile]);

    useEffect(() => {
        loadEventDetail();
    }, [loadEventDetail]);

    const activeTopic = useMemo(() => {
        if (selectedTopicId === null) return null;
        return orderedTopics.find((tp) => tp.topic_id === selectedTopicId) || null;
    }, [orderedTopics, selectedTopicId]);

    useEffect(() => {
        if (activeTopic && Array.isArray(activeTopic.articles)) {
            setOrderedArticles(activeTopic.articles);
        } else {
            setOrderedArticles([]);
        }
        setArticlesDirty(false);
    }, [activeTopic]);

    const moveTopic = (fromIdx, toIdx) => {
        if (toIdx < 0 || toIdx >= orderedTopics.length || fromIdx === toIdx) return;
        setOrderedTopics((prev) => arrayMove(prev, fromIdx, toIdx));
        setTopicsDirty(true);
    };

    const handleSaveTopicsOrder = async () => {
        const topicIds = orderedTopics
            .map((tp) => tp.topic_id)
            .filter((tid) => tid !== null && tid !== undefined);

        if (topicIds.length === 0) return;

        handlerApp.setLoader(true);
        try {
            const res = await api.put(`event/${id}/schedule/reorder-topics`, {
                topic_ids: topicIds,
                schedule_date: selectedScheduleDate,
            });
            handlerApp.setLoader(false);
            if (res.success) {
                await handlerApp.showOk(t("feedback.events.topicsOrderSuccess"));
                await loadEventDetail(selectedScheduleDate);
            } else {
                handlerApp.showError(t("feedback.events.topicsOrderError"));
            }
        } catch {
            handlerApp.setLoader(false);
            handlerApp.showError(t("feedback.events.topicsOrderError"));
        }
    };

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
                    schedule_date: selectedScheduleDate,
                }
            );
            handlerApp.setLoader(false);
            if (res.success) {
                await handlerApp.showOk(t("feedback.events.articlesOrderSuccess"));
                await loadEventDetail(selectedScheduleDate);
            } else {
                handlerApp.showError(t("feedback.events.articlesOrderError"));
            }
        } catch {
            handlerApp.setLoader(false);
            handlerApp.showError(t("feedback.events.articlesOrderError"));
        }
    };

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
                await handlerApp.showOk(t(editingSchedule ? "feedback.events.slotUpdateSuccess" : "feedback.events.slotCreateSuccess"));
                await loadEventDetail(selectedScheduleDate);
            } else {
                handlerApp.showError(t("feedback.events.slotSaveError"));
            }
        } catch {
            handlerApp.setLoader(false);
            handlerApp.showError(t("feedback.events.slotSaveError"));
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
                await handlerApp.showOk(t("feedback.events.slotDeleteSuccess"));
                await loadEventDetail(selectedScheduleDate);
            } else {
                handlerApp.showError(t("feedback.events.slotDeleteError"));
            }
        } catch {
            setDeletingSchedule(null);
            handlerApp.setLoader(false);
            handlerApp.showError(t("feedback.events.slotDeleteError"));
        }
    };

    if (notFound) {
        return (
            <div className="container-fluid p-4">
                <div className="alert alert-warning shadow-sm d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
                    <div>
                        <i className="bi bi-exclamation-triangle-fill me-2"></i>
                        {t("eventScreen.detail.notFound")} <strong>#{id}</strong>.
                    </div>
                    <ButtonSecondary label={t("eventScreen.detail.backToEvents")} onClick={() => navigate("/event")} />
                </div>
            </div>
        );
    }

    if (!eventData) return null;

    const schedules = Array.isArray(eventData.schedules)
        ? eventData.schedules.filter(
              (schedule) => schedule.schedule_date === selectedScheduleDate
          )
        : [];
    const eventStartDate = toBogotaDate(eventData.event_date);
    const eventEndDate = eventData.event_end_date || eventStartDate;

    const handleScheduleDateChange = (date) => {
        setSelectedScheduleDate(date);
        const dateTopics = (eventData.topics || []).filter(
            (topic) => topic.schedule_date === date
        );
        setOrderedTopics(dateTopics);
        setTopicsDirty(false);
        setSelectedTopicId(dateTopics.find((topic) => topic.topic_id !== null)?.topic_id ?? null);
        setArticlesDirty(false);
    };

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
                        title={t("eventScreen.detail.backTooltip")}
                    >
                        <i className="bi bi-arrow-left fs-5"></i>
                    </button>
                    <div>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                            <h3 className="fw-bold mb-0 text-dark">{eventData.event_name}</h3>
                            <span className="badge bg-primary">
                                {t("eventScreen.detail.eventBadge", { id: eventData.event_id })}
                            </span>
                        </div>
                        <div className="small text-muted mt-1 d-flex flex-wrap gap-3">
                            <span>
                                <i className="bi bi-calendar-event me-1 text-primary"></i>
                                {formatEventDate(eventData.event_date, currentLocale)}
                            </span>
                            <span>
                                <i className="bi bi-calendar-range me-1 text-primary"></i>
                                {eventEndDate}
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
                        label={t("eventScreen.detail.backToEvents")}
                        onClick={() => navigate("/event")}
                    />
                    {canCreate && (
                        <ButtonPrimary
                            label={t("eventScreen.detail.addSlot")}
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
                        {t("eventScreen.detail.descriptionTitle")}
                    </strong>
                    <p className="mb-0 text-dark">{eventData.event_description}</p>
                </div>
            )}

            {(eventData.event_application_date ||
                eventData.event_review_end_date ||
                eventData.event_fix_application_date ||
                eventData.event_fix_review_end_date ||
                eventData.event_post_date ||
                eventData.event_review_post_date ||
                eventData.event_post_schedule) && (
                <div className="mb-4">
                    <Card title={t("eventPhases.title")} outline outlineColor="secondary">
                        <div className="row g-2 small">
                            {eventData.event_application_date && (
                                <div className="col-6 col-md-4 col-lg-3">
                                    <span className="text-muted d-block">{t("eventPhases.applicationDate")}</span>
                                    <strong>{eventData.event_application_date}</strong>
                                </div>
                            )}
                            {eventData.event_review_end_date && (
                                <div className="col-6 col-md-4 col-lg-3">
                                    <span className="text-muted d-block">{t("eventPhases.reviewEndDate")}</span>
                                    <strong>{eventData.event_review_end_date}</strong>
                                </div>
                            )}
                            {eventData.event_fix_application_date && (
                                <div className="col-6 col-md-4 col-lg-3">
                                    <span className="text-muted d-block">{t("eventPhases.fixApplicationDate")}</span>
                                    <strong>{eventData.event_fix_application_date}</strong>
                                </div>
                            )}
                            {eventData.event_fix_review_end_date && (
                                <div className="col-6 col-md-4 col-lg-3">
                                    <span className="text-muted d-block">{t("eventPhases.fixReviewEndDate")}</span>
                                    <strong>{eventData.event_fix_review_end_date}</strong>
                                </div>
                            )}
                            {eventData.event_post_date && (
                                <div className="col-6 col-md-4 col-lg-3">
                                    <span className="text-muted d-block">{t("eventPhases.postDate")}</span>
                                    <strong>{eventData.event_post_date}</strong>
                                </div>
                            )}
                            {eventData.event_review_post_date && (
                                <div className="col-6 col-md-4 col-lg-3">
                                    <span className="text-muted d-block">{t("eventPhases.reviewPostDate")}</span>
                                    <strong>{eventData.event_review_post_date}</strong>
                                </div>
                            )}
                            {eventData.event_post_schedule && (
                                <div className="col-6 col-md-4 col-lg-3">
                                    <span className="text-muted d-block">{t("eventPhases.postSchedule")}</span>
                                    <strong>{eventData.event_post_schedule}</strong>
                                </div>
                            )}
                        </div>
                    </Card>
                </div>
            )}

            <div className="row mb-3">
                <div className="col-sm-6 col-md-4 col-lg-3">
                    <label className="form-label fw-semibold" htmlFor="schedule-date">
                        {t("eventScreen.detail.scheduleDateLabel")}
                    </label>
                    <input
                        id="schedule-date"
                        type="date"
                        className="form-control"
                        min={eventStartDate}
                        max={eventEndDate}
                        value={selectedScheduleDate}
                        onChange={(event) => handleScheduleDateChange(event.target.value)}
                    />
                </div>
            </div>

            {/* Sección principal */}
            <div className="row g-4">
                <div className="col-12 col-lg-5">
                    <Card
                        title={t("eventScreen.detail.eventTopicsTitle", { count: orderedTopics.length })}
                        outline
                        outlineColor="primary"
                    >
                        <p className="small text-muted mb-3">
                            {t("eventScreen.detail.eventTopicsHint")}
                        </p>

                        {orderedTopics.length === 0 ? (
                            <div className="text-center py-4 text-muted border rounded bg-light">
                                <i className="bi bi-journal-x fs-2 d-block mb-2 opacity-50"></i>
                                <p className="small mb-2">{t("eventScreen.detail.noTopics")}</p>
                                {canCreate && (
                                    <button
                                        type="button"
                                        className="btn btn-outline-primary btn-sm"
                                        onClick={() => {
                                            setEditingSchedule(null);
                                            setScheduleModalOpen(true);
                                        }}
                                    >
                                        <i className="bi bi-plus-circle me-1"></i>
                                        {t("eventScreen.detail.scheduleFirstTopic")}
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
                                                    e.dataTransfer.setData("text/plain", String(idx));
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
                                                            title={t("eventScreen.detail.dragToReorder")}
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
                                                            {topicName(t, topic.topic_subject)}
                                                        </div>
                                                        <small
                                                            className={
                                                                isSelected ? "text-white-50" : "text-muted"
                                                            }
                                                        >
                                                            <i className="bi bi-clock me-1"></i>
                                                            {topic.start_hour || "—"} ·{" "}
                                                            {topic.slots?.length || 0} {t("eventScreen.table.schedule").toLowerCase()} ·{" "}
                                                            {topic.articles?.length || 0} {t("article").toLowerCase()}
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
                                                            title={t("eventScreen.detail.moveTopicUp")}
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
                                                            title={t("eventScreen.detail.moveTopicDown")}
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
                                            label={t("eventScreen.detail.discard")}
                                            className="btn-sm"
                                            onClick={() => {
                                                setOrderedTopics(eventData.topics || []);
                                                setTopicsDirty(false);
                                            }}
                                        />
                                        <ButtonPrimary
                                            label={t("eventScreen.detail.saveTopicsOrder")}
                                            className="btn-sm"
                                            onClick={handleSaveTopicsOrder}
                                        />
                                    </div>
                                )}
                            </>
                        )}
                    </Card>
                </div>

                {/* Columna Derecha */}
                <div className="col-12 col-lg-7">
                    <Card
                        title={
                            activeTopic
                                ? t("eventScreen.detail.topicDetailTitle", { name: topicName(t, activeTopic.topic_subject) })
                                : t("eventScreen.detail.topicDetailEmptyTitle")
                        }
                        outline
                        outlineColor="info"
                    >
                        {!activeTopic ? (
                            <div className="text-center py-5 text-muted">
                                <i className="bi bi-hand-index-thumb fs-2 d-block mb-2 opacity-50"></i>
                                <p className="mb-0">
                                    {t("eventScreen.detail.selectTopicPrompt")}
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="mb-3 pb-3 border-bottom">
                                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                                        <h5 className="fw-bold text-primary mb-0">
                                            {topicName(t, activeTopic.topic_subject)}
                                        </h5>
                                        <span className="badge bg-light text-dark border">
                                            <i className="bi bi-clock me-1 text-primary"></i>
                                            {t("eventScreen.detail.scheduleLabel")} {activeTopic.start_hour || "—"}
                                            {activeTopic.end_hour && activeTopic.end_hour !== activeTopic.start_hour
                                                ? ` - ${activeTopic.end_hour}`
                                                : ""}
                                        </span>
                                    </div>
                                    <p className="text-muted small mb-0">
                                        {topicDescription(t, activeTopic.topic_description) || t("eventScreen.detail.noTopicDescription")}
                                    </p>
                                </div>

                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <h6 className="fw-bold mb-0">
                                        {t("eventScreen.detail.topicArticlesTitle", { count: orderedArticles.length })}
                                    </h6>
                                    {canUpdate && orderedArticles.length > 1 && (
                                        <small className="text-muted">
                                            {t("eventScreen.detail.reorderArticlesHint")}
                                        </small>
                                    )}
                                </div>

                                {orderedArticles.length === 0 ? (
                                    <div className="text-center py-4 text-muted border rounded bg-light">
                                        <i className="bi bi-file-earmark-text fs-2 d-block mb-2 opacity-50"></i>
                                        <p className="small mb-0">
                                            {t("eventScreen.detail.noArticles")}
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
                                                        e.dataTransfer.setData("text/plain", String(idx));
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
                                                                title={t("eventScreen.detail.dragToReorder")}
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
                                                                {art.article_description || t("eventScreen.detail.articleFallback", { id: art.article_id })}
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
                                                                    title={t("eventScreen.detail.moveArticleUp")}
                                                                    onClick={() => moveArticle(idx, idx - 1)}
                                                                >
                                                                    <i className="bi bi-arrow-up"></i>
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-outline-secondary"
                                                                    disabled={idx === orderedArticles.length - 1}
                                                                    title={t("eventScreen.detail.moveArticleDown")}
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
                                                    label={t("eventScreen.detail.discard")}
                                                    className="btn-sm"
                                                    onClick={() => {
                                                        setOrderedArticles(activeTopic.articles || []);
                                                        setArticlesDirty(false);
                                                    }}
                                                />
                                                <ButtonPrimary
                                                    label={t("eventScreen.detail.saveArticlesOrder")}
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

            {/* Tabla inferior */}
            <div className="mt-4">
                <Card
                    title={t("eventScreen.detail.detailedScheduleTitle", { count: schedules.length })}
                    outline
                    outlineColor="secondary"
                >
                    {scheduleLoadError ? (
                        <p className="text-danger small mb-0">
                            {t("eventScreen.detail.scheduleLoadError")}
                        </p>
                    ) : schedules.length === 0 ? (
                        <p className="text-muted small mb-0">
                            {t("eventScreen.detail.noSlots")}
                        </p>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-hover align-middle mb-0">
                                <thead className="table-light">
                                    <tr>
                                        <th>{t("eventScreen.detail.tableDate")}</th>
                                        <th>{t("eventScreen.detail.tableHour")}</th>
                                        <th>{t("eventScreen.detail.tableTopic")}</th>
                                        <th>{t("eventScreen.detail.tableDescription")}</th>
                                        {(canUpdate || canDelete) && (
                                            <th className="text-center" style={{ width: "130px" }}>
                                                {t("eventScreen.detail.tableActions")}
                                            </th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody>
                                    {schedules.map((slot) => (
                                        <tr key={slot.schedule_id}>
                                            <td>{slot.schedule_date}</td>
                                            <td>
                                                <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 fs-6 fw-semibold">
                                                    {slot.schedule_hour_short || slot.schedule_hour}
                                                </span>
                                            </td>
                                            <td className="fw-semibold">
                                                {topicName(t, slot.topic_subject) || t("eventScreen.detail.noTopic")}
                                            </td>
                                            <td className="text-muted small">
                                                {topicDescription(t, slot.topic_description) || "—"}
                                            </td>
                                            {(canUpdate || canDelete) && (
                                                <td className="text-center">
                                                    <div className="table-actions justify-content-center">
                                                        {canUpdate && (
                                                            <button
                                                                type="button"
                                                                className="btn-table-action btn-table-edit"
                                                                title={t("eventScreen.detail.editSlot")}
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
                                                                title={t("eventScreen.detail.deleteSlot")}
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
                topics={topicOptions}
                initialSchedule={editingSchedule}
                eventStartDate={eventStartDate}
                eventEndDate={eventEndDate}
                selectedScheduleDate={selectedScheduleDate}
                onSubmitSchedule={handleSaveSchedule}
            />

            {/* Modal Eliminar Franja */}
            <Modal
                show={Boolean(deletingSchedule)}
                onClose={() => setDeletingSchedule(null)}
                title={t("eventScreen.detail.deleteSlotModal.title")}
                size="md"
                footer={
                    <>
                        <ButtonSecondary label={t("eventScreen.detail.deleteSlotModal.cancel")} onClick={() => setDeletingSchedule(null)} />
                        <button
                            type="button"
                            className="btn btn-danger d-flex align-items-center gap-1 shadow-sm"
                            onClick={handleConfirmDeleteSchedule}
                        >
                            <i className="bi bi-trash-fill"></i>
                            <span>{t("eventScreen.detail.deleteSlotModal.confirm")}</span>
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
                            {t("eventScreen.detail.deleteSlotModal.questionPrefix")}{" "}
                            <strong>{deletingSchedule.schedule_hour_short}</strong> (
                            <strong>{topicName(t, deletingSchedule.topic_subject) || t("eventScreen.detail.noTopic")}</strong>)?
                        </p>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default EventDetailScreen;