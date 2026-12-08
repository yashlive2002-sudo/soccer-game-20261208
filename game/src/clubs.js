// The eight clubs of the Chainstrike Cup: kits, playing style and an 11-player squad each
// (the first name is the goalkeeper; the first seven start, the last four come on as substitutes).
// style.tempo: how quickly the carrier decides; style.press: how hard they hunt the ball;
// style.risk: how readily they shoot before the chain is built.

export const CLUBS = [
  {
    short: 'HAR', name: 'Harbor Lanterns', town: 'Port Ember', motto: 'Light the way home',
    shirt: '#21407a', trim: '#f2b134', number: '#f7d27a',
    style: { tempo: 0.55, press: 0.5, risk: 0.4 },
    squad: [['Ivo Brandt', 1], ['Teodor Lisk', 4], ['Ama Quaye', 5], ['Ren Halloway', 6], ['Mira Okafor', 8], ['Juno Castell', 10], ['Dax Moreira', 9],
      ['Pell Ashdown', 12], ['Sami Wren', 14], ['Otto Varga', 16], ['Lio Tanaka', 22]],
  },
  {
    short: 'COP', name: 'Copperfield Foxes', town: 'Copperfield', motto: 'Quick feet, quicker minds',
    shirt: '#e0672a', trim: '#fff4e6', number: '#ffffff',
    style: { tempo: 0.75, press: 0.7, risk: 0.55 },
    squad: [['Hal Greaves', 1], ['Bram Oduya', 3], ['Nico Fairweather', 5], ['Tomas Reyes', 7], ['Kit Marlow', 8], ['Esme Draycott', 10], ['Ronan Pike', 9],
      ['Sol Achebe', 13], ['Wes Calloway', 15], ['Femi Hart', 18], ['Arlo Sandoval', 21]],
  },
  {
    short: 'NOR', name: 'Northgate Owls', town: 'Northgate', motto: 'Patience wins the night',
    shirt: '#5b3a8c', trim: '#c9ced6', number: '#e9ecf2',
    style: { tempo: 0.4, press: 0.35, risk: 0.3 },
    squad: [['Vik Holm', 1], ['Edda Strand', 2], ['Cass Bellweather', 4], ['Yuri Petrov', 6], ['Noor Haddad', 8], ['Finn Larkspur', 11], ['Bo Kessler', 9],
      ['Rafa Quint', 14], ['Gil Morrow', 17], ['Tae Seong', 19], ['Lux Abara', 23]],
  },
  {
    short: 'SAL', name: 'Saltmarsh Herons', town: 'Saltmarsh', motto: 'Wade in, strike clean',
    shirt: '#1d8a86', trim: '#f3fbfa', number: '#ffffff',
    style: { tempo: 0.5, press: 0.45, risk: 0.45 },
    squad: [['Oren Day', 1], ['Pia Lund', 3], ['Jory Tidwell', 5], ['Mateo Cruz', 6], ['Ines Varro', 7], ['Kai Seaborne', 10], ['Tobi Adeyemi', 9],
      ['Wil Fenn', 12], ['Ash Corrin', 15], ['Zeno Marsh', 20], ['Remy Coldwater', 24]],
  },
  {
    short: 'RED', name: 'Redbrick Rovers', town: 'Kilnford', motto: 'Built brick by brick',
    shirt: '#b3263a', trim: '#f1e3c6', number: '#f8edd6',
    style: { tempo: 0.65, press: 0.8, risk: 0.6 },
    squad: [['Gus Hammond', 1], ['Lee Okonkwo', 2], ['Dario Fenwick', 4], ['Mack Bellamy', 6], ['Rosa Kilbride', 8], ['Jem Carver', 10], ['Flint Osei', 9],
      ['Hugo Brack', 13], ['Ned Ashby', 16], ['Cy Morland', 18], ['Paz Ibarra', 25]],
  },
  {
    short: 'JUN', name: 'Juniper Vale', town: 'Juniper', motto: 'Grow the move',
    shirt: '#2f7d3a', trim: '#e9c46a', number: '#f4dc98',
    style: { tempo: 0.45, press: 0.5, risk: 0.35 },
    squad: [['Elm Torvald', 1], ['Rue Hartley', 3], ['Sid Amari', 5], ['Wren Calder', 6], ['Olu Bankole', 8], ['Faye Linden', 11], ['Corin Vale', 9],
      ['Max Tessaro', 12], ['Ivy Thorne', 14], ['Abe Kowal', 17], ['Joss Mendel', 22]],
  },
  {
    short: 'IRO', name: 'Ironbridge Engines', town: 'Ironbridge', motto: 'Never stop the engine',
    shirt: '#34373d', trim: '#f5d000', number: '#f5d000',
    style: { tempo: 0.6, press: 0.65, risk: 0.5 },
    squad: [['Rolf Steiner', 1], ['Bryn Cole', 2], ['Axel Furness', 4], ['Dmitri Vasko', 6], ['Gwen Riley', 8], ['Tycho Barr', 10], ['Hank Odum', 9],
      ['Lars Anvik', 15], ['Moe Draper', 16], ['Seb Ironside', 19], ['Uri Kade', 21]],
  },
  {
    short: 'SUN', name: 'Sunhollow Larks', town: 'Sunhollow', motto: 'Sing it into the net',
    shirt: '#5fb4e8', trim: '#ff7a6b', number: '#10314d',
    style: { tempo: 0.7, press: 0.4, risk: 0.65 },
    squad: [['Pip Solano', 1], ['Tess Avery', 3], ['Jude Marigold', 5], ['Nils Brook', 6], ['Cleo Sunday', 7], ['Leo Amaral', 10], ['Rio Banks', 9],
      ['Ezra Lark', 11], ['Ola Sundberg', 14], ['Benji Hale', 18], ['Nova Ruiz', 20]],
  },
];

export const SQUAD_SIZE = 11;
export const ON_PITCH = 7;
export const PLAYER_COUNT = CLUBS.reduce((sum, club) => sum + club.squad.length, 0);

/** The surname, for commentary and labels. */
export function surname(fullName) {
  const parts = fullName.split(' ');
  return parts[parts.length - 1];
}
