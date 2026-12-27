import { useEffect, useRef, useState } from 'react';
import CreateSystemForm from './CreateSystemForm';
import Gallery from './Gallery';
import Crawl from './Crawl';
import ChaosMap from './ChaosMap';
import { API_URL } from './config';
import { createPlayback } from './playback';
import { parseSystem, presets, readLocal } from './systems';
import './App.css';

async function request(path, payload, signal) {
  const res = await fetch(
    API_URL + path,
    payload
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal,
        }
      : {},
  );
  if (!res.ok) throw Error('Request failed (' + res.status + ')');
  return res;
}

function Header() {
  return (
    <header className="app-header">
      <h1 className="app-title">
        Orbital <span>Sandbox</span>
      </h1>
      <svg viewBox="0 0 300 90" aria-hidden="true">
        {Array.from({ length: 26 }, (_, i) => {
          const h = 29 + i * 1.29;
          const y = h + (i < 13 ? -1 : 1) * (28 - Math.abs(i - 12.5) * 1.5);
          return (
            <path
              key={i}
              d={`M0 ${h} C110 ${h} 98 ${y} 150 ${y} S190 ${h} 300 ${h}`}
              fill="none"
              stroke="#dedcd4"
              strokeWidth={i % 3 ? 0.45 : 0.9}
            />
          );
        })}
      </svg>
    </header>
  );
}

export default function App() {
  const canvas = useRef(null);
  const clock = useRef(null);
  const playback = useRef(null);
  const prediction = useRef(null);
  const [draft, setDraft] = useState(presets[0]);
  const [selected, select] = useState(0);
  const [current, setCurrent] = useState(presets[0]);
  const [status, setStatus] = useState('Ready');
  const [feedback, setFeedback] = useState('');
  const [map, setMap] = useState(null);
  const [local, setLocal] = useState(readLocal);
  const [version, setVersion] = useState(0);
  const [saving, setSaving] = useState(false);
  const [narration, narrate] = useState('');
  const [show, setShow] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    const player = createPlayback(canvas.current, clock.current, (message) => {
      setStatus('Error');
      setFeedback(message);
    });
    player.reset(presets[0].bodies);
    playback.current = player;
    return () => {
      player.pause();
      prediction.current?.abort();
    };
  }, []);

  function clearSummary() {
    prediction.current?.abort();
    setAnalyzing(false);
    narrate('');
    setShow(false);
  }

  async function analyze(bodies) {
    const controller = new AbortController();
    prediction.current = controller;
    setAnalyzing(true);
    try {
      const result = await request('/predict-preview', { bodies }, controller.signal);
      const data = await result.json();
      if (!controller.signal.aborted) {
        narrate(data.narration);
        setShow(true);
      }
    } catch {
      if (!controller.signal.aborted)
        setFeedback('Narration unavailable. The orbit can still run.');
    } finally {
      if (!controller.signal.aborted) setAnalyzing(false);
    }
  }

  function checked(action, source = draft) {
    setFeedback('');
    try {
      action(parseSystem(source));
    } catch (err) {
      setFeedback(err.message);
    }
  }
  function edit(next) {
    playback.current.pause();
    clearSummary();
    setDraft(next);
    setStatus('Edited');
    setFeedback('');
  }
  function reset(system) {
    clearSummary();
    playback.current.reset(system.bodies);
    setCurrent(system);
    setStatus('Ready');
  }
  function load(source) {
    checked((system) => {
      setDraft(system);
      select(0);
      reset(system);
      if (window.innerWidth < 761) canvas.current.scrollIntoView({ block: 'center' });
    }, source);
  }
  function run() {
    checked((system) => {
      reset(system);
      setStatus('Running');
      playback.current.play();
      analyze(system.bodies);
      if (window.innerWidth < 761) canvas.current.scrollIntoView({ block: 'center' });
    });
  }
  function toggle() {
    if (status === 'Running') {
      playback.current.pause();
      setStatus('Paused');
    } else if (status === 'Paused') {
      setStatus('Running');
      playback.current.play();
    } else run();
  }
  function single() {
    checked((system) => {
      playback.current.pause();
      if (status === 'Edited' || status === 'Error') reset(system);
      if (playback.current.single()) setStatus('Paused');
    });
  }
  function saveLocal(system) {
    const next = [...local, system];
    setLocal(next);
    try {
      localStorage.setItem('orbital.preview', JSON.stringify(next.map((s) => [s.name, s.bodies])));
      setFeedback('Saved locally.');
    } catch {
      setFeedback('Saved for this session only.');
    }
  }
  async function publish({ name, bodies }) {
    setSaving(true);
    try {
      const check = await request('/simulations/check-duplicate', { bodies });
      const { duplicate } = await check.json();
      if (
        duplicate &&
        !window.confirm(
          `Already saved as "${duplicate.name}" (#${duplicate.id}). Save anyway? Cancel to load it.`,
        )
      ) {
        const sim = await (await request('/simulations/' + duplicate.id)).json();
        load({ name: sim.name, bodies: sim.initial_config?.bodies || sim.config.bodies });
        return;
      }
      await request('/simulations', { name, config: { bodies } });
      setVersion((v) => v + 1);
      setFeedback('Saved to public gallery.');
    } catch {
      setFeedback('Public save failed. Check the gallery before retrying.');
    } finally {
      setSaving(false);
    }
  }
  function chaos() {
    checked((system) => {
      playback.current.pause();
      if (status === 'Running') setStatus('Paused');
      setShow(false);
      setMap(system.bodies);
    });
  }
  return (
    <div className="app-shell">
      <Header />
      <aside className="sidebar">
        <div className="panel-section">
          <div className="panel-label">Bodies</div>
          <CreateSystemForm
            {...{ draft, selected, select, edit, run, saving, chaos }}
            saveLocal={() => checked(saveLocal)}
            save={() => checked(publish)}
          />
          <p role="status">{feedback}</p>
          {analyzing && <p>Analyzing system…</p>}
          {narration && (
            <button onClick={() => setShow(!show)}>
              {show ? 'Hide summary' : 'Review summary'}
            </button>
          )}
          <p>
            Chaos Map compares 25 runs with small changes to the initial velocities. Use kilograms,
            meters and meters per second.
          </p>
        </div>
        <div className="panel-section">
          <div className="panel-label">Saved systems</div>
          <Gallery {...{ load, local, version }} />
        </div>
      </aside>
      <main className="canvas-area">
        <div className="caption">
          <span>{current.name}</span>
          <span>
            {current.bodies.length} {current.bodies.length === 1 ? 'BODY' : 'BODIES'}
          </span>
        </div>
        <div id="field">
          <canvas ref={canvas} id="orbit" width="800" height="600" aria-label="N-body simulation" />
          {['tl', 'tr', 'bl', 'br'].map((pos) => (
            <i aria-hidden="true" className={'corner ' + pos} key={pos}>
              +
            </i>
          ))}
        </div>
        <div className="tools">
          <button onClick={toggle}>
            {status === 'Running' ? 'Pause' : status === 'Paused' ? 'Resume' : 'Run'}
          </button>
          <button onClick={() => checked(reset)}>Reset</button>
          <button onClick={single}>+1 h</button>
          <span id="time" ref={clock} />
        </div>
        <div className="caption">
          <small>Velocity Verlet · Δt = 3,600 s</small>
          <small>{status}</small>
        </div>
      </main>
      {show && !map && <Crawl text={narration} onFinished={() => setShow(false)} />}
      {map && <ChaosMap baseBodies={map} onClose={() => setMap(null)} />}
    </div>
  );
}
