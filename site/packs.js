/* Four example packs. Each one shows its two tools in the window. */
window.PACKS = [
  {
    id: 'guitar', label: 'Guitar', say: 'your first songs on guitar', title: 'Your First Songs on Acoustic Guitar',
    tools: [['chords', 'Chord trainer'], ['strum', 'Strum along']], colour: ['#dc9a66', '#a0602b'],
    caption: 'The chord trainer is a custom tool: describe one and Kolamo writes it for your pack.',
    mods: [
      ['Fretting open chords cleanly', ['Hand position and first shapes', 'Fixing buzz and muted strings']],
      ['Smooth chord changes', ['Anchor fingers', 'The one-minute change drill', 'Getting G, C and D under control']],
      ['Strumming in time', ['A steady down-up motion', 'Finishing a song']]
    ]
  },
  {
    id: 'sourdough', label: 'Sourdough', say: 'to bake sourdough', title: 'Baking Sourdough at Home',
    tools: [['bake', 'Bake timer'], ['dough', 'Dough calculator']], colour: ['#d8ab6e', '#8d6330'],
    caption: 'Recipes with timers and scaling are built into Kolamo.',
    mods: [
      ['Starter, levain and the formula', ['Reading a starter', 'Baker’s percentages']],
      ['The bake from mix to oven', ['Autolyse, mixing and salt', 'Bulk fermentation', 'Shaping and tension', 'Proofing and the poke test', 'Scoring, steam and baking']],
      ['Diagnosing failed loaves', ['From symptom to cause']]
    ]
  },
  {
    id: 'kolam', label: 'Kolam', say: 'to draw a kolam', title: 'Kolam: First Patterns',
    tools: [['draw', 'Drawing board'], ['mirror', 'Symmetry board']], colour: ['#e58a68', '#b3491f'],
    caption: 'The drawing board is built into Kolamo.',
    mods: [
      ['Dots and lines', ['Start here', 'Reading a dot grid', 'Straight lines between dots', 'Shapes inside shapes']],
      ['Loops around dots', ['Going around a dot', 'One loop around many dots']],
      ['Symmetry', ['Mirror and turn', 'Draw your own']]
    ]
  },
  {
    id: 'sql', label: 'SQL', say: 'SQL by using it', title: 'SQL Server for Support Engineers',
    tools: [['query', 'Query editor'], ['joins', 'Join explorer']], colour: ['#86abf0', '#2f62bd'],
    caption: 'The SQL pack comes with its own practice database.',
    mods: [
      ['Joins', ['INNER JOIN', 'LEFT JOIN', 'FULL, CROSS and self joins', 'Anti-joins', 'ON or WHERE?', 'Row multiplication']]
    ]
  }
]
