/** Fixed, pointer-less backdrop: drifting aurora blobs, grid and film grain. */
export function Ambient() {
  return (
    <div className="ambient" aria-hidden>
      <div className="ambient-blob a" />
      <div className="ambient-blob b" />
      <div className="ambient-blob c" />
      <div className="ambient-grid" />
      <div className="ambient-noise" />
    </div>
  );
}
