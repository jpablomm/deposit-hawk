export default function Home() {
  return (
    <main className="wrap">
      <h1>Deposit Hawk</h1>
      <p className="lede">
        Your landlord kept your security deposit. We don&apos;t just explain your
        rights — we verify the statute, do the penalty math, and put a
        court-ready demand in the mail.
      </p>

      <div className="card" style={{ marginBottom: 24 }}>
        <p className="muted" style={{ margin: 0 }}>
          The intake → adjudication → act flow is under construction. This is the
          M0 scaffold; the California vertical slice lands next.
        </p>
      </div>

      <p className="disclaimer">
        Deposit Hawk provides self-help document preparation with citations to
        primary legal sources. It is <strong>not legal advice</strong> and is not
        a substitute for an attorney. Nothing here creates an attorney–client
        relationship.
      </p>
    </main>
  );
}
