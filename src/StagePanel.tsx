import { ArrowUpRight, CircleHelp, Crosshair } from "lucide-react";
import type { StageResult } from "./types";
export function StagePanel({ result }: { result: StageResult }) {
  return (
    <aside className="stage-panel" aria-label="Staging interpretation">
      <div className="stage-result" aria-live="polite" aria-atomic="true">
        <div className="eyebrow">
          <span className="live-dot" /> pT CATEGORY
        </div>
        <div className="stage-value" data-testid="stage-category">
          {result.category}
        </div>
        <div className="stage-divider" />
        <h3>Current finding</h3>
        <p>{result.finding}</p>
        <div className="structure-pill">
          <Crosshair size={14} />
          {result.structure}
        </div>
      </div>
      <div className="next-stage">
        <span className="icon-box">
          <ArrowUpRight size={20} />
        </span>
        <div>
          <h3>What changes the stage?</h3>
          <p>{result.next}</p>
        </div>
      </div>
      <div className="clinical-note">
        <CircleHelp size={17} />
        <p>
          {result.caveat}
        </p>
      </div>
      <div className="review-label">
        <span /> Medical review pending
      </div>
    </aside>
  );
}
