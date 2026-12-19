import { Link } from "react-router";
import { Button } from "../components/Button";

export default function NotFoundPage() {
  return (
    <section style={{ padding: "var(--spacing-16) var(--spacing-4)", textAlign: "center" }}>
      <title>Page not found | DMH</title>
      <h1 style={{ fontFamily: "var(--font-family-display)", color: "var(--primary)", fontSize: "2.2rem", margin: "0 0 var(--spacing-3)" }}>
        Page not found
      </h1>
      <p style={{ color: "var(--muted-foreground)", margin: "0 0 var(--spacing-6)" }}>The page you are looking for does not exist.</p>
      <Button asChild>
        <Link to="/">Go to the home page</Link>
      </Button>
    </section>
  );
}
