function body(name, mass, x, y, vx, vy, radius, color) {
  return { name, mass, x, y, vx, vy, radius, color };
}

// Initial conditions only. All presets use the same integrator as user input.
const v = Math.sqrt((6.674e-11 * 1.989e30) / 3e11);
const L = 1.5e11,
  M = 1.989e30,
  U = Math.sqrt((6.674e-11 * M) / L);
const X = 0.97000436 * L,
  Y = -0.24308753 * L,
  VX = 0.466203685 * U,
  VY = 0.43236573 * U;
export const presets = [
  {
    name: 'Binary orbit',
    bodies: [
      body('A', M, -7.5e10, 0, 0, -v, 7, '#efb26b'),
      body('B', M, 7.5e10, 0, 0, v, 7, '#81d8ed'),
    ],
  },
  {
    name: 'Sun–Earth',
    bodies: [
      body('Sun', M, 0, 0, 0, 0, 15, 'yellow'),
      body('Earth', 5.972e24, 149600000000, 0, 0, 29780, 5, 'blue'),
    ],
  },
  {
    name: 'Figure eight',
    bodies: [
      body('A', M, X, Y, VX, VY, 4, '#7DD3E8'),
      body('B', M, -X, -Y, VX, VY, 4, '#E8A05C'),
      body('C', M, 0, 0, -2 * VX, -2 * VY, 4, '#C87DE8'),
    ],
  },
];

export function parseSystem({ name, bodies }) {
  if (!bodies?.length) throw Error('No bodies in this system.');
  return {
    name: name.trim() || 'Untitled system',
    bodies: bodies.map((b, i) => {
      const result = { name: b.name || 'body_' + i, color: b.color || '' };
      for (const key of ['mass', 'x', 'y', 'vx', 'vy', 'radius']) {
        const value = String(b[key] ?? '').trim();
        if (
          !value ||
          !Number.isFinite(Number(value)) ||
          (['mass', 'radius'].includes(key) && Number(value) <= 0)
        ) {
          throw Error('Body ' + (i + 1) + ' · Enter a valid ' + key + '.');
        }
        result[key] = Number(value);
      }
      if (result.color && !CSS.supports('color', result.color))
        throw Error('Body ' + (i + 1) + ' · Check the color.');
      return result;
    }),
  };
}

export function readLocal() {
  try {
    const saved = JSON.parse(localStorage.getItem('orbital.preview') || '[]');
    return saved.map(([name, bodies]) => parseSystem({ name, bodies }));
  } catch {
    return [];
  }
}
