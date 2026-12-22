'use strict';
/* Canales y enlaces de Mi TV.
   Solo se incluyen señales que emite el propio canal (o su proveedor de video) y que
   son gratuitas. No agregues aquí retransmisiones de canales de pago.

   cat: futbol | nacional | regional | noticias | musica
   Para quitar o cambiar un canal, edita esta lista y sube el archivo. */
const CHANNELS = [
  /* ---- Fútbol ---- */
  { id: 'fifa-latam', cat: 'futbol', name: 'FIFA+ Latinoamérica', info: 'Partidos y documentales de fútbol, 24 horas', color: '#1d4ed8',
    url: 'https://6c849fb3.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/TEctbXhfRklGQVBsdXNTcGFuaXNoLTFfSExT/playlist.m3u8' },
  { id: 'fifa-es', cat: 'futbol', name: 'FIFA+ España', info: 'Otra programación de FIFA+ en español', color: '#0e7490',
    url: 'https://d63fabad.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWVzX0ZJRkFQbHVzU3BhbmlzaF9ITFM/playlist.m3u8' },
  { id: 'bein-xtra', cat: 'futbol', name: 'beIN Sports XTRA Ñ', info: 'Fútbol y deportes en español', color: '#86198f',
    url: 'https://amg01334-beinsportsllc-beinxtraesp-localnow-aekzc.amagi.tv/playlist.m3u8' },
  { id: 'top-barca', cat: 'futbol', name: 'Top Barça', info: 'Partidos y programas del Barcelona', color: '#9f1239',
    url: 'https://amg17560-fcb-amg17560c2-rakuten-es-4889.playouts.now.amagi.tv/playlist/amg17560-fcbarcelona-topbarcaspanish-rakutenes/playlist.m3u8' },
  { id: 'rmtv', cat: 'futbol', name: 'Real Madrid TV', info: 'Canal oficial del Real Madrid, en inglés', color: '#6d28d9',
    url: 'https://rmtv.akamaized.net/hls/live/2043154/rmtv-en-web/master.m3u8' },
  { id: 'tyc', cat: 'futbol', name: 'TyC Sports', info: 'Deportes y debate desde Argentina', color: '#0369a1',
    url: 'https://amg26268-amg26268c14-freelivesports-emea-10267.playouts.now.amagi.tv/ts-us-e2-n2/playlist/amg26268-sportsstudio-tycsports-freelivesportsemea/playlist.m3u8' },
  { id: 'golazo', cat: 'futbol', name: 'CBS Golazo Network', info: 'Fútbol 24 horas, en inglés', color: '#1e40af',
    url: 'https://dai.google.com/linear/hls/event/7f3Wv6f7QEKfQna22jHqLQ/master.m3u8' },

  /* ---- Colombia: nacionales ---- */
  { id: 'senal-colombia', cat: 'nacional', name: 'Señal Colombia', info: 'Canal público: deporte, cine y cultura', color: '#b45309',
    url: 'https://streaming.rtvc.gov.co/TV_Senal_Colombia_live/smil:live.smil/playlist.m3u8' },
  { id: 'institucional', cat: 'nacional', name: 'Canal Institucional', info: 'Canal público del Estado', color: '#1d4ed8',
    url: 'https://streaming.rtvc.gov.co/TV_CanalInstitucional_live/smil:live.smil/playlist.m3u8' },
  { id: 'rcn-mas', cat: 'nacional', name: 'RCN Más', info: 'Novelas y series de RCN', color: '#c2410c',
    url: 'https://rcntv-rcnmas-1-us.plex.wurl.tv/playlist.m3u8' },

  /* ---- Colombia: regionales ---- */
  { id: 'telepacifico', cat: 'regional', name: 'Telepacífico', info: 'Valle, Cauca, Nariño y Chocó', color: '#0f766e',
    url: 'https://play.cdn.enetres.net/6E5C615AA5FF4123ACAF0DAB57B7B8DC021/022/playlist.m3u8' },
  { id: 'capital', cat: 'regional', name: 'Canal Capital', info: 'Bogotá', color: '#b91c1c',
    url: 'https://mdstrm.com/live-stream-playlist/6952dc88cb62083467eb6ab4.m3u8' },
  { id: 'eureka', cat: 'regional', name: 'Eureka', info: 'Canal infantil de Bogotá', color: '#a21caf',
    url: 'https://mdstrm.com/live-stream-playlist/6952e02d19eabace52e2885f.m3u8' },

  /* ---- Noticias ---- */
  { id: 'redmas', cat: 'noticias', name: 'Red+', info: 'Noticias y opinión', color: '#dc2626',
    url: 'https://inforedvos.lcdn.claro.net.co/Content/HLS_HLS_DIR/Live/channel(REDMASHDWEB)/master.m3u8' },
  { id: 'blu', cat: 'noticias', name: 'Blu Radio', info: 'La cabina de Blu Radio en video', color: '#2563eb',
    url: 'https://mdstrm.com/live-stream-playlist/58d1921a72e2b22e2905e493.m3u8' },
  { id: '90min', cat: 'noticias', name: '90 Minutos', info: 'Noticiero del suroccidente', color: '#ca8a04',
    url: 'https://play.cdn.enetres.net/621B146D29C541AFB1507809F038F471021/021/playlist.m3u8' },

  /* ---- Música ---- */
  { id: 'kalle', cat: 'musica', name: 'La Kalle', info: 'Radio La Kalle en video', color: '#db2777',
    url: 'https://mdstrm.com/live-stream-playlist/58d191f07290fbb058025843.m3u8' },
  { id: 'radionica', cat: 'musica', name: 'Radiónica', info: 'Rock y música alternativa', color: '#7c3aed',
    url: 'https://streaming.rtvc.gov.co/TV_Radionica_live/live-750/playlist.m3u8' },
];

/* Canales y servicios oficiales gratis que no permiten poner su señal dentro de otra app: se abren aparte. */
const LINKS = [
  { cat: 'futbol', name: 'Caracol Sports', info: 'Partidos gratis en ditu, la plataforma de Caracol', url: 'https://ditu.caracoltv.com/caracol-sports' },
  { cat: 'futbol', name: 'Gol Caracol', info: 'Selección Colombia y resúmenes, en YouTube', url: 'https://www.youtube.com/@golcaracol' },
  { cat: 'futbol', name: 'Win Sports', info: 'Goles, resúmenes y algunos partidos de Copa, en YouTube', url: 'https://www.youtube.com/@winsportstv' },
  { cat: 'futbol', name: 'Deportes RCN', info: 'Transmisiones y análisis, en YouTube', url: 'https://www.youtube.com/@DeportesRCN/streams' },
  { cat: 'tv', name: 'Caracol TV', info: 'Señal en vivo en ditu', url: 'https://ditu.caracoltv.com/watch/live/caracol-tv' },
  { cat: 'tv', name: 'Canal RCN', info: 'Señal en vivo y programas', url: 'https://www.canalrcn.com/' },
  { cat: 'tv', name: 'Canal 1', info: 'Señal en vivo', url: 'https://canal1.com.co/senal-en-vivo/' },
  { cat: 'tv', name: 'RTVCPlay', info: 'Canales públicos, series y películas', url: 'https://www.rtvcplay.co/' },
  { cat: 'tv', name: 'Canal Trece', info: 'Música y cultura joven', url: 'https://canaltrece.com.co/' },
  { cat: 'tv', name: 'Teleantioquia', info: 'Antioquia', url: 'https://www.teleantioquia.co/' },
  { cat: 'tv', name: 'Telecaribe', info: 'Región Caribe', url: 'https://telecaribe.co/' },
  { cat: 'tv', name: 'Telecafé', info: 'Eje Cafetero', url: 'https://telecafe.gov.co/senal-en-vivo/' },
  { cat: 'tv', name: 'Telemedellín', info: 'Medellín', url: 'https://telemedellin.tv/senal-en-vivo/' },
  { cat: 'tv', name: 'Canal TRO', info: 'Santanderes', url: 'https://canaltro.com/canal-tro/' },
  { cat: 'cine', name: 'Retina Latina', info: 'Cine latinoamericano en español. Pide crear un usuario gratis', url: 'https://www.retinalatina.org/' },
  { cat: 'cine', name: 'RTVCPlay', info: 'Películas y series colombianas', url: 'https://www.rtvcplay.co/' },
  { cat: 'cine', name: 'Pluto TV', info: 'Películas y canales gratis con anuncios', url: 'https://pluto.tv/' },
];

/* Torneos del marcador, en orden de importancia. El número es el código del torneo en ESPN. */
const LEAGUES = [
  [650, 'Liga BetPlay'], [8313, 'Copa Colombia'],
  [606, 'Mundial'], [787, 'Eliminatorias'], [780, 'Copa América'], [3922, 'Amistosos de selecciones'],
  [783, 'Copa Libertadores'], [5454, 'Copa Sudamericana'], [8333, 'Recopa Sudamericana'],
  [775, 'Champions League'], [776, 'Europa League'], [20296, 'Conference League'], [5501, 'Mundial de Clubes'],
  [740, 'LaLiga'], [700, 'Premier League'], [730, 'Serie A'], [720, 'Bundesliga'], [710, 'Ligue 1'],
  [715, 'Liga de Portugal'], [745, 'Liga Argentina'], [760, 'Liga MX'],
  [3951, 'Copa del Rey'], [8102, 'Supercopa de España'], [3956, 'Copa Italia'], [8103, 'Supercopa de Italia'], [3920, 'Copa de la Liga inglesa'], [3918, 'FA Cup'],
];

/* Películas en español o con subtítulos en español, escogidas una por una en Internet Archive. */
const MOVIES_ES = [
  'HorrorExpresswithSpanishSubtitles', 'night-of-the-living-dead-1968-doblada-al-espanol', 'ElHotelDelTerror1960Espanol',
  'ScaredToDeathwithSpanishSubtitles', 'ManInTheAtticwithSpanishSubtitles', 'TheTorch', 'Haxan1922SpanishSubtitles',
  'Camille1921SpanishSubtitles', 'Intolerance-DavidGriffith1916SpanishSubtitles', 'Star_Wreck_In_the_Pirkinning_VOScastellano', 'ElHotelElectrico',
];
