import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import Modal from "../../components/modals/Modal";
import InputSelect from "../../components/inputs/InputSelect";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import ButtonSecondary from "../../components/buttons/ButtonSecondary";
import { useFetch } from "../../hooks/useFetch";
import HandlerApp from "../../utils/HandlerApp";

// Modal para postular un artículo a un evento (tabla application: article_id + event_id).
const ApplyArticleModal = ({ show, onClose, articleId, appliedEventIds = [], onApplied }) => {
    const { t, i18n } = useTranslation();
    const api = useFetch();
    const handlerApp = HandlerApp();

    const [events, setEvents] = useState([]);

    const {
        control,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm({ mode: "onChange" });

    useEffect(() => {
        if (!show) return;
        reset({ event_id: "" });
        handlerApp.setLoader(true);
        api.get("event")
        .then(res => {
            if (res.success && Array.isArray(res.data)) {
                setEvents(res.data);
            } else {
                setEvents([]);
                handlerApp.showError(res.message || t("articleApply.loadError"));
            }
        })
        .catch(() => {
            setEvents([]);
            handlerApp.showError(t("articleApply.loadError"));
        })
        .finally(() => {
            handlerApp.setLoader(false);
        });
    }, [show]);

    // Eventos cuya fecha límite de postulación (o fecha fin) aún no ha pasado y a los que no se ha postulado.
    const todayStr = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Bogota",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
    const options = events
        .filter(event => {
            const deadline = event.event_application_date || event.event_end_date;
            if (!deadline) return true;
            return todayStr <= deadline;
        })
        .filter(event => !appliedEventIds.includes(event.event_id))
        .map(event => ({
            value: String(event.event_id),
            label: `${event.event_name} - ${new Date(event.event_date).toLocaleDateString(i18n.language, { dateStyle: "medium" })}`,
        }));

    const handleApply = (formData) => {
        handlerApp.setLoader(true);
        api.post("application/create", {
            article_id: articleId,
            event_id: Number(formData.event_id),
        })
        .then(res => {
            if (res.success) {
                handlerApp.showOk(t("articleApply.success"));
                onApplied();
                onClose();
            } else {
                handlerApp.showError(res.message || t("articleApply.error"));
            }
        })
        .catch((error) => {
            handlerApp.showError(error?.message || t("articleApply.error"));
        })
        .finally(() => {
            handlerApp.setLoader(false);
        });
    };

    return (
        <Modal
            show={show}
            onClose={onClose}
            title={t("articleApply.title")}
            size="md"
            footer={
                <>
                    <ButtonSecondary label={t("articleApply.cancel")} onClick={onClose} />
                    <ButtonPrimary
                        label={t("articleApply.submit")}
                        disabled={options.length === 0}
                        onClick={handleSubmit(handleApply)}
                    />
                </>
            }
        >
            <p className="text-muted small">{t("articleApply.description")}</p>
            {options.length === 0 ? (
                <div className="alert alert-info mb-0" role="alert">
                    {t("articleApply.noEvents")}
                </div>
            ) : (
                <form onSubmit={handleSubmit(handleApply)}>
                    <InputSelect
                        control={control}
                        label={t("articleApply.eventLabel")}
                        name="event_id"
                        options={options}
                        errors={errors.event_id}
                        required={true}
                        placeholder={t("articleApply.eventPlaceholder")}
                    />
                </form>
            )}
        </Modal>
    );
};

export default ApplyArticleModal;
