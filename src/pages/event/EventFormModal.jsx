import { useEffect } from "react";
import { useForm } from "react-hook-form";
import Modal from "../../components/modals/Modal";
import InputText from "../../components/inputs/InputText";
import InputTextArea from "../../components/inputs/InputTextArea";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import ButtonSecondary from "../../components/buttons/ButtonSecondary";

const toLocalInputValue = (isoString) => {
    if (!isoString) return "";
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const EventFormModal = ({ show, onClose, initialEvent = null, onSubmitEvent }) => {
    const isEdit = Boolean(initialEvent?.event_id);

    const {
        control,
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm({ mode: "onChange" });

    useEffect(() => {
        if (show) {
            if (initialEvent) {
                reset({
                    event_name: initialEvent.event_name || "",
                    event_address: initialEvent.event_address || "",
                    event_description: initialEvent.event_description || "",
                    event_date: toLocalInputValue(initialEvent.event_date),
                });
            } else {
                reset({
                    event_name: "",
                    event_address: "",
                    event_description: "",
                    event_date: "",
                });
            }
        }
    }, [show, initialEvent, reset]);

    const validateWeekday = (value) => {
        if (!value) return "La fecha del evento es obligatoria";
        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) return "Fecha inválida";
        const day = parsed.getDay();
        if (day === 0 || day === 6) {
            return "El evento debe programarse en un día hábil (lunes a viernes)";
        }
        return true;
    };

    const handleFormSubmit = (formData) => {
        onSubmitEvent({
            event_name: formData.event_name.trim(),
            event_address: (formData.event_address || "").trim(),
            event_description: (formData.event_description || "").trim(),
            event_date: formData.event_date,
        });
    };

    return (
        <Modal
            show={show}
            onClose={onClose}
            title={isEdit ? `Editar Evento #${initialEvent.event_id}` : "Nuevo Evento"}
            size="lg"
            footer={
                <>
                    <ButtonSecondary label="Cancelar" onClick={onClose} />
                    <ButtonPrimary
                        type="submit"
                        form="event-form-modal"
                        label={isEdit ? "Guardar Cambios" : "Crear Evento"}
                    />
                </>
            }
        >
            <form id="event-form-modal" onSubmit={handleSubmit(handleFormSubmit)}>
                <div className="row">
                    <div className="col-md-7">
                        <InputText
                            control={control}
                            label="Nombre del Evento"
                            name="event_name"
                            errors={errors.event_name}
                            required={true}
                            rules={{ minLength: 3 }}
                            placeholder="Ej. Congreso Internacional de Ingeniería"
                        />
                    </div>
                    <div className="col-md-5 mb-3">
                        <label className="form-label fw-semibold">
                            Fecha y Hora <span className="text-danger">*</span>
                        </label>
                        <input
                            type="datetime-local"
                            className={`form-control ${errors.event_date ? "is-invalid" : ""}`}
                            {...register("event_date", {
                                required: "La fecha y hora son obligatorias",
                                validate: validateWeekday,
                            })}
                        />
                        {errors.event_date && (
                            <div className="invalid-feedback d-block">
                                {errors.event_date.message}
                            </div>
                        )}
                        <small className="text-muted">Solo días hábiles (lunes a viernes).</small>
                    </div>
                </div>

                <InputText
                    control={control}
                    label="Ubicación / Auditorio"
                    name="event_address"
                    errors={errors.event_address}
                    required={false}
                    placeholder="Ej. Auditorio Principal - Campus Meléndez"
                />

                <InputTextArea
                    control={control}
                    label="Descripción"
                    name="event_description"
                    errors={errors.event_description}
                    required={false}
                    rows={3}
                    placeholder="Descripción general del evento académico"
                />
            </form>
        </Modal>
    );
};

export default EventFormModal;