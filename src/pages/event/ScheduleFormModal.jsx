import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import Modal from "../../components/modals/Modal";
import InputSelect from "../../components/inputs/InputSelect";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import ButtonSecondary from "../../components/buttons/ButtonSecondary";

const ScheduleFormModal = ({
    show,
    onClose,
    topics = [],
    initialSchedule = null,
    eventStartDate,
    eventEndDate,
    selectedScheduleDate,
    onSubmitSchedule,
}) => {
    const { t } = useTranslation();
    const isEdit = Boolean(initialSchedule?.schedule_id);

    const {
        control,
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm({ mode: "onChange" });

    useEffect(() => {
        if (show) {
            if (initialSchedule) {
                reset({
                    topic_id: initialSchedule.topic_id ? String(initialSchedule.topic_id) : "",
                    schedule_date: initialSchedule.schedule_date || selectedScheduleDate || eventStartDate,
                    schedule_hour:
                        initialSchedule.schedule_hour_short ||
                        (initialSchedule.schedule_hour ? initialSchedule.schedule_hour.slice(0, 5) : ""),
                });
            } else {
                reset({
                    topic_id: "",
                    schedule_date: selectedScheduleDate || eventStartDate,
                    schedule_hour: "08:00",
                });
            }
        }
    }, [show, initialSchedule, selectedScheduleDate, eventStartDate, reset]);

    const handleFormSubmit = (formData) => {
        onSubmitSchedule({
            topic_id: formData.topic_id ? Number(formData.topic_id) : null,
            schedule_date: formData.schedule_date,
            schedule_hour: formData.schedule_hour,
        });
    };

    return (
        <Modal
            show={show}
            onClose={onClose}
            title={
                isEdit
                    ? t("eventScreen.detail.scheduleModal.editTitle", { id: initialSchedule.schedule_id })
                    : t("eventScreen.detail.scheduleModal.createTitle")
            }
            size="md"
            footer={
                <>
                    <ButtonSecondary label={t("eventScreen.detail.scheduleModal.cancel")} onClick={onClose} />
                    <ButtonPrimary
                        type="button"
                        label={
                            isEdit
                                ? t("eventScreen.detail.scheduleModal.save")
                                : t("eventScreen.detail.scheduleModal.add")
                        }
                        onClick={handleSubmit(handleFormSubmit)}
                    />
                </>
            }
        >
            <form id="schedule-form-modal" onSubmit={handleSubmit(handleFormSubmit)}>
                <InputSelect
                    control={control}
                    label={t("eventScreen.detail.scheduleModal.topicLabel")}
                    name="topic_id"
                    options={topics}
                    errors={errors.topic_id}
                    required={true}
                    placeholder={t("eventScreen.detail.scheduleModal.topicPlaceholder")}
                />

                <div className="mb-3">
                    <label className="form-label fw-semibold">
                        {t("eventScreen.detail.scheduleModal.dateLabel")} <span className="text-danger">*</span>
                    </label>
                    <input
                        type="date"
                        className={`form-control ${errors.schedule_date ? "is-invalid" : ""}`}
                        min={eventStartDate}
                        max={eventEndDate}
                        {...register("schedule_date", {
                            required: t("eventScreen.detail.scheduleModal.dateRequired"),
                            validate: (value) =>
                                (value >= eventStartDate && value <= eventEndDate) ||
                                t("eventScreen.detail.scheduleModal.dateOutOfRange"),
                        })}
                    />
                    {errors.schedule_date && (
                        <div className="invalid-feedback d-block">
                            {errors.schedule_date.message}
                        </div>
                    )}
                </div>

                <div className="mb-3">
                    <label className="form-label fw-semibold">
                        {t("eventScreen.detail.scheduleModal.hourLabel")} <span className="text-danger">*</span>
                    </label>
                    <input
                        type="time"
                        className={`form-control ${errors.schedule_hour ? "is-invalid" : ""}`}
                        {...register("schedule_hour", {
                            required: t("eventScreen.detail.scheduleModal.hourRequired"),
                        })}
                    />
                    {errors.schedule_hour && (
                        <div className="invalid-feedback d-block">
                            {errors.schedule_hour.message}
                        </div>
                    )}
                </div>
            </form>
        </Modal>
    );
};

export default ScheduleFormModal;