import { Outlet } from "react-router";
import Loader from "../../components/loaders/Loader";
import LanguageSelector from "../../components/multilanguage/LanguageSelector";

const Container = () => {
    return (
        <>
            <div className="position-absolute top-0 end-0 p-3" style={{ zIndex: 1000 }}>
                <LanguageSelector showLabel toggleClassName="btn btn-sm btn-outline-secondary" />
            </div>
            <Outlet/>
            <Loader/>
        </>
    );
};

export default Container;
