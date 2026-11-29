import { useEffect } from "react";
import { useForm } from "react-hook-form";
import Modal from "../../components/modals/Modal";
import InputSelect from "../../components/inputs/InputSelect";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import ButtonSecondary from "../../components/buttons/ButtonSecondary";

const ScheduleFormModal = ({
    show,
    onClose,
    topics = [],
    initialSchedule = null,
    onSubmitSchedule,
}) => {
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
                    schedule_hour:
                        initialSchedule.schedule_hour_short ||
                        (initialSchedule.schedule_hour ? initialSchedule.schedule_hour.slice(0, 5) : ""),
                });
            } else {
                reset({
                    topic_id: "",
                    schedule_hour: "08:00",
                });
            }
        }
    }, [show, initialSchedule, reset]);

    const handleFormSubmit = (formData) => {
        onSubmitSchedule({
            topic_id: formData.topic_id ? Number(formData.topic_id) : null,
            schedule_hour: formData.schedule_hour,
        });
    };

    return (
        <Modal
            show={show}
            onClose={onClose}
            title={isEdit ? `Editar Franja #${initialSchedule.schedule_id}` : "Agregar Franja al Cronograma"}
            size="md"
            footer={
                <>
                    <ButtonSecondary label="Cancelar" onClick={onClose} />
                    <ButtonPrimary
                        type="button"
                        label={isEdit ? "Guardar Cambios" : "Agregar Franja"}
                        onClick={handleSubmit(handleFormSubmit)}
                    />
                </>
            }
        >
            <form id="schedule-form-modal" onSubmit={handleSubmit(handleFormSubmit)}>
                <InputSelect
                    control={control}
                    label="Línea Temática / Tópico"
                    name="topic_id"
                    options={topics}
                    errors={errors.topic_id}
                    required={true}
                    placeholder="Selecciona un tópico"
                />

                <div className="mb-3">
                    <label className="form-label fw-semibold">
                        Hora de Inicio <span className="text-danger">*</span>
                    </label>
                    <input
                        type="time"
                        className={`form-control ${errors.schedule_hour ? "is-invalid" : ""}`}
                        {...register("schedule_hour", {
                            required: "La hora es obligatoria",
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