import { useEffect, useState } from 'react';
import { API_URL } from './config';
import { presets } from './systems';

export default function Gallery({ load, local, version }) {
  const [remote, setRemote] = useState([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch(API_URL + '/simulations', { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw Error('Gallery unavailable');
        return res.json();
      })
      .then((data) => {
        setRemote(
          data.map((sim) => ({
            name: sim.name,
            id: sim.id,
            bodies: sim.initial_config?.bodies || sim.config.bodies,
          })),
        );
        setError(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [version]);

  return (
    <>
      {Object.entries({ Examples: presets, Local: local, Public: remote }).map(
        ([label, items]) =>
          items.length > 0 && (
            <section key={label}>
              <h3>{label}</h3>
              <ul className="gallery-list">
                {items.map((sim, i) => (
                  <li key={sim.id ?? i} className="gallery-item">
                    <div>
                      {sim.name}
                      {sim.id != null && (
                        <small>
                          #{sim.id} · {sim.bodies.length} bodies ·{' '}
                          {sim.bodies.reduce((s, b) => s + Number(b.mass), 0).toExponential(2)} kg
                        </small>
                      )}
                    </div>
                    <button onClick={() => load(sim)}>Load</button>
                  </li>
                ))}
              </ul>
            </section>
          ),
      )}
      {error && <p>Public gallery unavailable. Examples and local saves still work.</p>}
    </>
  );
}
