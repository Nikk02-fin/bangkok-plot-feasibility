const COMMIT = (import.meta.env.VITE_COMMIT as string | undefined) ?? 'local';

export function App() {
  return (
    <main>
      <h1>Bangkok plot feasibility</h1>
      <p>Zone ย.10, Bangkok Comprehensive Plan B.E. 2556</p>
      <p data-testid="commit">Build {COMMIT.slice(0, 7)}</p>
    </main>
  );
}
