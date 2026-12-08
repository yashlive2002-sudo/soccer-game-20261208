// Five grounds and three kinds of weather. A stadium sets the look (grass, stands, light);
// the weather changes how the ball and the players move as well as how the match looks.

export const STADIUMS = [
  {
    name: 'Lantern Park', time: 'Evening', capacity: 18400,
    grassA: '#3d8c3b', grassB: '#47983f', line: '#f7f5ea', track: '#5a3b2a',
    stand: '#2b2422', boards: '#15233d', boardText: '#f2b134', light: 'rgba(255,214,150,0.16)', floodlights: true,
    sponsors: ['LANTERN TEA', 'EMBER RAIL', 'HARBOR BAKERY', 'QUAYSIDE RADIO'],
  },
  {
    name: 'Quarry Bowl', time: 'Afternoon', capacity: 24100,
    grassA: '#4d9a3e', grassB: '#57a646', line: '#ffffff', track: '#8a7a64',
    stand: '#6b6258', boards: '#3b2f25', boardText: '#ffd9a0', light: 'rgba(255,245,220,0.08)', floodlights: false,
    sponsors: ['GRANITE & CO', 'FOXWELL BIKES', 'KILN COFFEE', 'STONECUT JAM'],
  },
  {
    name: 'Seawall Ground', time: 'Overcast', capacity: 12800,
    grassA: '#3f7f45', grassB: '#48894d', line: '#eef3f0', track: '#4b5a5e',
    stand: '#39464b', boards: '#123a3f', boardText: '#9fe3dc', light: 'rgba(200,220,235,0.10)', floodlights: false,
    sponsors: ['TIDEMARK OIL', 'GULLSWAY FERRY', 'SALTMARSH FISH', 'BEACON BANK'],
  },
  {
    name: 'Old Mill Field', time: 'Sunset', capacity: 9600,
    grassA: '#5a8f34', grassB: '#649a3a', line: '#fff6e0', track: '#7b4a2c',
    stand: '#4a2e22', boards: '#5e2018', boardText: '#ffd08a', light: 'rgba(255,170,90,0.20)', floodlights: false,
    sponsors: ['MILLRACE FLOUR', 'JUNIPER CIDER', 'OLD WHEEL INN', 'HAYWAIN FARMS'],
  },
  {
    name: 'Glasshouse Arena', time: 'Night', capacity: 31500,
    grassA: '#2f7a46', grassB: '#378550', line: '#f0f8ff', track: '#1d2433',
    stand: '#161b27', boards: '#0d1830', boardText: '#7fd3ff', light: 'rgba(150,200,255,0.14)', floodlights: true,
    sponsors: ['NORTHLIGHT GLASS', 'IRONBRIDGE STEEL', 'OWLNET MOBILE', 'LARK AIRWAYS'],
  },
];

export const WEATHERS = [
  { name: 'Clear', friction: 1, bounce: 1, playerSpeed: 1, particles: null, tint: null, ball: '#ffffff' },
  { name: 'Rain', friction: 0.72, bounce: 0.7, playerSpeed: 0.96, particles: 'rain', tint: 'rgba(30,50,80,0.20)', ball: '#ffffff' },
  { name: 'Snow', friction: 1.4, bounce: 0.6, playerSpeed: 0.92, particles: 'snow', tint: 'rgba(225,235,255,0.16)', ball: '#ff8a1f' },
];
