import Link from "next/link";

export default function NotFound() {
  return (
    <main className="notice">
      <h1>Page not found</h1>
      <p>The link may be wrong, or the list may have been deleted.</p>
      <Link className="button" href="/lists">
        Go to your lists
      </Link>
    </main>
  );
}
