const fields = {
  name: 'Name',
  mass: 'Mass (kg)',
  x: 'x (m)',
  y: 'y (m)',
  vx: 'vₓ (m/s)',
  vy: 'vᵧ (m/s)',
  radius: 'Radius (display)',
  color: 'Color',
};

export default function CreateSystemForm({
  draft,
  selected,
  select,
  edit,
  run,
  save,
  saving,
  saveLocal,
  chaos,
}) {
  const { name, bodies } = draft;
  const body = bodies[selected];
  function update(key, value) {
    edit({ ...draft, bodies: bodies.map((b, i) => (i === selected ? { ...b, [key]: value } : b)) });
  }
  function add() {
    edit({
      ...draft,
      bodies: [
        ...bodies,
        {
          name: 'Body ' + (bodies.length + 1),
          mass: 5.97e24,
          x: 0,
          y: 1.5e11 * bodies.length,
          vx: -29000,
          vy: 0,
          radius: 4,
          color: '#cbb1ff',
        },
      ],
    });
    select(bodies.length);
  }
  function remove() {
    edit({ ...draft, bodies: bodies.filter((_, i) => i !== selected) });
    select(Math.max(0, selected - 1));
  }
  return (
    <section
      id="editor"
      aria-label="Initial conditions"
      onKeyDown={(event) => {
        if (
          event.key === 'Enter' &&
          event.target.tagName === 'INPUT' &&
          !event.nativeEvent.isComposing
        )
          run();
      }}
    >
      <label>
        System name
        <input value={name} onChange={(e) => edit({ ...draft, name: e.target.value })} />
      </label>
      <div className="line">
        <select
          aria-label="Edit body"
          value={selected}
          onChange={(e) => select(Number(e.target.value))}
        >
          {bodies.map((b, i) => (
            <option key={i} value={i}>
              {i + 1} · {b.name || 'Unnamed'}
            </option>
          ))}
        </select>
        <button disabled={bodies.length === 1} onClick={remove}>
          Remove
        </button>
      </div>
      <div id="fields">
        {Object.entries(fields).map(([key, label]) => (
          <label key={key}>
            {label}
            <input value={body[key] ?? ''} onChange={(e) => update(key, e.target.value)} />
          </label>
        ))}
      </div>
      <div className="line">
        <button onClick={add}>+ Add body</button>
        <button type="button" className="primary" onClick={run}>
          Run
        </button>
      </div>
      <button onClick={saveLocal}>Save to local gallery</button>
      <button disabled={saving} onClick={save}>
        {saving ? 'Saving…' : 'Save to public gallery'}
      </button>
      <button id="chaos" onClick={chaos}>
        Chaos Map ↗
      </button>
    </section>
  );
}
