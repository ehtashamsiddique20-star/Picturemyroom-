export default function Home() {
  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "48px 24px" }}>
      <h1 style={{ fontSize: 40, marginBottom: 8 }}>PictureMyRoom</h1>
      <p style={{ fontSize: 18, color: "#444" }}>
        Upload a photo of your room. Get a redesign in your style — with real
        furniture that matches what's actually in the picture, inside your budget.
      </p>
      <ul style={{ lineHeight: 1.9, fontSize: 16 }}>
        <li>Free: 5 designs a day. No card, no watermark.</li>
        <li>Product matching included free — exact item first, honest alternatives after.</li>
        <li>Keep the furniture you love; redesign around it.</li>
        <li>No weekly plans. No trial traps. Monthly only. Cancel anytime.</li>
      </ul>
      <p style={{ color: "#666" }}>The full studio opens here at launch.</p>
    </main>
  );
}
