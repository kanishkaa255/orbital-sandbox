import { presets } from './systems';

export default function Gallery({ load, local }) {
  return (
    <>
      {Object.entries({ Examples: presets, Local: local }).map(
        ([label, items]) =>
          items.length > 0 && (
            <section key={label}>
              <h3>{label}</h3>
              <ul className="gallery-list">
                {items.map((sim, i) => (
                  <li key={i} className="gallery-item">
                    <div>{sim.name}</div>
                    <button onClick={() => load(sim)}>Load</button>
                  </li>
                ))}
              </ul>
            </section>
          ),
      )}
    </>
  );
}
