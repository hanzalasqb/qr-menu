export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-content-center p-6 text-center">
      <h1 className="font-display text-3xl font-bold">This page does not exist</h1>
      <p className="mt-3 text-muted">If you scanned a QR code on your table, the code may have been replaced. Please ask the staff for a new one.</p>
    </main>
  );
}