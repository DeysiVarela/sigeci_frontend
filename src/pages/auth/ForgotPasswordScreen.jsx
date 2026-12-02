import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import ReCAPTCHA from "react-google-recaptcha";
import { useFetch } from "../../hooks/useFetch";
import HandlerApp from "../../utils/HandlerApp";
import InputEmail from "../../components/inputs/InputEmail";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";

const EMAIL_MAX = 120;
const CAPTCHA_MISSING = "Completa el CAPTCHA para continuar.";

const markRecoverySent = (email) => {
    sessionStorage.setItem("recovery_email", email);
    sessionStorage.setItem("recovery_sent_at", String(Date.now()));
};

const ForgotPasswordScreen = () => {
    const nav = useNavigate();
    const handlerApp = HandlerApp();
    const api = useFetch();
    const captchaRef = useRef(null);

    const [captchaToken, setCaptchaToken] = useState("");
    const [submitError, setSubmitError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const captchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

    const { control, handleSubmit, formState: { errors } } = useForm({
        mode: "onTouched",
    });

    const resetCaptcha = () => {
        captchaRef.current?.reset();
        setCaptchaToken("");
    };

    const submitData = async (data) => {
        if (!captchaSiteKey) {
            setSubmitError("El CAPTCHA no está configurado. Comunícate con soporte.");
            return;
        }
        if (!captchaToken) {
            setSubmitError(CAPTCHA_MISSING);
            return;
        }

        const cleanEmail = (data.email || "").trim().toLowerCase();
        setSubmitError("");
        setIsSubmitting(true);
        handlerApp.setLoader(true);
        try {
            const res = await api.post(
                "auth/password/forgot",
                { email: cleanEmail },
                null,
                captchaToken
            );
            handlerApp.setLoader(false);
            if (res.success) {
                markRecoverySent(cleanEmail);
                nav("/reset-pin");
            } else {
                setSubmitError(res.message || "No fue posible enviar el código.");
                resetCaptcha();
            }
        } catch (requestError) {
            setSubmitError(requestError.message || "No fue posible enviar el código.");
            resetCaptcha();
        } finally {
            setIsSubmitting(false);
            handlerApp.setLoader(false);
        }
    };

    const submitForm = (event) => {
        void handleSubmit(submitData)(event);
    };

    return (
        <div className="login-page bg-body-secondary">
            <main className="login-box">
                <div className="login-logo mb-3 text-center">
                    <Link to="/login">
                        <img
                            src="/img/logo-sigeci-login.png"
                            alt={import.meta.env.VITE_PROJECT_NAME || "SIGECI"}
                            className="img-fluid"
                            style={{ maxHeight: "88px", objectFit: "contain" }}
                        />
                    </Link>
                </div>
                <div className="card">
                    <div className="card-body login-card-body">
                        <p className="login-box-msg">Recuperar contraseña</p>
                        <p className="small text-muted text-center mb-3">
                            Te enviaremos un PIN de 6 dígitos a tu correo.
                        </p>

                        <form onSubmit={submitForm} noValidate>
                            <InputEmail
                                control={control}
                                label="Correo electrónico"
                                name="email"
                                errors={errors.email}
                                rules={{
                                    validate: (value) =>
                                        (value || "").trim().length <= EMAIL_MAX || `Máximo ${EMAIL_MAX} caracteres`,
                                }}
                                required={true}
                            />

                            <div className="mb-3" aria-describedby="captcha-error">
                                {captchaSiteKey ? (
                                    <ReCAPTCHA
                                        ref={captchaRef}
                                        sitekey={captchaSiteKey}
                                        onChange={(token) => {
                                            setCaptchaToken(token || "");
                                            setSubmitError("");
                                        }}
                                        onExpired={() => setCaptchaToken("")}
                                        onErrored={() => {
                                            setCaptchaToken("");
                                            setSubmitError("No pudimos cargar el CAPTCHA. Inténtalo nuevamente.");
                                        }}
                                    />
                                ) : (
                                    <p className="small text-danger mb-0" role="alert">
                                        El CAPTCHA no está configurado. Comunícate con soporte.
                                    </p>
                                )}
                                {!captchaToken && submitError === CAPTCHA_MISSING && (
                                    <p id="captcha-error" className="small text-danger mt-1 mb-0" role="alert">
                                        Completa el CAPTCHA antes de enviar.
                                    </p>
                                )}
                            </div>

                            {submitError && submitError !== CAPTCHA_MISSING && (
                                <div className="alert alert-danger" role="alert">{submitError}</div>
                            )}

                            <ButtonPrimary
                                label={isSubmitting ? "Enviando código..." : "Enviar código"}
                                className="w-100"
                                type="submit"
                                disabled={isSubmitting}
                            />
                        </form>

                        <p className="mt-3 mb-0 text-center">
                            <Link to="/login">Volver al login</Link>
                        </p>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default ForgotPasswordScreen;