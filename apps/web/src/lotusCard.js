export function drawCard(canvas, flower, language, withStreak) {
  const ctx = canvas.getContext('2d');
  const my = language === 'my';
  ctx.fillStyle = '#faf6ed';
  ctx.fillRect(0, 0, 960, 960);
  ctx.translate(480, 405);
  const size = flower.large ? 1 : 0.75;
  ctx.scale(size, size);
  for (const angle of [-1.1, 1.1, -.65, .65, 0]) {
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 48);
    ctx.bezierCurveTo(-98, -24, -48, -104, 0, -188);
    ctx.bezierCurveTo(48, -104, 98, -24, 0, 48);
    ctx.fillStyle = angle === 0 ? '#dca5a5' : '#e7c1b3';
    ctx.fill();
    ctx.strokeStyle = '#9c6557';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
  ctx.resetTransform();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#693c2a';
  ctx.font = '44px sans-serif';
  const title = my ? 'ကုသိုလ်အမှတ်တရ' : 'In remembrance of good deeds';
  ctx.fillText(title, 480, 570, 860);
  ctx.font = '32px sans-serif';
  ctx.fillText(flower.day, 480, 648);
  if (withStreak) ctx.fillText(flower.streak + (my ? ' ရက်ဆက်တိုက်' : ' consecutive days'), 480, 720);
  ctx.font = '30px Georgia, serif';
  ctx.fillText('Dhamma Vijaya', 480, 850);
}
