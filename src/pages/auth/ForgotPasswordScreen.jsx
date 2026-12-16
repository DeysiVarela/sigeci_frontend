import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import ReCAPTCHA from "react-google-recaptcha";
import { useFetch } from "../../hooks/useFetch";
import HandlerApp from "../../utils/HandlerApp";
import InputEmail from "../../components/inputs/InputEmail";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import { useTranslation } from "react-i18next";

const EMAIL_MAX = 120;
const CAPTCHA_MISSING = "auth.common.captchaRequired";

const markRecoverySent = (email) => {
    sessionStorage.setItem("recovery_email", email);
    sessionStorage.setItem("recovery_sent_at", String(Date.now()));
};

const ForgotPasswordScreen = () => {
    const { t, i18n } = useTranslation();
    const nav = useNavigate();
    const handlerApp = HandlerApp();
    const api = useFetch();
    const captchaRef = useRef(null);

    const [captchaToken, setCaptchaToken] = useState("");
    const [submitError, setSubmitError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const captchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

    const { control, handleSubmit, trigger, formState: { errors } } = useForm({
        mode: "onTouched",
    });

    // Al cambiar de idioma se vuelven a validar los campos con error para que su mensaje cambie de idioma.
    const errorsRef = useRef(errors);
    useEffect(() => {
        errorsRef.current = errors;
    });
    useEffect(() => {
        const failing = Object.keys(errorsRef.current);
        if (failing.length > 0) void trigger(failing);
    }, [i18n.language, trigger]);

    const resetCaptcha = () => {
        captchaRef.current?.reset();
        setCaptchaToken("");
    };

    const submitData = async (data) => {
        if (!captchaSiteKey) {
            setSubmitError("auth.common.captchaNotConfigured");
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
                setSubmitError("auth.forgot.failed");
                resetCaptcha();
            }
        } catch (requestError) {
            setSubmitError(requestError?.isAxiosError ? "auth.common.connectionError" : "auth.forgot.failed");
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
                            src="logo-sigeci-login.png"
                            alt={import.meta.env.VITE_PROJECT_NAME || "SIGECI"}
                            className="img-fluid"
                            style={{ maxHeight: "88px", objectFit: "contain" }}
                        />
                    </Link>
                </div>
                <div className="card">
                    <div className="card-body login-card-body">
                        <p className="login-box-msg">{t("auth.forgot.title")}</p>
                        <p className="small text-muted text-center mb-3">
                            {t("auth.forgot.hint")}
                        </p>

                        <form onSubmit={submitForm} noValidate>
                            <InputEmail
                                control={control}
                                label={t("auth.common.email")}
                                name="email"
                                errors={errors.email}
                                rules={{
                                    validate: (value) =>
                                        (value || "").trim().length <= EMAIL_MAX || t("auth.common.maxChars", { max: EMAIL_MAX }),
                                }}
                                required={true}
                            />

                            <div className="mb-3" aria-describedby="captcha-error">
                                {captchaSiteKey ? (
                                    <ReCAPTCHA
                                        ref={captchaRef}
                                        sitekey={captchaSiteKey}
                                        hl={i18n.language}
                                        onChange={(token) => {
                                            setCaptchaToken(token || "");
                                            setSubmitError("");
                                        }}
                                        onExpired={() => setCaptchaToken("")}
                                        onErrored={() => {
                                            setCaptchaToken("");
                                            setSubmitError("auth.common.captchaLoadError");
                                        }}
                                    />
                                ) : (
                                    <p className="small text-danger mb-0" role="alert">
                                        {t("auth.common.captchaNotConfigured")}
                                    </p>
                                )}
                                {!captchaToken && submitError === CAPTCHA_MISSING && (
                                    <p id="captcha-error" className="small text-danger mt-1 mb-0" role="alert">
                                        {t("auth.common.captchaBeforeSubmit")}
                                    </p>
                                )}
                            </div>

                            {submitError && submitError !== CAPTCHA_MISSING && (
                                <div className="alert alert-danger" role="alert">{t(submitError)}</div>
                            )}

                            <ButtonPrimary
                                label={isSubmitting ? t("auth.forgot.submitting") : t("auth.forgot.submit")}
                                className="w-100"
                                type="submit"
                                disabled={isSubmitting}
                            />
                        </form>

                        <p className="mt-3 mb-0 text-center">
                            <Link to="/login">{t("auth.common.backToLogin")}</Link>
                        </p>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default ForgotPasswordScreen;