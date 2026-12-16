import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useFetch } from "../../hooks/useFetch";
import { Link, useNavigate } from "react-router";
import ReCAPTCHA from "react-google-recaptcha";
import HandlerApp from "../../utils/HandlerApp";
import InputText from "../../components/inputs/InputText";
import InputEmail from "../../components/inputs/InputEmail";
import InputPassword from "../../components/inputs/InputPassword";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import { useTranslation } from "react-i18next";

const NAME_MAX = 60;
const EMAIL_MAX = 120;
const CAPTCHA_MISSING = "auth.common.captchaRequired";

const NAME_PATTERN = /^\p{L}+(?:[ '-]\p{L}+)*$/u;
const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&._\-#^()+=])[A-Za-z\d@$!%*?&._\-#^()+=]{8,}$/;
const cleanName = (value) => (value || "").trim().replace(/\s+/g, " ");

const RegisterScreen = () => {
    const { t, i18n } = useTranslation();
    const nav = useNavigate();
    const handlerApp = HandlerApp();
    const api = useFetch();
    const captchaRef = useRef(null);
    const [captchaToken, setCaptchaToken] = useState("");
    const [submitError, setSubmitError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const captchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

    const { control, handleSubmit, getValues, trigger, formState: { errors } } = useForm({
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

    const nameRules = {
        validate: (value) => {
            const text = cleanName(value);
            if (!text) return t("validation.required");
            if (text.length > NAME_MAX) return t("auth.common.maxChars", { max: NAME_MAX });
            if (!NAME_PATTERN.test(text)) return t("auth.register.namePattern");
            return true;
        },
    };

    const passwordRules = {
        pattern: { value: /^\S*$/, message: t("auth.register.passwordNoSpaces") },
        validate: (value) =>
            STRONG_PASSWORD.test(value) || t("auth.register.passwordStrong"),
    };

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

        setSubmitError("");
        setIsSubmitting(true);
        handlerApp.setLoader(true);
        try {
            const res = await api.post(
                "auth/register",
                {
                    name: cleanName(data.name),
                    lastname: cleanName(data.lastname),
                    email: data.email.trim().toLowerCase(),
                    password: data.password,
                },
                null,
                captchaToken
            );
            handlerApp.setLoader(false);
            if (res.success) {
                await handlerApp.showOk(t("auth.register.success"));
                nav("/login", { replace: true });
            } else {
                setSubmitError("auth.register.failed");
                resetCaptcha();
            }
        } catch (error) {
            setSubmitError(error?.isAxiosError ? "auth.common.connectionError" : "auth.register.failed");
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
                        <p className="login-box-msg">{t("auth.register.title")}</p>

                        <form onSubmit={submitForm} noValidate>
                            <InputText
                                control={control}
                                label={t("auth.register.firstName")}
                                name="name"
                                errors={errors.name}
                                rules={nameRules}
                                required={true}
                            />
                            <InputText
                                control={control}
                                label={t("auth.register.lastName")}
                                name="lastname"
                                errors={errors.lastname}
                                rules={nameRules}
                                required={true}
                            />
                            <InputEmail
                                control={control}
                                label={t("auth.common.email")}
                                name="email"
                                errors={errors.email}
                                rules={{
                                    validate: (value) => {
                                        const email = (value || "").trim();

                                        if (email.length > EMAIL_MAX) {
                                            return t("auth.common.maxChars", { max: EMAIL_MAX });
                                        }

                                        if (/\s/.test(email)) {
                                            return t("auth.register.emailNoSpaces");
                                        }

                                        return true;
                                    },
                                }}
                                required={true}
                            />
                            <InputPassword
                                control={control}
                                label={t("auth.common.password")}
                                name="password"
                                errors={errors.password}
                                required={true}
                                rules={passwordRules}
                                onChange={() => {
                                    if (getValues("confirmPassword")) void trigger("confirmPassword");
                                }}
                            />
                            <p className="small text-muted mb-3" style={{ marginTop: "-0.75rem" }}>
                                {t("auth.register.passwordHint")}
                            </p>
                            <InputPassword
                                control={control}
                                label={t("auth.register.confirmPassword")}
                                name="confirmPassword"
                                errors={errors.confirmPassword}
                                required={true}
                                rules={{
                                    minLength: { value: 0, message: "" },
                                    pattern: { value: /[\s\S]*/, message: "" },
                                    validate: (value) =>
                                        value === getValues("password") || t("auth.register.passwordMismatch"),
                                }}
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
                                label={isSubmitting ? t("auth.register.submitting") : t("auth.register.submit")}
                                className="w-100"
                                type="submit"
                                disabled={isSubmitting}
                            />
                        </form>

                        <p className="mt-3 mb-0 text-center">
                            {t("auth.register.haveAccount")} <Link to="/login">{t("auth.common.backToLogin")}</Link>
                        </p>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default RegisterScreen;