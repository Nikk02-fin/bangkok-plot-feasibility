// Layout 2, report: the 3D on the left (60 %), a feasibility memo on the right (40 %): the verdict, the three
// answers as numbered sections, the design options, and the rules last.
import { MapView } from '../../map/MapView';
import { PRESETS } from '../../site/presets';
import { useApp, useUi } from '../../state/app';
import { HowBig, HowTall } from '../Answers';
import { Designs } from '../Designs';
import { BackToPlot } from '../BackToPlot';
import { HeightsLegend } from '../HeightsLegend';
import { PlannedWidth, RoadInput } from '../Inputs';
import { WaterEdges } from '../WaterEdges';
import { PlotFacts, Verdict } from '../PlotFacts';
import { Problems } from '../Problems';
import { RulesTable } from '../RulesTable';
import { Toolbar } from '../Toolbar';
import { MAP } from '../tokens';
import { TypeSwitch } from '../TypeSwitch';
import { verdict, verdictPending, verdictSecond } from '../verdict';
import { BLOCK_NAME } from '../../site/zone';
import { WhyPopover } from '../Why';

function Memo() {
  const r = useApp((s) => s.result);
  const i = useApp((s) => s.input);
  const presetId = useUi((s) => s.presetId);
  const drawing = useUi((s) => s.mode === 'drawing');
  const estimated = useUi((s) => s.roadEstimated);
  const preset = PRESETS.find((p) => p.id === presetId);
  const line = verdict(r, i);
  return (
    <article className="memo" aria-label="Feasibility">
      <p className="memo-plot">
        {preset ? preset.name : 'Your plot'}, {r.zone.inside === 'none' ? `outside the traced ${BLOCK_NAME} block` : 'zone ย.10'}
        {preset && <> · <a href={preset.osm} target="_blank" rel="noreferrer">outline from OpenStreetMap</a></>}
      </p>
      <Verdict className="verdict" text={drawing ? 'Drawing a new plot.' : line ?? verdictPending(r)} />
      {line && !drawing && verdictSecond(r, i) && <p className="verdict-second" data-testid="verdict-second">{verdictSecond(r, i)}</p>}
      {line && estimated && !drawing && <p className="verdict-caveat">The road width is the example's estimate: set it to confirm.</p>}
      <PlotFacts testIds />
      <div className="memo-inputs">
        <RoadInput shortHint lead={<TypeSwitch />} />
        <PlannedWidth />
        <WaterEdges />
      </div>
      <div className={drawing ? 'memo-answers answers-dimmed' : 'memo-answers'} aria-busy={drawing}>
        {line && (
          <>
            <HowBig />
            <HowTall />
            <Designs />
          </>
        )}
      </div>
      <WhyPopover />
      <section className="memo-rules" aria-labelledby="memo-rules-h">
        <h2 id="memo-rules-h" className="answer-q">The rules behind these numbers</h2>
        {line ? <RulesTable /> : <p className="answer-note">The rules appear once the outline, its road edge and the road width are set.</p>}
      </section>
    </article>
  );
}

export function Report({ onSiteError }: { onSiteError(): void }) {
  return (
    <div className="body body-report">
      <div className="stage">
        <Toolbar />
        <BackToPlot />
        <Problems />
        <div className="legend-corner"><HeightsLegend /></div>
        <MapView tokens={MAP} onSiteError={onSiteError} />
      </div>
      <Memo />
    </div>
  );
}
