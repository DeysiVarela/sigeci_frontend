import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

const LANGUAGES = [
    { code: "en", label: "English" },
    { code: "es", label: "Español" }
];

/**
 * Selector de idioma reutilizable (inglés / español).
 * Guarda la preferencia en localStorage["language"] (la misma clave que lee src/config/i18n.js)
 * y cambia el idioma de toda la aplicación con i18n.changeLanguage.
 *
 * No depende del JavaScript de Bootstrap, por eso funciona igual en el Header
 * y en pantallas sin sesión (login, registro, recuperar contraseña).
 *
 * Props:
 *  - className: clases extra para el contenedor.
 *  - toggleClassName: clases del botón que abre el menú.
 *  - showLabel: muestra el código del idioma actual (ES / EN) junto al icono.
 *  - align: "end" (menú alineado a la derecha) o "start" (a la izquierda).
 */
const LanguageSelector = ({
    className = "",
    toggleClassName = "nav-link btn btn-link",
    showLabel = false,
    align = "end"
}) => {
    const { t, i18n } = useTranslation();
    const [open, setOpen] = useState(false);
    const containerRef = useRef(null);

    const current = (i18n.resolvedLanguage || i18n.language || "es").startsWith("en") ? "en" : "es";

    useEffect(() => {
        if (!open) return undefined;

        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setOpen(false);
            }
        };
        const handleEscape = (event) => {
            if (event.key === "Escape") setOpen(false);
        };

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [open]);

    const handleLanguageChange = (language) => {
        localStorage.setItem("language", language);
        i18n.changeLanguage(language);
        setOpen(false);
    };

    return (
        <div className={`dropdown ${className}`.trim()} ref={containerRef}>
            <button
                type="button"
                className={toggleClassName}
                aria-label={t("header.changeLanguage")}
                aria-haspopup="true"
                aria-expanded={open}
                onClick={() => setOpen((prev) => !prev)}
            >
                <i className="bi bi-translate" aria-hidden="true"></i>
                {showLabel && <span className="ms-1 small fw-semibold">{current.toUpperCase()}</span>}
            </button>
            {open && (
                <ul
                    className={`dropdown-menu show ${align === "end" ? "dropdown-menu-end" : ""}`.trim()}
                    data-bs-popper="static"
                >
                    {LANGUAGES.map((lang) => (
                        <li key={lang.code}>
                            <button
                                type="button"
                                className={`dropdown-item d-flex align-items-center justify-content-between gap-3 ${current === lang.code ? "active" : ""}`}
                                onClick={() => handleLanguageChange(lang.code)}
                            >
                                <span>{lang.label}</span>
                                {current === lang.code && <i className="bi bi-check-lg" aria-hidden="true"></i>}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default LanguageSelector;
