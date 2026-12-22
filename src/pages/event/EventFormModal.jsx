import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import Modal from "../../components/modals/Modal";
import InputText from "../../components/inputs/InputText";
import InputTextArea from "../../components/inputs/InputTextArea";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import ButtonSecondary from "../../components/buttons/ButtonSecondary";

const toLocalInputValue = (isoString) => {
    if (!isoString) return "";
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return "";
    const dateParts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Bogota",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    })
        .formatToParts(d)
        .reduce((parts, part) => {
            parts[part.type] = part.value;
            return parts;
        }, {});
    return `${dateParts.year}-${dateParts.month}-${dateParts.day}T${dateParts.hour}:${dateParts.minute}`;
};

const toBogotaDate = (isoString) => {
    if (!isoString) return "";
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return "";
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Bogota",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    })
        .formatToParts(d)
        .reduce((dateParts, part) => {
            dateParts[part.type] = part.value;
            return dateParts;
        }, {});
    return `${parts.year}-${parts.month}-${parts.day}`;
};

const EventFormModal = ({ show, onClose, initialEvent = null, onSubmitEvent }) => {
    const { t } = useTranslation();
    const isEdit = Boolean(initialEvent?.event_id);

    const {
        control,
        register,
        getValues,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm({ mode: "onChange" });

    useEffect(() => {
        if (show) {
            if (initialEvent) {
                const [eventDate = "", eventTime = ""] = toLocalInputValue(
                    initialEvent.event_date
                ).split("T");
                reset({
                    event_name: initialEvent.event_name || "",
                    event_address: initialEvent.event_address || "",
                    event_description: initialEvent.event_description || "",
                    event_date: eventDate,
                    event_time: eventTime,
                    event_end_date:
                        initialEvent.event_end_date ||
                        toBogotaDate(initialEvent.event_date),
                    event_application_date: initialEvent.event_application_date || "",
                    event_review_end_date: initialEvent.event_review_end_date || "",
                    event_fix_application_date: initialEvent.event_fix_application_date || "",
                    event_fix_review_end_date: initialEvent.event_fix_review_end_date || "",
                    event_post_date: initialEvent.event_post_date || "",
                    event_review_post_date: initialEvent.event_review_post_date || "",
                    event_post_schedule: initialEvent.event_post_schedule || "",
                });
            } else {
                reset({
                    event_name: "",
                    event_address: "",
                    event_description: "",
                    event_date: "",
                    event_time: "",
                    event_end_date: "",
                    event_application_date: "",
                    event_review_end_date: "",
                    event_fix_application_date: "",
                    event_fix_review_end_date: "",
                    event_post_date: "",
                    event_review_post_date: "",
                    event_post_schedule: "",
                });
            }
        }
    }, [show, initialEvent, reset]);

    const validateWeekday = (value) => {
        if (!value) return t("eventScreen.formModal.dateRequired");
        const [year, month, date] = value.split("-").map(Number);
        const parsed = new Date(Date.UTC(year, month - 1, date));
        if (Number.isNaN(parsed.getTime())) return t("eventScreen.formModal.dateInvalid");
        const day = parsed.getUTCDay();
        if (day === 0 || day === 6) {
            return t("eventScreen.formModal.dateWeekdayOnly");
        }
        return true;
    };

    const validateEndDate = (value) => {
        if (!value) return t("eventScreen.formModal.endDateRequired");
        const startDate = getValues("event_date");
        if (startDate && value < startDate) {
            return t("eventScreen.formModal.endDateBeforeStart");
        }
        return true;
    };

    const handleFormSubmit = (formData) => {
        onSubmitEvent({
            event_name: formData.event_name.trim(),
            event_address: (formData.event_address || "").trim(),
            event_description: (formData.event_description || "").trim(),
            event_date: `${formData.event_date}T${formData.event_time}`,
            event_end_date: formData.event_end_date,
            event_application_date: formData.event_application_date || null,
            event_review_end_date: formData.event_review_end_date || null,
            event_fix_application_date: formData.event_fix_application_date || null,
            event_fix_review_end_date: formData.event_fix_review_end_date || null,
            event_post_date: formData.event_post_date || null,
            event_review_post_date: formData.event_review_post_date || null,
            event_post_schedule: formData.event_post_schedule || null,
        });
    };

    return (
        <Modal
            show={show}
            onClose={onClose}
            title={
                isEdit
                    ? t("eventScreen.formModal.editTitle", { id: initialEvent.event_id })
                    : t("eventScreen.formModal.createTitle")
            }
            size="lg"
            footer={
                <>
                    <ButtonSecondary label={t("eventScreen.formModal.cancel")} onClick={onClose} />
                    <ButtonPrimary
                        type="button"
                        onClick={handleSubmit(handleFormSubmit)}
                        label={
                            isEdit
                                ? t("eventScreen.formModal.save")
                                : t("eventScreen.formModal.create")
                        }
                    />
                </>
            }
        >
            <form id="event-form-modal" onSubmit={handleSubmit(handleFormSubmit)}>
                <div className="row">
                    <div className="col-12">
                        <InputText
                            control={control}
                            label={t("eventScreen.formModal.nameLabel")}
                            name="event_name"
                            errors={errors.event_name}
                            required={true}
                            rules={{ minLength: 3 }}
                            placeholder={t("eventScreen.formModal.namePlaceholder")}
                        />
                    </div>
                </div>

                <div className="row">
                    <div className="col-md-6 mb-3">
                        <label className="form-label fw-semibold" htmlFor="event-date">
                            {t("eventScreen.formModal.dateLabel")} <span className="text-danger">*</span>
                        </label>
                        <input
                            id="event-date"
                            type="date"
                            className={`form-control ${errors.event_date ? "is-invalid" : ""}`}
                            {...register("event_date", {
                                required: t("eventScreen.formModal.dateRequired"),
                                validate: validateWeekday,
                                deps: "event_end_date",
                            })}
                        />
                        {errors.event_date && (
                            <div className="invalid-feedback d-block">
                                {errors.event_date.message}
                            </div>
                        )}
                        <small className="text-muted">{t("eventScreen.formModal.dateHint")}</small>
                    </div>
                    <div className="col-md-6 mb-3">
                        <label className="form-label fw-semibold" htmlFor="event-time">
                            {t("eventScreen.formModal.timeLabel")} <span className="text-danger">*</span>
                        </label>
                        <input
                            id="event-time"
                            type="time"
                            className={`form-control ${errors.event_time ? "is-invalid" : ""}`}
                            {...register("event_time", {
                                required: t("eventScreen.formModal.timeRequired"),
                            })}
                        />
                        {errors.event_time && (
                            <div className="invalid-feedback d-block">
                                {errors.event_time.message}
                            </div>
                        )}
                    </div>
                </div>

                <div className="mb-3">
                    <label className="form-label fw-semibold">
                        {t("eventScreen.formModal.endDateLabel")} <span className="text-danger">*</span>
                    </label>
                    <input
                        type="date"
                        className={`form-control ${errors.event_end_date ? "is-invalid" : ""}`}
                        {...register("event_end_date", {
                            required: t("eventScreen.formModal.endDateRequired"),
                            validate: validateEndDate,
                        })}
                    />
                    {errors.event_end_date && (
                        <div className="invalid-feedback d-block">
                            {errors.event_end_date.message}
                        </div>
                    )}
                    <small className="text-muted">{t("eventScreen.formModal.endDateHint")}</small>
                </div>

                <InputText
                    control={control}
                    label={t("eventScreen.formModal.locationLabel")}
                    name="event_address"
                    errors={errors.event_address}
                    required={false}
                    placeholder={t("eventScreen.formModal.locationPlaceholder")}
                />

                <InputTextArea
                    control={control}
                    label={t("eventScreen.formModal.descriptionLabel")}
                    name="event_description"
                    errors={errors.event_description}
                    required={false}
                    rows={3}
                    placeholder={t("eventScreen.formModal.descriptionPlaceholder")}
                />

                <div className="border-top pt-3 mt-3">
                    <h6 className="fw-semibold mb-2">{t("eventPhases.title")}</h6>
                    <p className="text-muted small mb-3">{t("eventPhases.hint")}</p>
                    <div className="row g-3">
                        <div className="col-md-6">
                            <label className="form-label small fw-semibold" htmlFor="event_application_date">
                                {t("eventPhases.applicationDate")}
                            </label>
                            <input id="event_application_date" type="date" className="form-control form-control-sm" {...register("event_application_date")} />
                        </div>
                        <div className="col-md-6">
                            <label className="form-label small fw-semibold" htmlFor="event_review_end_date">
                                {t("eventPhases.reviewEndDate")}
                            </label>
                            <input id="event_review_end_date" type="date" className="form-control form-control-sm" {...register("event_review_end_date")} />
                        </div>
                        <div className="col-md-6">
                            <label className="form-label small fw-semibold" htmlFor="event_fix_application_date">
                                {t("eventPhases.fixApplicationDate")}
                            </label>
                            <input id="event_fix_application_date" type="date" className="form-control form-control-sm" {...register("event_fix_application_date")} />
                        </div>
                        <div className="col-md-6">
                            <label className="form-label small fw-semibold" htmlFor="event_fix_review_end_date">
                                {t("eventPhases.fixReviewEndDate")}
                            </label>
                            <input id="event_fix_review_end_date" type="date" className="form-control form-control-sm" {...register("event_fix_review_end_date")} />
                        </div>
                        <div className="col-md-6">
                            <label className="form-label small fw-semibold" htmlFor="event_post_date">
                                {t("eventPhases.postDate")}
                            </label>
                            <input id="event_post_date" type="date" className="form-control form-control-sm" {...register("event_post_date")} />
                        </div>
                        <div className="col-md-6">
                            <label className="form-label small fw-semibold" htmlFor="event_review_post_date">
                                {t("eventPhases.reviewPostDate")}
                            </label>
                            <input id="event_review_post_date" type="date" className="form-control form-control-sm" {...register("event_review_post_date")} />
                        </div>
                        <div className="col-md-6">
                            <label className="form-label small fw-semibold" htmlFor="event_post_schedule">
                                {t("eventPhases.postSchedule")}
                            </label>
                            <input id="event_post_schedule" type="date" className="form-control form-control-sm" {...register("event_post_schedule")} />
                        </div>
                    </div>
                </div>
            </form>
        </Modal>
    );
};

export default EventFormModal;