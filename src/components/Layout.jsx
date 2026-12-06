import { useEffect, useState, useRef } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import useRouteSeo from "../useRouteSeo.js";
import { LogoIcon } from "../components/Logo.jsx";

export const Layout = () => {
  const navRef = useRef(null);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const [hidden, setHidden] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  useRouteSeo();
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  useEffect(() => {
    setOpen(false);
    setHidden(false);
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    let lastY = Math.max(0, window.scrollY);
    let anchorY = lastY; // jahan se current direction shuru hui
    let dir = 0; // 1 = neeche, -1 = upar
    let ticking = false;
    const THRESHOLD = 12; // itne px lagatar ek taraf scroll hone par hi badlega

    const onScroll = () => {
      if (ticking) return;
      ticking = true;

      requestAnimationFrame(() => {
        const y = Math.max(0, window.scrollY);

        if (y !== lastY) {
          const d = y > lastY ? 1 : -1;
          if (d !== dir) {
            dir = d;
            anchorY = lastY; // direction badli, naya anchor
          }

          if (y < 80) setHidden(false);
          else if (dir === 1 && y - anchorY > THRESHOLD && !open)
            setHidden(true);
          else if (dir === -1 && anchorY - y > THRESHOLD) setHidden(false);

          lastY = y;
        }
        ticking = false;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [open]);
  return (
    <>
      <header className={hidden ? "site-header hide" : "site-header"}>
        <nav className="nav-inner" ref={navRef} aria-label="Main navigation">
          <Link to="/" className="logo" aria-label="Mr Calculate home">
            <LogoIcon size={34} />
            <span>Mr Calculate</span>
          </Link>

          <button
            className="burger"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="main-menu"
            onClick={() => setOpen((o) => !o)}
          >
            <span className={open ? "bars open" : "bars"} />
          </button>

          <div id="main-menu" className={open ? "menu open" : "menu"}>
            <NavLink to="/" end className="link">
              Home
            </NavLink>

            {/* Tools menu  */}

            <div
              className="tools-dropdown"
              onMouseEnter={() => {
                if (window.innerWidth > 768) setIsOpen(true);
              }}
              onMouseLeave={() => {
                if (window.innerWidth > 768) setIsOpen(false);
              }}
            >
              <button
                className="tools-dropdown-btn link"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-expanded={isOpen}
              >
                GPA Calculators
                <span className={`arrow ${isOpen ? "rotate" : ""}`}></span>
              </button>

              {isOpen && (
                <div className="tools-dropdown-menu">
                  <NavLink
                    to="/college-gpa-calculator"
                    onClick={() => setIsOpen(false)}
                    className="link"
                  >
                    College GPA
                  </NavLink>

                  <NavLink
                    to="/cumulative-gpa-calculator"
                    onClick={() => setIsOpen(false)}
                    className="link"
                  >
                    Cumulative GPA
                  </NavLink>
                  <NavLink
                    to="/cgpa-to-percentage-calculator"
                    onClick={() => {
                      setIsOpen(false);
                    }}
                    className="link"
                  >
                    CGPA to Percentage
                  </NavLink>
                </div>
              )}
            </div>

            <NavLink to="/faqs" className="link">
              FAQs
            </NavLink>

            <NavLink to="/contact-us" className="link">
              Contact Us
            </NavLink>
            <Link to="/college-gpa-calculator" className="nav-cta">
              Calculate GPA
            </Link>
          </div>
        </nav>
      </header>
      <Outlet />

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-top">
            <div className="footer-about">
              <Link to="/" className="logo">
                <LogoIcon size={34} />
                Mr Calculate
              </Link>
              <p>
                Free, fast and accurate online calculators for students and
                everyday use. No signup needed.
              </p>
            </div>

            <div className="footer-col">
              <h3>Calculators</h3>
              <ul>
                <li>
                  <Link to="/college-gpa-calculator">
                    College GPA Calculator
                  </Link>
                </li>
                <li>
                  <Link to="/cumulative-gpa-calculator">
                    Cumulative GPA Calculator
                  </Link>
                </li>
                <li>
                  <span className="soon">More tools (soon)</span>
                </li>
              </ul>
            </div>

            <div className="footer-col">
              <h3>Site</h3>
              <ul>
                <li>
                  <Link to="/">Home</Link>
                </li>
                <li>
                  <Link to="/terms-of-use">Terms of Use</Link>
                </li>
                <li>
                  <Link to="/privacy-policy">Privacy Policy</Link>
                </li>
                <li>
                  <Link to="/faqs">FAQS</Link>
                </li>
                <li>
                  <Link to="/contact-us">Contact Us</Link>
                </li>
                <li>
                  <Link to="/about-us">About Us</Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <p>
              © {new Date().getFullYear()} mr-calculate. All rights reserved.
            </p>
            <p>
              Results are estimates. Please verify important figures before
              making any decision.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
};
export default Layout;
