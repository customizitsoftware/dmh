import React, { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { Menu, X } from "lucide-react";
import { Button } from "./Button";
import { homeForRole, signOut, useAuth } from "../helpers/supabaseAuth";
import { isStaffRole } from "../helpers/useOpenProgramme";
import styles from "./SiteLayout.module.css";

const NAV_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/about", label: "About DMH", end: false },
  { to: "/programme", label: "The Programme", end: false },
];

export const SiteLayout = ({ children }: { children: React.ReactNode }) => {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const auth = useAuth();

  useEffect(() => {
    setOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const canApply = !isStaffRole(auth.profile?.role);

  const portalLabel =
    auth.profile && (auth.profile.role === "student" || auth.profile.role === "mentor") ? "My Portal" : "Admin";

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.brand} aria-label="DMH – Discipleship and Mentorship Hub, home">
            <img src="/logo.png" alt="DMH – Discipleship &amp; Mentorship Hub" className={styles.brandLogo} />
          </Link>

          <nav className={styles.desktopNav} aria-label="Main">
            {NAV_LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ""}`}
              >
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className={styles.headerActions}>
            {auth.profile ? (
              <Button asChild variant="outline" size="sm" className={styles.desktopOnly}>
                <Link to={homeForRole(auth.profile.role)}>{portalLabel}</Link>
              </Button>
            ) : (
              <Button asChild variant="outline" size="sm" className={styles.desktopOnly}>
                <Link to="/login">Log in</Link>
              </Button>
            )}
            {canApply && (
              <Button asChild variant="primary" size="sm" className={styles.applyButton}>
                <Link to="/apply">Apply</Link>
              </Button>
            )}
            <button
              type="button"
              className={styles.menuToggle}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {open && (
          <nav className={styles.mobileNav} aria-label="Mobile">
            {NAV_LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) => `${styles.mobileLink} ${isActive ? styles.navActive : ""}`}
              >
                {l.label}
              </NavLink>
            ))}
            {canApply && (
              <NavLink to="/apply" className={styles.mobileLink}>
                Apply for Mentorship
              </NavLink>
            )}
            {auth.profile ? (
              <>
                <NavLink to={homeForRole(auth.profile.role)} className={styles.mobileLink}>
                  {portalLabel}
                </NavLink>
                <button type="button" className={styles.mobileLink} onClick={() => void signOut()}>
                  Log out
                </button>
              </>
            ) : (
              <NavLink to="/login" className={styles.mobileLink}>
                Log in
              </NavLink>
            )}
          </nav>
        )}
      </header>

      <main className={styles.main}>{children}</main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <span className={styles.footerLogoBox}>
              <img src="/logo.png" alt="DMH – Discipleship &amp; Mentorship Hub" className={styles.footerLogo} />
            </span>
            <p className={styles.footerTagline}>Grow in Christ. Discover Your Purpose. Fulfil God's Plan.</p>
          </div>
          <nav className={styles.footerLinks} aria-label="Footer">
            <Link to="/about">About DMH</Link>
            <Link to="/programme">The Programme</Link>
            {canApply && <Link to="/apply">Apply for Mentorship</Link>}
          </nav>
        </div>
        <div className={styles.footerBar}>
          <span>DMH – Grow | Learn | Lead | Impact</span>
          <span>© {new Date().getFullYear()} Discipleship and Mentorship Hub</span>
        </div>
      </footer>
    </div>
  );
};

export default SiteLayout;
