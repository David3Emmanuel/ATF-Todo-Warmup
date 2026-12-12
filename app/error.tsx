"use client";

export default function ErrorPage() {
  return (
    <main className="notice">
      <h1>This page didn&rsquo;t load</h1>
      <p>Something went wrong on our side. Please try again in a moment.</p>
      <button className="button" onClick={() => window.location.reload()}>
        Try again
      </button>
    </main>
  );
}
