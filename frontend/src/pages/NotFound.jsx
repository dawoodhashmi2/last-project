import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="container py-5 my-5 text-center">
      <div className="section-eyebrow justify-content-center mb-3">Lost the trail</div>
      <h1 style={{ fontSize: "clamp(3.5rem, 12vw, 7rem)", fontWeight: 300 }}>404</h1>
      <p className="text-muted mb-4 mx-auto" style={{ maxWidth: 380 }}>
        This road doesn't lead anywhere on SafarStay. Let's get you back to the valley floor.
      </p>
      <Link className="btn btn-brand" to="/">Back to base camp</Link>
    </div>
  );
}
