// Layout 1, hero: the 3D fills the screen. A slim strip for the plot and the road, three answer cards along
// the bottom, the rules in a drawer from the right, closed until asked for.
import { MapView } from '../../map/MapView';
import { useApp, useUi } from '../../state/app';
import { HowBig, HowTall, Looks } from '../Answers';
import { BackToPlot } from '../BackToPlot';
import { HeightsLegend } from '../HeightsLegend';
import { PlotFacts, Verdict } from '../PlotFacts';
import { Problems } from '../Problems';
import { RulesDrawer, RulesTab } from '../RulesDrawer';
import { InputStrip } from '../Toolbar';
import { MAP } from '../tokens';
import { verdict } from '../verdict';

function Cards() {
  const r = useApp((s) => s.result);
  const i = useApp((s) => s.input);
  const drawing = useUi((s) => s.mode === 'drawing');
  const estimated = useUi((s) => s.roadEstimated);
  const rulesOpen = useUi((s) => s.rulesOpen);
  const line = verdict(r, i);
  if (!line || rulesOpen) return null;
  return (
    <div className={drawing ? 'hero-answers answers-dimmed' : 'hero-answers'} aria-busy={drawing}>
      <div className="hero-head">
        <Verdict className="hero-verdict" text={drawing ? 'Drawing a new plot. The numbers return when you finish.' : line} />
        {estimated && !drawing && <p className="verdict-caveat">The road width is the example's estimate: set it to confirm.</p>}
        <PlotFacts />
      </div>
      <div className="hero-cards">
        <HowBig variant="card" />
        <HowTall variant="card" />
        <Looks variant="card" />
      </div>
    </div>
  );
}

export function Hero({ onSiteError }: { onSiteError(): void }) {
  return (
    <div className="body body-hero">
      <div className="stage">
        <InputStrip />
        <div className="hero-side">
          <RulesTab />
          <HeightsLegend compact />
        </div>
        <BackToPlot />
        <Problems />
        <Cards />
        <RulesDrawer />
        <MapView tokens={MAP} onSiteError={onSiteError} controls="bottom-right" framing={{ headroom: 0.24, bottomPx: 250 }} />
      </div>
    </div>
  );
}
