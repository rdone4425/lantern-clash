// Lantern Clash — screenshot scenes. `?shot=menu|fight|ko` puts the
// game into a fixed, readable state for the maker's screenshots so
// each picture shows a real render of the game's own code, not a
// staged mock-up. Without the parameter the game starts normally.
export function applyShot(match, params) {
  const shot = params.get('shot');
  if (!shot) return;
  const seed = Number(params.get('seed') ?? 7);
  match.seed = seed;
  if (shot === 'menu') {
    match.phase = 'title';
    match.p1.reset(420, 1);
    match.p2.reset(860, -1);
    return;
  }
  if (shot === 'fight') {
    match.phase = 'fight';
    match.round = 1;
    match.p1.reset(520, 1);
    match.p2.reset(700, -1);
    match.p1.hp = 62;
    match.p2.hp = 45;
    match.p1.meter = 58;
    match.p2.meter = 34;
    match.p1.wins = 0;
    match.p2.wins = 1;
    match.timer = 32 * 60;
    match.timerText = 32;
    // Both fighters drive themselves, so the scene is mid-action at
    // whatever moment the screenshot is taken: walk-ins, jabs, sweeps
    // and sparks, instead of a frozen pose that has already finished.
    match.demoFight = true;
    return;
  }
  if (shot === 'ko') {
    match.phase = 'matchEnd';
    match.round = 2;
    match.p1.reset(560, 1);
    match.p2.reset(760, -1);
    match.p1.hp = 28;
    match.p1.meter = 20;
    match.p1.wins = 2;
    match.p2.wins = 0;
    match.p2.hp = 0;
    match.p2.setState('down');
    match.winner = match.p1;
    match.banner = 'EMBER WINS!';
    match.subBanner = 'Press R to fight again';
    match.burst(700, 470, '#ffe066', 20);
    return;
  }
}
