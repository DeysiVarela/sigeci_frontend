import { useTranslation } from "react-i18next";

const Footer = () => {
  const { t } = useTranslation();

  return (
    <footer className="app-footer footer-desarrollo small text-muted">
      <div className="float-end d-none d-sm-inline small px-4">SIGECI v1.0</div>
      &nbsp;{t("footer.developedBy")}
    </footer>
  );
};

export default Footer;
