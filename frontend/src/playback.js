import { step, computeScale } from './physics.js';

export function createPlayback(canvas, clock, onError) {
  const ctx = canvas.getContext('2d');
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  let activeBodies = [];
  let hours = 0;
  let animationId;

  function draw() {
    const SCALE = computeScale(activeBodies, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(11, 14, 20, 0.12)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const body of activeBodies) {
      const screenX = centerX + body.x * SCALE;
      const screenY = centerY + body.y * SCALE;
      const displayRadius = (body.radius || 1) * 4;
      ctx.beginPath();
      ctx.arc(screenX, screenY, displayRadius, 0, 2 * Math.PI);
      ctx.fillStyle = body.color || 'white';
      ctx.fill();
    }
    clock.textContent = hours.toLocaleString('en-US') + ' h';
  }
  function pause() {
    cancelAnimationFrame(animationId);
    animationId = undefined;
  }
  function reset(bodies) {
    pause();
    activeBodies = structuredClone(bodies);
    hours = 0;
    ctx.fillStyle = 'rgb(11, 14, 20)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    draw();
  }
  function advance(count) {
    for (let i = 0; i < count; i++) step(activeBodies, 3600);
    if (activeBodies.some((b) => ![b.x, b.y, b.vx, b.vy].every(Number.isFinite))) {
      pause();
      onError('Numerical overflow. Check masses and velocities, then reset.');
      return false;
    }
    hours += count;
    draw();
    return true;
  }
  function animate() {
    if (advance(12)) animationId = requestAnimationFrame(animate);
  }
  function play() {
    pause();
    animate();
  }
  return { reset, pause, play, single: () => advance(1) };
}
