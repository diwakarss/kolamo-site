/* The packs a first-screen topic opens into (chapter 2). Keyed by the topic's name in topics.js.
   Each has three modules of lessons, one marked practice item and the tool the subject needs, drawn
   on a 200 x 112 grid: .l line, .a accent fill, .as accent stroke, .m chalk fill, .t text, .k mono text. */
window.STAGE_PACKS = {
  'Chess openings': {
    mods: [['First moves', ['Control the centre', 'Develop knights before bishops']], ['Answers to 1.e4', ['The Sicilian', 'The French']], ['Traps', ['Spotting a fork']]],
    q: 'Black answers 1.e4 with c5. What is this opening called?', a: 'The Sicilian Defence',
    tool: 'Opening board',
    svg: '<g class="board"></g><path class="as arw" d="M62 85V64"/><path class="as arw-h" d="M56 68l6-7 6 7"/><path class="l arw" d="M38 25v21"/><path class="l arw-h" d="M32 42l6 7 6-7"/><text class="k" x="120" y="34">1. e4  c5</text><text class="k" x="120" y="56">2. Nf3 d6</text><text class="k m-t" x="120" y="78">3. d4 …</text>'
  },
  Spanish: {
    mods: [['Getting by', ['Greetings and please', 'Ordering in a café']], ['Present tense', ['Regular -ar verbs', 'Ser and estar']], ['Listening', ['Numbers at speed']]],
    q: 'Say “I would like a coffee” in Spanish.', a: 'Quisiera un café',
    tool: 'Verb table',
    svg: '<text class="k b" x="12" y="20">hablar</text><path class="l thin" d="M12 30H188M12 50H188M12 70H188M12 90H188M96 30v80"/><text class="k" x="20" y="45">yo</text><text class="k" x="104" y="45">hablo</text><text class="k" x="20" y="65">tú</text><text class="k" x="104" y="65">hablas</text><text class="k" x="20" y="85">él, ella</text><text class="k" x="104" y="85">habla</text><text class="k" x="20" y="105">nosotros</text><rect class="as box" x="102" y="93" width="80" height="16" rx="3"/>'
  },
  'First aid': {
    mods: [['Danger and help', ['Check for danger first', 'Calling for help']], ['Hands-only CPR', ['Where to push', 'Rate and depth']], ['Bleeding', ['Pressure and raising']]],
    q: 'How many chest compressions a minute in CPR?', a: '100 to 120',
    tool: 'Compression counter',
    svg: '<circle class="l" cx="50" cy="56" r="40" stroke-width="7" opacity=".25"/><circle class="as ring" cx="50" cy="56" r="40" stroke-width="7" pathLength="30" stroke-dasharray="18 30" transform="rotate(-90 50 56)"/><text class="t b" x="50" y="62">18</text><text class="k m-t" x="50" y="78" text-anchor="middle">of 30</text><text class="k" x="110" y="44">110 a minute</text><circle class="a" cx="114" cy="64" r="4"/><circle class="a" cx="130" cy="64" r="4"/><circle class="a" cx="146" cy="64" r="4"/><circle class="m" cx="162" cy="64" r="4"/><circle class="m" cx="178" cy="64" r="4"/><text class="k m-t" x="110" y="90">push hard</text>'
  },
  'The night sky': {
    mods: [['Finding your way', ['The Plough', 'Finding the North Star']], ['The moon', ['Phases in one month']], ['Planets', ['Telling a planet from a star', 'Jupiter’s moons']]],
    q: 'Which star do the Plough’s two end stars point to?', a: 'Polaris, the North Star',
    tool: 'Star finder',
    svg: '<path class="l thin" d="M20 82l26-6 22 4 20 10 34-4 4-22-30-4-8 16"/><g class="m"><circle cx="20" cy="82" r="3"/><circle cx="46" cy="76" r="3"/><circle cx="68" cy="80" r="3"/><circle cx="88" cy="90" r="3"/><circle cx="122" cy="86" r="3.4"/><circle cx="126" cy="64" r="3.4"/><circle cx="96" cy="60" r="3"/></g><path class="as dash" d="M126 60l2-34"/><path class="a" d="M128 4l3.4 8.6 9 .8-6.8 6 2 8.8-7.6-4.6-7.6 4.6 2-8.8-6.8-6 9-.8z"/><text class="k" x="146" y="22">Polaris</text>'
  },
  Python: {
    mods: [['Basics', ['Values and names', 'Lists']], ['Making choices', ['if and else', 'Loops']], ['Functions', ['Writing your own', 'Testing it']]],
    q: 'What does len([3, 1, 4]) return?', a: '3',
    tool: 'Code runner',
    svg: '<rect class="l thin" x="8" y="6" width="184" height="62" rx="6"/><text class="k" x="18" y="26"><tspan class="kw">def</tspan> total(xs):</text><text class="k" x="18" y="44">    <tspan class="kw">return</tspan> sum(xs)</text><text class="k m-t" x="18" y="60">total([3, 1, 4])</text><rect class="a" x="8" y="78" width="54" height="24" rx="6"/><text class="k on" x="35" y="94" text-anchor="middle">Run</text><path class="as" d="M76 90l5 5 9-10"/><text class="k" x="98" y="95">3 checks pass</text>'
  },
  'Bird calls': {
    mods: [['Listening', ['Song or call?', 'Slowing a song down']], ['Garden birds', ['Robin and wren', 'Blackbird and thrush']], ['Fields', ['The yellowhammer']]],
    q: 'Which bird sings “a little bit of bread and no cheese”?', a: 'The yellowhammer',
    tool: 'Call matcher',
    svg: '<path class="l thin" d="M10 8v86h182"/><path class="as" d="M22 70l6-30M34 70l6-30M46 70l6-30M58 70l6-30M70 70l6-30M82 70l6-30M100 64c10-20 24-24 40-22M150 66c4-26 14-36 30-30"/><text class="k m-t" x="16" y="14">pitch</text><text class="k m-t" x="160" y="108">time</text><text class="k" x="104" y="24">yellowhammer</text>'
  },
  Piano: {
    mods: [['At the keys', ['Finding middle C', 'Five-finger position']], ['Chords', ['C, F and G major', 'Moving between them']], ['Reading', ['Notes on the treble staff']]],
    q: 'Which notes make a C major chord?', a: 'C, E and G',
    tool: 'Keyboard',
    svg: '<g class="keys"></g>'
  },
  Photography: {
    mods: [['Exposure', ['Aperture', 'Shutter speed', 'ISO']], ['Light', ['Golden hour']], ['Composition', ['The rule of thirds']]],
    q: 'Which lets in more light: f/2.8 or f/8?', a: 'f/2.8',
    tool: 'Exposure triangle',
    svg: '<text class="k" x="8" y="22">Aperture</text><text class="k" x="8" y="52">Shutter</text><text class="k" x="8" y="82">ISO</text><path class="l thin" d="M72 18H150M72 48H150M72 78H150"/><circle class="a" cx="88" cy="18" r="6"/><circle class="a" cx="122" cy="48" r="6"/><circle class="a" cx="98" cy="78" r="6"/><text class="k" x="158" y="22">f/2.8</text><text class="k" x="158" y="52">1/250</text><text class="k" x="158" y="82">400</text><path class="l thin" d="M72 104H190M131 98v12"/><path class="as" d="M126 104h10"/><text class="k m-t" x="8" y="108">exposure</text>'
  }
}

/* the pieces that are easier to make in a loop */
;(() => {
  const P = window.STAGE_PACKS
  let b = ''
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) if ((r + f) % 2) b += `<rect x="${8 + f * 12}" y="${7 + r * 12}" width="12" height="12"/>`
  P['Chess openings'].svg = P['Chess openings'].svg.replace('<g class="board"></g>', `<rect class="sq-l" x="8" y="7" width="96" height="96"/><g class="sq-d">${b}</g><rect class="l thin" x="8" y="7" width="96" height="96"/>`)
  let k = '', w = 13.4
  const on = { 0: 'C', 2: 'E', 4: 'G' }
  for (let i = 0; i < 14; i++) k += `<rect class="${on[i] ? 'a' : 'wk'}" x="${7 + i * w}" y="10" width="${w}" height="80" rx="2"/>`
  for (let i = 0; i < 13; i++) if (![2, 6, 9].includes(i)) k += `<rect class="bk" x="${7 + (i + 1) * w - 4.2}" y="10" width="8.4" height="50" rx="1.5"/>`
  for (const i of [0, 2, 4]) k += `<text class="k" x="${7 + i * w + w / 2}" y="106" text-anchor="middle">${on[i]}</text>`
  P.Piano.svg = k

  const E = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  /* the window's body for one pack; used by the stage and, once, to write the no-script copy in index.html */
  window.renderPackBody = d => {
    const les = d.mods.map(([m, ls], k) => `<li class="pw-mod" data-m="${k}">${E(m)}</li>` + ls.map(l => `<li class="pw-l" data-m="${k}"><i></i>${E(l)}</li>`).join('')).join('')
    return `<div class="pw-part pw-les"><h3>Lessons</h3><ol>${les}</ol></div>` +
      `<div class="pw-part pw-prac"><h3>Practice, marked</h3><p class="pw-q">${E(d.q)}</p><p class="pw-a"><span>${E(d.a)}</span><b class="pw-ok"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>Right, 100%</b></p></div>` +
      `<div class="pw-part pw-tool"><h3>Its own tool: ${E(d.tool)}</h3><svg class="pw-art" viewBox="0 0 200 112" role="img" aria-label="${E(d.tool)}">${d.svg}</svg></div>`
  }
})()
