import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { useFetch } from "../../hooks/useFetch";
import HandlerApp from "../../utils/HandlerApp";
import InputPin from "../../components/inputs/InputPin";
import InputPassword from "../../components/inputs/InputPassword";
import ButtonPrimary from "../../components/buttons/ButtonPrimary";
import ButtonLink from "../../components/buttons/ButtonLink";
import { useTranslation } from "react-i18next";

const RESEND_SECONDS = 60;

const getSecondsLeft = () => {
    const sentAt = Number(sessionStorage.getItem("recovery_sent_at") || 0);
    if (!sentAt) return 0;
    return Math.max(0, RESEND_SECONDS - Math.floor((Date.now() - sentAt) / 1000));
};

const markSent = (secondsLeft = RESEND_SECONDS) => {
    sessionStorage.setItem("recovery_sent_at", String(Date.now() - (RESEND_SECONDS - secondsLeft) * 1000));
};

const ResetPinScreen = () => {
    const { t } = useTranslation();
    const nav = useNavigate();
    const handlerApp = HandlerApp();
    const api = useFetch();

    const { control, handleSubmit, formState: { errors } } = useForm();

    useEffect(() => {
        const email = sessionStorage.getItem("recovery_email");
        if (!email) {
            nav("/forgot-password");
        }
    }, [nav]);

    const [error, setError] = useState("");
    const [info, setInfo] = useState("");
    const [secondsLeft, setSecondsLeft] = useState(getSecondsLeft);

    useEffect(() => {
        if (secondsLeft <= 0) return undefined;
        const timer = setTimeout(() => setSecondsLeft(getSecondsLeft()), 1000);
        return () => clearTimeout(timer);
    }, [secondsLeft]);

    const resendPin = async () => {
        if (secondsLeft > 0) return;
        handlerApp.setLoader(true);
        setError("");
        setInfo("");
        try {
            await api.post("auth/password/forgot", { email: sessionStorage.getItem("recovery_email") });
            markSent();
            setSecondsLeft(RESEND_SECONDS);
            setInfo("auth.reset.resent");
        } catch (requestError) {
            setError(requestError?.isAxiosError ? "auth.common.connectionError" : "auth.reset.resendFailed");
            if (requestError.status === 429) {
                const match = /(\d+)/.exec(requestError.message);
                if (match) {
                    markSent(Number(match[1]));
                    setSecondsLeft(getSecondsLeft());
                }
            }
        } finally {
            handlerApp.setLoader(false);
        }
    };

    const submitData = async (data) => {
        handlerApp.setLoader(true);
        setError("");
        try {
            await api.post("auth/password/reset", {
                email: sessionStorage.getItem("recovery_email"),
                pin: data.pin,
                password: data.password,
            });
            handlerApp.setLoader(false);
            sessionStorage.removeItem("recovery_email");
            nav("/login");
        } catch (requestError) {
            setError(requestError?.isAxiosError ? "auth.common.connectionError" : "auth.reset.failed");
            handlerApp.setLoader(false);
        }
    };

    return (
        <div className="login-page bg-body-secondary">
            <main className="login-box">
                <div className="login-logo mb-3 text-center">
                    <Link to="/login">
                        <img
                            src="/logo-sigeci-login.png"
                            alt={import.meta.env.VITE_PROJECT_NAME || "SIGECI"}
                            className="img-fluid"
                            style={{ maxHeight: "88px", objectFit: "contain" }}
                        />
                    </Link>
                </div>
                <div className="card">
                    <div className="card-body login-card-body">
                        <p className="login-box-msg">{t("auth.reset.title")}</p>
                        <p className="small text-muted text-center mb-3">
                            {t("auth.reset.hint")}
                        </p>

                        <form>
                            <InputPin
                                control={control}
                                label={t("auth.reset.pinLabel")}
                                name="pin"
                                errors={errors.pin}
                                required={true}
                                length={6}
                            />

                            <InputPassword
                                control={control}
                                label={t("auth.reset.newPassword")}
                                name="password"
                                placeholder={t("auth.reset.newPassword")}
                                errors={errors.password}
                                required={true}
                            />

                            <ButtonPrimary
                                label={t("auth.reset.confirm")}
                                className="w-100"
                                onClick={handleSubmit(submitData)}
                            />
                            {error && <div className="alert alert-danger mt-3" role="alert">{t(error)}</div>}
                            {info && <div className="alert alert-success mt-3" role="status">{t(info)}</div>}
                        </form>

                        <p className="mt-3 mb-0 text-center">
                            <ButtonLink
                                label={secondsLeft > 0 ? t("auth.reset.resendIn", { seconds: secondsLeft }) : t("auth.reset.resend")}
                                onClick={resendPin}
                                disabled={secondsLeft > 0}
                            />
                        </p>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default ResetPinScreen;