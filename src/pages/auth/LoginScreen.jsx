import { useContext, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import ReCAPTCHA from "react-google-recaptcha";
import InputEmail from "../../components/inputs/InputEmail";
import InputPassword from "../../components/inputs/InputPassword";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import HandlerApp from "../../utils/HandlerApp";
import { useFetch } from "../../hooks/useFetch";
import { AppContext } from "../../context/AppContext";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";

const CAPTCHA_MISSING = "auth.common.captchaRequired";

const LoginScreen = () => {
    const { t, i18n } = useTranslation();
    const nav               = useNavigate();
    const handlerApp        = HandlerApp();
    const api               = useFetch();
    const captchaRef        = useRef(null);

    const {setApp} = useContext(AppContext);

    const [captchaToken, setCaptchaToken] = useState("");
    const [submitError, setSubmitError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const captchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

    const { control, handleSubmit, formState: { errors }, setError } = useForm({
        mode: "onBlur",
    });
    
    const submitData = async (data) => {
        if (!captchaSiteKey) {
            console.error("El CAPTCHA no está configurado. Comunícate con soporte.");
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
            let body = {...data};
            let res = await api.post('auth/login', body, null, captchaToken);
            if(res.success){
                let data = res.data;
                localStorage.setItem("token", data.token);
                localStorage.setItem("refreshToken", data.refresh_token);
                localStorage.setItem("name", data.user.name);
                localStorage.setItem("lastname", data.user.lastname);
                localStorage.setItem("email", data.user.email);
                localStorage.setItem("id", data.user.id);
                
                let profiles = data.user.profiles;
                
                let profile = null;
                if(profiles.length > 1){
                    handlerApp.setLoader(false);
                    res = await Swal.fire({
                        title: t("auth.login.selectProfile"),
                        confirmButtonText: t("common.accept"),
                        input: "select",
                        inputOptions: profiles.reduce((acc, profile) => {
                            acc[profile.id] = profile.name;
                            return acc;
                        }, {}),
                        inputValidator: (value) => {
                            if (!value) {
                                return t("auth.login.selectProfileRequired");
                            }
                        },
                    });
                    profile = parseInt(res.value);
                }else{
                    profile = parseInt(profiles[0].id);
                }
                
                localStorage.setItem("profiles", JSON.stringify(profiles));
                localStorage.setItem("profile", profile);

                setApp((app) => ({ ...app, profile, profiles, user: data.user, token: data.token, isAuthenticated: true }));
                nav("/home");
            }else{
                setSubmitError("auth.login.failed");
            }
        } catch (error) {
            if (error.status === 401 || error.status === 403) {
                setError("email", { type: "server", message: "auth.login.invalidCredentials" });
                setError("password", { type: "server", message: "auth.login.invalidCredentials" });
                setSubmitError("auth.login.credentialsFailed");
            } else if (error?.isAxiosError) {
                setSubmitError("auth.common.connectionError");
            } else {
                setSubmitError("auth.login.failed");
            }
            captchaRef.current?.reset();
            setCaptchaToken("");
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
                    <img
                        src="/logo-sigeci-login.png"
                        alt={import.meta.env.VITE_PROJECT_NAME || "SIGECI"}
                        className="img-fluid"
                        style={{ maxHeight: "88px", objectFit: "contain" }}
                    />
                </div>
                <div className="card">
                    <div className="card-body login-card-body">
                        <p className="login-box-msg">{t("auth.login.title")}</p>

                        <form onSubmit={submitForm} noValidate>
                            <InputEmail
                                control={control}
                                label={t("auth.common.email")}
                                name="email"
                                errors={errors.email}
                                required={true}
                            />
                            {errors.email?.type === "server" && (
                                <p className="small text-danger mt-1" role="alert">{t(errors.email.message)}</p>
                            )}
                            <InputPassword
                                control={control}
                                label={t("auth.common.password")}
                                name="password"
                                placeholder={t("auth.common.password")}
                                errors={errors.password}
                                required={true}
                            />
                            {errors.password?.type === "server" && (
                                <p className="small text-danger mt-1" role="alert">{t(errors.password.message)}</p>
                            )}

                            <div className="mb-3 captcha-container" aria-describedby="captcha-error">
                                {captchaSiteKey ? (
                                    <ReCAPTCHA
                                        ref={captchaRef}
                                        sitekey={captchaSiteKey}
                                        hl={i18n.language}
                                        onChange={(token) => {
                                            console.log({token});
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

                            <div className="row mb-3">
                                <div className="col-8">
                                    <div className="form-check">
                                        <input className="form-check-input" type="checkbox" value="" id="flexCheckDefault" />
                                        <label className="form-check-label" htmlFor="flexCheckDefault">
                                            {t("auth.login.rememberMe")}
                                        </label>
                                    </div>
                                </div>
                            </div>
                            <ButtonPrimary
                                label={isSubmitting ? t("auth.login.submitting") : t("auth.login.submit")}
                                className="w-100"
                                type="submit"
                                disabled={isSubmitting}
                            />
                        </form>

                        <div className="social-auth-links text-center d-grid gap-2">
                            <button type="button" className="btn btn-danger" disabled>
                                <i className="bi bi-google me-2"></i>{t("auth.login.google")}
                            </button>
                        </div>

                        <p className="mb-1">
                            <Link to="/forgot-password">{t("auth.login.forgotPassword")}</Link>
                        </p>
                        <p className="mb-0">
                            {t("auth.login.noAccount")} <Link to="/register">{t("auth.login.register")}</Link>
                        </p>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default LoginScreen;