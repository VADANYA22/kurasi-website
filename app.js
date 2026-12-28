const REC_STORAGE_KEY = 'kurasi_recommendations_v1';
const ST_STORAGE_KEY = 'kurasi_radio_stations_v2';

const SUPABASE_URL = 'https://jlfdfieedcmopyqyitqz.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpsZmRmaWVlZGNtb3B5cXlpdHF6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgyODM5MDEsImV4cCI6MjExMzg1OTkwMX0.ajbJ4f3SZzJbgv1G3zh2sF_0Fd2HOHMRhRxpsN5eSfQ';
const DISCORD_WEBHOOK_URL = 'https://discord.com/api/webhooks/1586663262366343188/Jt8IVoyDA_S0d1HrS4IARFAflXAkjFu8AVuwFU6A1ypJ9vx7PVYxLq4bfJrlvHYTovsx';

const APP_VERSION = '1.4.2';

const CHANGELOG = [
  {
    version: '1.4.2',
    date: '2026-12-28',
    items: [
      'Menambahkan fitur "Sedang Promo" dengan ikon label diskon.',
      'Menambahkan kategori "Tempat Liburan" dari Traveloka via Supabase.',
      'Film & Serial diprioritaskan dari data XXI (Supabase) sebelum fallback Wikipedia.',
      'Menambahkan kejutan Tahun Baru 2027 (overlay + confetti).',
      'Minimal 20 item untuk Film, Novel, Musik, dan Tempat Liburan.',
      'Fitur laporan masalah ke Discord Webhook.',
      'Halaman radio tanpa fitur promo, ditambah KIS 95.1 FM dan perbaikan stream Gen FM.',
      'Sinkronisasi stasiun radio tambahan ke Supabase (lintas perangkat).'
    ]
  },
  {
    version: '1.4.1',
    date: '2026-12-26',
    items: [
      'Menambahkan login Google, Facebook, Discord, dan Email/Password via Supabase.',
      'Profil pengguna (username, bio, avatar) dan tombol keluar.',
      'Fitur bagikan rekomendasi (1 kartu & semua) menyertakan username.',
      'Halaman Radio dengan filter wilayah dan mood.'
    ]
  },
  {
    version: '1.4.0',
    date: '2026-12-25',
    items: [
      'Rilis awal Kurasi Web.',
      'Daftar rekomendasi film, musik, kuliner, buku/novel.',
      'Pemutar radio streaming dengan HLS.js.'
    ]
  }
];

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: window.localStorage
  }
});

let currentUser = null;
let currentProfile = null;
let authInitialized = false;

const MIN_ITEMS = 20;
const ST_SUPABASE_TABLE = 'radio_stations';

const CATEGORIES = ['Semua', 'Film & Serial', 'Musik', 'Kuliner', 'Buku & Komik', 'Tempat Liburan', 'Lainnya'];
const MOODS = ['Semua', 'Pop Hits', 'Adult Contemporary', 'Lainnya'];
const REGIONS = ['Semua', 'JABODETABEK', 'JABAR', 'JATENG', 'JATIM', 'JOGJA', 'BALI', 'SUMATERA', 'KALIMANTAN', 'SULAWESI', 'Lainnya'];

const DEFAULT_RECS = [
  { id: 'rec-1', category: 'Film & Serial', title: 'Spirited Away', creator: 'Hayao Miyazaki', rating: 5, note: 'Visual penuh warna dan musik yang menenangkan dari awal sampai akhir.', cover: '', link: '', previewUrl: '', favorite: true, promo: false, username: 'admin' },
  { id: 'rec-2', category: 'Kuliner', title: 'Bakmi Ayam Kampung Favorit', creator: 'Sudut Kota', rating: 5, note: 'Mie kenyal, kuah kaldu gurih, dan pangsit goreng yang renyah.', cover: '', link: '', previewUrl: '', favorite: false, promo: true, username: 'admin' }
];

const FALLBACK_FILMS = [
  { title: 'Laskar Pelangi', creator: 'Andrea Hirata · Film Indonesia', note: 'Film adaptasi novel populer Indonesia.', cover: '', link: 'https://m.21cineplex.com' },
  { title: 'Pengabdi Setan', creator: 'Joko Anwar · Film Indonesia', note: 'Horor Indonesia yang sukses besar.', cover: '', link: 'https://m.21cineplex.com' },
  { title: 'Habibie & Ainun', creator: 'Faozan Rizal · Film Indonesia', note: 'Kisah cinta dan perjuangan BJ Habibie.', cover: '', link: 'https://m.21cineplex.com' },
  { title: 'Ada Apa dengan Cinta?', creator: 'Rudi Soedjarwo · Film Indonesia', note: 'Film remaja ikonik Indonesia.', cover: '', link: 'https://m.21cineplex.com' },
  { title: 'The Raid', creator: 'Gareth Evans · Film Indonesia', note: 'Aksi laga Indonesia yang mendunia.', cover: '', link: 'https://m.21cineplex.com' },
  { title: 'Ngeri-Ngeri Sedap', creator: 'Bene Dion Rajagukguk · Film Indonesia', note: 'Komedi drama keluarga Batak.', cover: '', link: 'https://m.21cineplex.com' }
];

const DEFAULT_STATIONS = [
  // JABODETABEK
  { id: 'st-jak', name: 'Jak FM', freq: '101.0 FM', mood: 'Adult Contemporary', region: 'JABODETABEK', desc: 'Radio Jakarta, 101 FM.', favorite: false,
    urls: ['https://wz.mari.co.id:1936/web_jakfm/jakfm/playlist.m3u8', 'https://ic2.mari.co.id:8443/jakfm'] },
  { id: 'st-gen', name: 'Gen 98.7 FM Jakarta', freq: '98.7 FM', mood: 'Pop Hits', region: 'JABODETABEK', desc: 'Lagu hits Indonesia dan barat.', favorite: false,
    urls: [
      'http://103.246.184.62:1935/noice_genfm/genfm/chunklist.m3u8',
      'http://103.246.184.62:1935/noice_genfm/genfm/playlist.m3u8'
    ] },
  { id: 'st-kis', name: 'KIS 95.1 FM Jakarta', freq: '95.1 FM', mood: 'Pop Hits', region: 'JABODETABEK', desc: 'Radio hits Jakarta.', favorite: false,
    urls: [
      'https://wz.mari.co.id:1936/web_kisfm/kisfm/playlist.m3u8',
      'https://wz.mari.co.id:1936/web_kisfm/kisfm/chunklist.m3u8'
    ] },
  { id: 'st-prambors', name: 'Prambors FM', freq: '102.2 FM', mood: 'Pop Hits', region: 'JABODETABEK', desc: 'Radio anak muda Jakarta.', favorite: false,
    urls: ['https://stream.rcs.revma.com/h77wwp48kxcwv'] },
  { id: 'st-most', name: 'Most 105.8 FM Jakarta', freq: '105.8 FM', mood: 'Pop Hits', region: 'JABODETABEK', desc: 'Most Radio Jakarta.', favorite: false,
    urls: ['https://wz.mari.co.id:1936/web_mostfm/mostfm/chunklist_w405836415.m3u8'] },
  { id: 'st-iradio-jkt', name: 'I-Radio Jakarta', freq: '101.4 FM', mood: 'Adult Contemporary', region: 'JABODETABEK', desc: 'I-Radio Jakarta.', favorite: false,
    urls: ['http://stream.radiojar.com/4ywdgup3bnzuv'] },
  { id: 'st-elshinta-jkt', name: 'Radio Elshinta Jakarta', freq: '90.0 FM', mood: 'Adult Contemporary', region: 'JABODETABEK', desc: 'Elshinta Jakarta.', favorite: false,
    urls: ['https://stream-ssl.arenastreaming.com:8000/jakarta'] },
  { id: 'st-pasfm', name: 'PAS FM Jakarta', freq: '106.0 FM', mood: 'Lainnya', region: 'JABODETABEK', desc: 'PAS FM Jakarta.', favorite: false,
    urls: ['http://i.klikhost.com:8266/stream/;', 'https://i.klikhost.com/8266/stream'] },
  { id: 'st-alternatif', name: 'Radio Alternatif FM 98.1 Jakarta', freq: '98.1 FM', mood: 'Pop Hits', region: 'JABODETABEK', desc: 'Radio Alternatif Jakarta.', favorite: false,
    urls: ['https://void.idserverhost.com:8016/stream/1/'] },
  { id: 'st-global', name: 'Global Radio Jakarta', freq: '89.3 FM', mood: 'Pop Hits', region: 'JABODETABEK', desc: 'Global Radio Jakarta.', favorite: false,
    urls: ['http://202.147.199.98/;?1737921496499'] },
  { id: 'st-mustang', name: 'Mustang 88.0 FM', freq: '88.0 FM', mood: 'Pop Hits', region: 'JABODETABEK', desc: 'Mustang FM Jakarta.', favorite: false,
    urls: ['http://103.246.184.62:1935/noice_mustangfm/mustangfm/chunklist.m3u8'] },
  { id: 'st-rdi', name: 'RDI 97.1 FM Jakarta', freq: '97.1 FM', mood: 'Adult Contemporary', region: 'JABODETABEK', desc: 'Radio Dangdut Indonesia Jakarta.', favorite: false,
    urls: ['http://202.147.199.99:8000/stream'] },
  { id: 'st-sonora', name: 'Sonora 92.0 FM Jakarta', freq: '92.0 FM', mood: 'Adult Contemporary', region: 'JABODETABEK', desc: 'Sonora Jakarta.', favorite: false,
    urls: ['https://sonora-radio.arenastreaming.com/8130/stream'] },
  { id: 'st-vradio', name: 'V Radio Jakarta', freq: '106.6 FM', mood: 'Adult Contemporary', region: 'JABODETABEK', desc: 'V Radio Jakarta.', favorite: false,
    urls: ['https://proxy.rctiplus.com/?name=http://8.215.206.157:8008/;'] },
  { id: 'st-sindo', name: 'Sindo Trijaya 104.6 FM Jakarta', freq: '104.6 FM', mood: 'Adult Contemporary', region: 'JABODETABEK', desc: 'Sindo Trijaya Jakarta.', favorite: false,
    urls: ['http://202.147.199.101:8000/;stream.nsv'] },

  // JABAR
  { id: 'st-ardan', name: 'Ardan Radio Bandung', freq: '105.9 FM', mood: 'Pop Hits', region: 'JABAR', desc: 'Radio hits Bandung.', favorite: false,
    urls: ['https://n15.rcs.revma.com/ugpyzu9n5k3vv'] },
  { id: 'st-iradio-bdg', name: 'i-Radio Bandung', freq: '105.1 FM', mood: 'Adult Contemporary', region: 'JABAR', desc: 'i-Radio Bandung.', favorite: false,
    urls: ['https://stream.radiojar.com/u6ppe6hswk8uv'] },
  { id: 'st-hardrock-bdg', name: 'Hard Rock FM Bandung', freq: '87.7 FM', mood: 'Pop Hits', region: 'JABAR', desc: 'Hard Rock FM Bandung.', favorite: false,
    urls: ['http://stream.radiojar.com/fnex9bkswk8uv'] },
  { id: 'st-kisi', name: 'KISI FM Bogor', freq: '93.4 FM', mood: 'Pop Hits', region: 'JABAR', desc: 'KISI FM Bogor.', favorite: false,
    urls: ['http://live.serverstreaming.net:9340/kisifm'] },
  { id: 'st-win-fm', name: 'WinFM Bogor', freq: '95.7 FM', mood: 'Pop Hits', region: 'JABAR', desc: 'WinFM Bogor.', favorite: false,
    urls: ['https://winfm.faunio.net/stream'] },
  { id: 'st-elgangga', name: 'Elgangga FM Bekasi', freq: '100.3 FM', mood: 'Lainnya', region: 'JABAR', desc: 'Elgangga FM Bekasi.', favorite: false,
    urls: ['https://b.alhastream.com:5140/radio'] },
  { id: 'st-suara-salira', name: 'Suara Salira', freq: 'Online', mood: 'Lainnya', region: 'JABAR', desc: 'Radio online nostalgia Jawa Barat.', favorite: false,
    urls: ['https://live.suarasalira.com/listen/suarasalira/stream'] },
  { id: 'st-rri-bdg-pro2', name: 'RRI Pro2 Bandung', freq: 'Online', mood: 'Adult Contemporary', region: 'JABAR', desc: 'RRI Pro2 Bandung.', favorite: false,
    urls: ['https://stream-node0.rri.co.id/streaming/15/9015/rribandungpro2.mp3'] },
  { id: 'st-klite-bdg', name: 'K-Lite FM Bandung', freq: '107.1 FM', mood: 'Pop Hits', region: 'JABAR', desc: 'K-Lite FM Bandung.', favorite: false,
    urls: ['https://svara-stream.radioddns.net/bandung_klitefm_acc'] },
  { id: 'st-adzan-bdg', name: 'Radio Adzan FM Bandung', freq: 'Online', mood: 'Lainnya', region: 'JABAR', desc: 'Radio Adzan FM Bandung.', favorite: false,
    urls: ['https://radioadzanfmbandung.com/streamer'] },

  // JATENG
  { id: 'st-rasika', name: 'Rasika FM Semarang', freq: '95.1 FM', mood: 'Adult Contemporary', region: 'JATENG', desc: 'Rasika FM Semarang.', favorite: false,
    urls: ['https://svara-stream.radioddns.net/rasikafm_stereo'] },
  { id: 'st-imelda', name: 'Radio Imelda FM', freq: '104.6 FM', mood: 'Adult Contemporary', region: 'JATENG', desc: 'Radio Imelda FM.', favorite: false,
    urls: ['https://server.radioimeldafm.co.id:8030/imeldafm'] },
  { id: 'st-alfaruq', name: 'Al-Faruq Purwokerto', freq: '107.9 FM', mood: 'Lainnya', region: 'JATENG', desc: 'Radio Islam Purwokerto.', favorite: false,
    urls: ['http://alfaruq.radioislam.my.id:12000/'] },
  { id: 'st-sananta', name: 'Sananta FM Tegal', freq: '92.2 FM', mood: 'Pop Hits', region: 'JATENG', desc: 'Sananta FM Tegal.', favorite: false,
    urls: ['http://i.klikhost.com:8500/;super.mp3'] },
  { id: 'st-sebayu', name: 'Sebayu FM Tegal', freq: '107.9 FM', mood: 'Lainnya', region: 'JATENG', desc: 'Sebayu FM Tegal.', favorite: false,
    urls: ['https://radio-streaming.tegalkota.go.id/stream.mp3'] },
  { id: 'st-akurat', name: 'Akurat FM Solo', freq: '98.4 FM', mood: 'Pop Hits', region: 'JATENG', desc: 'Akurat FM Solo.', favorite: false,
    urls: ['http://c1.siar.us:9350/stream'] },
  { id: 'st-campursari', name: 'Campursari FM', freq: '89.2 FM', mood: 'Lainnya', region: 'JATENG', desc: 'Campursari FM.', favorite: false,
    urls: ['https://streaming.campursarifm.com/listen/campursari/campursari892'] },
  { id: 'st-rasa-magetan', name: 'RASI 906 FM Magetan', freq: '90.6 FM', mood: 'Pop Hits', region: 'JATENG', desc: 'RASI FM Magetan.', favorite: false,
    urls: ['http://rasifm.onlivestreaming.net:9060/live'] },

  // JATIM
  { id: 'st-gensby', name: 'Gen 103.1 FM Surabaya', freq: '103.1 FM', mood: 'Pop Hits', region: 'JATIM', desc: 'Gen FM Surabaya.', favorite: false,
    urls: ['http://103.246.184.62:1935/noice_genfmsby/gensbyic.stream/playlist.m3u8'] },
  { id: 'st-hardrock-sby', name: 'Hard Rock FM Surabaya', freq: '89.3 FM', mood: 'Pop Hits', region: 'JATIM', desc: 'Hard Rock FM Surabaya.', favorite: false,
    urls: ['https://n0c.radiojar.com/yg8ne2v80k8uv'] },
  { id: 'st-elshinta-sby', name: 'Radio Elshinta Surabaya', freq: '90.1 FM', mood: 'Adult Contemporary', region: 'JATIM', desc: 'Elshinta Surabaya.', favorite: false,
    urls: ['https://stream-ssl.arenastreaming.com:8030/surabaya'] },
  { id: 'st-suara-pasuruan', name: 'Suara Pasuruan', freq: '107.0 FM', mood: 'Lainnya', region: 'JATIM', desc: 'Radio Suara Pasuruan.', favorite: false,
    urls: ['https://radiostream.pasuruankab.go.id/?type=https'] },
  { id: 'st-losta-blitar', name: 'Radio Losta FM Blitar', freq: '89.2 FM', mood: 'Pop Hits', region: 'JATIM', desc: 'Radio Losta FM Blitar.', favorite: false,
    urls: ['https://stream.zeno.fm/ar3nv92ahfhvv'] },
  { id: 'st-harmoni-blitar', name: 'Harmoni FM Blitar', freq: '98.4 FM', mood: 'Lainnya', region: 'JATIM', desc: 'Harmoni FM Blitar.', favorite: false,
    urls: ['http://cbnradio.streamguys1.com/praise-128K'] },
  { id: 'st-suara-muslim-sby', name: 'Suara Muslim Surabaya', freq: '93.8 FM', mood: 'Lainnya', region: 'JATIM', desc: 'Suara Muslim Surabaya.', favorite: false,
    urls: ['http://pu.klikhost.com:8052/stream/1/'] },
  { id: 'st-ronggohadi', name: 'Ronggohadi 97.8 FM Lamongan', freq: '97.8 FM', mood: 'Pop Hits', region: 'JATIM', desc: 'Ronggohadi FM Lamongan.', favorite: false,
    urls: ['https://c3.siar.us/proxy/ronggohadifm/stream'] },
  { id: 'st-bahana-ngawi', name: 'Bahana FM Ngawi', freq: 'Online', mood: 'Pop Hits', region: 'JATIM', desc: 'Bahana FM Ngawi.', favorite: false,
    urls: ['http://bahanafm.onlivestreaming.net:10450/live'] },

  // JOGJA
  { id: 'st-gcd', name: 'GCD Yogyakarta', freq: '98.6 FM', mood: 'Pop Hits', region: 'JOGJA', desc: 'GCD Yogyakarta.', favorite: false,
    urls: ['https://studio1.indostreamers.com:8014/stream/1/'] },
  { id: 'st-jiz', name: 'Jiz 89.5 FM', freq: '89.5 FM', mood: 'Pop Hits', region: 'JOGJA', desc: 'Jiz FM Yogyakarta.', favorite: false,
    urls: ['https://pu.klikhost.com/proxy/jizfm/stream'] },
  { id: 'st-iradio-jogja', name: 'i-Radio Jogja', freq: 'Online', mood: 'Adult Contemporary', region: 'JOGJA', desc: 'i-Radio Jogja.', favorite: false,
    urls: ['https://stream.radiojar.com/hnf2cbv80k8uv'] },
  { id: 'st-retjo-buntung', name: 'Retjo Buntung', freq: '99.4 FM', mood: 'Pop Hits', region: 'JOGJA', desc: 'Retjo Buntung Yogyakarta.', favorite: false,
    urls: ['http://45.64.97.82:9940/stream'] },

  // BALI
  { id: 'st-genta-bali', name: 'Genta FM Bali', freq: '96.1 FM', mood: 'Pop Hits', region: 'BALI', desc: 'Genta FM Bali.', favorite: false,
    urls: ['http://stream.werdimedia.com:8200/'] },
  { id: 'st-sonora-bali', name: 'Radio Sonora Bali', freq: '98.9 FM', mood: 'Adult Contemporary', region: 'BALI', desc: 'Sonora FM Bali.', favorite: false,
    urls: ['https://sonora-radio.arenastreaming.com:8130/stream'] },
  { id: 'st-rri-denpasar', name: 'RRI Denpasar', freq: 'Online', mood: 'Lainnya', region: 'BALI', desc: 'RRI Denpasar.', favorite: false,
    urls: ['https://stream-node0.rri.co.id/streaming/15/9015/rridenpasarpro2.mp3'] },

  // SUMATERA
  { id: 'st-rri-palembang', name: 'RRI Pro 1 Palembang', freq: '92.4 FM', mood: 'Lainnya', region: 'SUMATERA', desc: 'RRI Palembang.', favorite: false,
    urls: ['https://stream-node0.rri.co.id/streaming/13/9013/rripalembangpro1.mp3'] },
  { id: 'st-warna-padang', name: 'Warna 91.6 FM Padang', freq: '91.6 FM', mood: 'Pop Hits', region: 'SUMATERA', desc: 'Warna FM Padang.', favorite: false,
    urls: ['https://a5.siar.us/listen/warna91.6fmpadang/stream'] },
  { id: 'st-rri-tanjungpinang', name: 'RRI Pro 1 Tanjungpinang', freq: '98.3 FM', mood: 'Lainnya', region: 'SUMATERA', desc: 'RRI Tanjungpinang.', favorite: false,
    urls: ['https://stream-node2.rri.co.id/streaming/21/9221/rritjpinangpro1.mp3'] },
  { id: 'st-rri-sungailiat', name: 'RRI Pro 1 Sungailiat', freq: 'Online', mood: 'Lainnya', region: 'SUMATERA', desc: 'RRI Sungailiat.', favorite: false,
    urls: ['https://stream-node2.rri.co.id/streaming/14/9314/rrisngliatpro1.mp3'] },
  { id: 'st-psb-radio', name: 'PSB Radio', freq: 'Online', mood: 'Lainnya', region: 'SUMATERA', desc: 'PSB Radio.', favorite: false,
    urls: ['https://a4.siar.us/listen/psbradio/radio.mp3'] },

  // KALIMANTAN
  { id: 'st-sun-banjarmasin', name: 'SUN FM 103.5 Banjarmasin', freq: '103.5 FM', mood: 'Pop Hits', region: 'KALIMANTAN', desc: 'SUN FM Banjarmasin.', favorite: false,
    urls: ['https://a1.siar.us/listen/sunfm/radio.mp3'] },
  { id: 'st-aljihad-banjarmasin', name: 'Suara Al Jihad FM Banjarmasin', freq: 'Online', mood: 'Lainnya', region: 'KALIMANTAN', desc: 'Suara Al Jihad FM Banjarmasin.', favorite: false,
    urls: ['http://i.klikhost.com:8044/;stream.mp3'] },
  { id: 'st-rri-pontianak', name: 'RRI Pro 2 Pontianak', freq: 'Online', mood: 'Lainnya', region: 'KALIMANTAN', desc: 'RRI Pontianak.', favorite: false,
    urls: ['http://pro2streaming.rritmb.com'] },
  { id: 'st-rri-samarinda', name: 'RRI Pro 2 Samarinda', freq: 'Online', mood: 'Lainnya', region: 'KALIMANTAN', desc: 'RRI Samarinda.', favorite: false,
    urls: ['http://pro2streaming.rritmb.com'] },

  // SULAWESI
  { id: 'st-insania-makassar', name: 'Insania FM 100.8 Makassar', freq: '100.8 FM', mood: 'Pop Hits', region: 'SULAWESI', desc: 'Insania FM Makassar.', favorite: false,
    urls: ['https://stream-sg1.galuhmedia.co.id/listen/insaniamakassar/1008makassar'] },
  { id: 'st-rri-makassar', name: 'RRI Makassar', freq: '94.4 FM', mood: 'Lainnya', region: 'SULAWESI', desc: 'RRI Makassar.', favorite: false,
    urls: ['https://stream-node0.rri.co.id/streaming/15/9015/rrimakassarpro2.mp3'] },
  { id: 'st-rri-palu', name: 'RRI Palu', freq: 'Online', mood: 'Lainnya', region: 'SULAWESI', desc: 'RRI Palu.', favorite: false,
    urls: ['https://stream-node0.rri.co.id/streaming/15/9015/rripalupro2.mp3'] },
  { id: 'st-rri-ambon', name: 'RRI Pro 4 Ambon', freq: 'Online', mood: 'Lainnya', region: 'SULAWESI', desc: 'RRI Ambon.', favorite: false,
    urls: ['https://stream-node2.rri.co.id/streaming/15/9315/rriambonpro4.mp3'] },

  // LAINNYA
  { id: 'st-rodja', name: 'Radio Rodja 756 AM', freq: '756 AM', mood: 'Lainnya', region: 'Lainnya', desc: 'Radio Rodja.', favorite: false,
    urls: ['http://live2.radiorodja.com:8000/;stream.mp3'] },
  { id: 'st-sunda', name: 'Sunda Radio', freq: 'Online', mood: 'Lainnya', region: 'Lainnya', desc: 'Sunda Radio.', favorite: false,
    urls: ['https://sundaradio.com/live/sundaradio'] },
  { id: 'st-seribatu', name: 'Radio Seribatu', freq: 'Online', mood: 'Lainnya', region: 'Lainnya', desc: 'Radio Seribatu.', favorite: false,
    urls: ['http://radioseribatu.out.airtime.pro:8000/radioseribatu_a'] },
  { id: 'st-hidayah', name: 'Radio Hidayah 103.4 FM', freq: '103.4 FM', mood: 'Lainnya', region: 'Lainnya', desc: 'Radio Hidayah.', favorite: false,
    urls: ['https://radioislamindonesia.com/radiohidayah.mp3'] },
  { id: 'st-andika', name: 'Radio ANDIKA', freq: 'Online', mood: 'Lainnya', region: 'Lainnya', desc: 'Radio ANDIKA.', favorite: false,
    urls: ['https://r5.siar.us:1057/andikafm'] },
  { id: 'st-pejuang-kopi', name: 'Pejuang Kopi', freq: 'Online', mood: 'Lainnya', region: 'Lainnya', desc: 'Pejuang Kopi.', favorite: false,
    urls: ['https://stream.zeno.fm/sthgzynfcd0uv'] },
  { id: 'st-music-indonesia', name: 'Radio Music Indonesia', freq: 'Online', mood: 'Pop Hits', region: 'Lainnya', desc: 'Radio Music Indonesia.', favorite: false,
    urls: ['https://stream.zeno.fm/wvq442iwm6ztv'] },
  { id: 'st-mandarin', name: 'Mandarin Station 98.3 FM', freq: '98.3 FM', mood: 'Pop Hits', region: 'Lainnya', desc: 'Mandarin Station.', favorite: false,
    urls: ['https://stream01-ssl.arenastreaming.com:8043/stream'] },
  { id: 'st-mgtradio', name: 'MGTRADIO', freq: 'Online', mood: 'Lainnya', region: 'Lainnya', desc: 'MGTRADIO.', favorite: false,
    urls: ['http://s1.gntr.net/listen/mgtradio/mgtradio'] }
];

function getCategoryIcon(cat) {
  switch (cat) {
    case 'Film & Serial':
      return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M4 11h16v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9z"/>
        <path d="M3 7l16-4 1.5 5.5-16 4L3 7z"/>
      </svg>`;
    case 'Musik':
      return `<svg class="icon" viewBox="0 0 24 24" fill="currentColor">
        <path d="M9 4l11-2v12.5a3.5 3.5 0 1 1-2-3.16V6.3L11 7.8v8.7a3.5 3.5 0 1 1-2-3.16V4z"/>
      </svg>`;
    case 'Kuliner':
      return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M4 13h16a8 8 0 0 1-16 0z"/>
        <path d="M12 13V8M16 4l-5 4M19 6l-7 3"/>
      </svg>`;
    case 'Buku & Komik':
      return `<svg class="icon" viewBox="0 0 24 24" fill="currentColor">
        <path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H20v16H7.5A2.5 2.5 0 0 0 5 20.5v-16zm2.5 0V15H18V4H7.5z"/>
      </svg>`;
    case 'Tempat Liburan':
      return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M3 20h18M5 20V9l7-5 7 5v11M9 20v-6h6v6"/>
      </svg>`;
    default:
      return `<svg class="icon" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z"/>
      </svg>`;
  }
}

function promoBadgeHTML() {
  return `<span class="badge badge-promo"><img src="promo.png" alt="Promo" class="promo-icon" onerror="this.style.display='none'" /> PROMO</span>`;
}

function escapeHTML(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function loadList(key, fallback) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(data)) return data;
  } catch {}
  return structuredClone(fallback);
}

function saveList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    alert('Gagal menyimpan. Penyimpanan browser penuh atau diblokir.');
  }
}

function safeUrl(url = '') {
  return /^https?:\/\//i.test(url) ? url : '';
}

function bindModalEscape(modal) {
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') modal.classList.remove('open');
  });
}

/* === AUTH === */
async function initAuth() {
  if (authInitialized) return;
  authInitialized = true;

  const { data: { session } } = await supabaseClient.auth.getSession();
  currentUser = session?.user || null;

  supabaseClient.auth.onAuthStateChange(async (_event, session) => {
    currentUser = session?.user || null;
    if (currentUser) {
      await loadProfile();
    } else {
      currentProfile = null;
    }
    updateAuthUI();
  });

  if (currentUser) await loadProfile();
  updateAuthUI();
}

async function loadProfile() {
  if (!currentUser) return;
  const { data, error } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('id', currentUser.id)
    .maybeSingle();

  if (data) {
    currentProfile = data;
  } else {
    const defaultUsername = currentUser.email?.split('@')[0] || 'user' + Date.now();
    const { data: created, error: insErr } = await supabaseClient
      .from('profiles')
      .insert({ id: currentUser.id, username: defaultUsername })
      .select()
      .maybeSingle();

    if (insErr) {
      console.warn('Gagal buat profil default:', insErr.message);
      currentProfile = { username: defaultUsername, bio: '', avatar_url: '' };
    } else {
      currentProfile = created;
    }
  }
}

function updateAuthUI() {
  const authArea = document.getElementById('authArea');
  if (!authArea) return;
  if (currentUser) {
    const name = currentProfile?.username || currentUser.email || 'User';
    authArea.innerHTML = `<button id="profileBtn" class="btn btn-yellow">👤 ${escapeHTML(name)}</button>`;
    document.getElementById('profileBtn').addEventListener('click', openProfileModal);
  } else {
    authArea.innerHTML = `<button id="loginBtn" class="btn btn-pink">Masuk</button>`;
    document.getElementById('loginBtn').addEventListener('click', openAuthModal);
  }
}

function openAuthModal() {
  document.getElementById('authModal')?.classList.add('open');
  const st = document.getElementById('authStatus');
  if (st) st.textContent = '';
}

function openProfileModal() {
  if (!currentUser) return openAuthModal();
  document.getElementById('profileUsername').value = currentProfile?.username || '';
  document.getElementById('profileBio').value = currentProfile?.bio || '';
  document.getElementById('profileAvatar').value = currentProfile?.avatar_url || '';
  document.getElementById('profileModal')?.classList.add('open');
}

function openChangelogModal() {
  const modal = document.getElementById('changelogModal');
  const content = document.getElementById('changelogContent');
  if (!modal || !content) return;

  content.innerHTML = `
    <ul class="changelog-list">
      ${CHANGELOG.map(entry => `
        <li>
          <div style="margin-bottom:4px;">
            <span class="changelog-tag">v${entry.version}</span>
            <strong>${entry.date}</strong>
          </div>
          <ul style="list-style:disc; padding-left:18px; display:flex; flex-direction:column; gap:4px;">
            ${entry.items.map(i => `<li style="border:none; background:transparent; padding:0; font-size:0.86rem;">${escapeHTML(i)}</li>`).join('')}
          </ul>
        </li>
      `).join('')}
    </ul>
  `;
  modal.classList.add('open');
}

/* === BERBAGI === */
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); document.body.removeChild(ta); return true;
  }
}

function formatShareItem(item) {
  const by = item.username ? `👤 ${item.username}\n` : '';
  const pr = item.promo ? `🏷️ Sedang Promo\n` : '';
  return `📌 ${item.title}\n` + (item.creator ? `✍️ ${item.creator}\n` : '') + by + pr + `📝 ${item.note}\n` + (safeUrl(item.link) ? `🔗 ${item.link}\n` : '');
}

async function shareItem(item) {
  const text = formatShareItem(item);
  if (navigator.share) { try { await navigator.share({ title: item.title, text }); return; } catch {} }
  await copyText(text);
  alert('Rekomendasi disalin ke clipboard!');
}

async function shareAll(recs, onlyFav) {
  const list = recs.filter(r => !onlyFav || r.favorite);
  if (!list.length) return alert('Belum ada rekomendasi untuk dibagikan.');
  const text = list.map(formatShareItem).join('\n---\n');
  if (navigator.share) { try { await navigator.share({ title: 'Daftar Rekomendasi', text }); return; } catch {} }
  await copyText(text);
  alert('Semua rekomendasi disalin ke clipboard!');
}

/* === KEJUTAN 2027 === */
function initKejutan2027() {
  const overlay = document.getElementById('ny2027Overlay');
  if (!overlay) return;

  const now = new Date();
  const is2027 = now.getFullYear() >= 2027;
  const alreadySeen = localStorage.getItem('kurasi_2027_seen') === '1';

  if (!is2027 || alreadySeen) return;

  overlay.classList.add('open');
  spawnConfetti2027();

  const closeBtn = document.getElementById('ny2027CloseBtn');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      overlay.classList.remove('open');
      localStorage.setItem('kurasi_2027_seen', '1');
    });
  }
}

function spawnConfetti2027() {
  const container = document.createElement('div');
  container.className = 'ny2027-confetti';
  document.body.appendChild(container);

  const colors = ['#FAD1DF', '#FCF297', '#6B050F', '#FFFFFF'];
  for (let i = 0; i < 60; i++) {
    const piece = document.createElement('span');
    piece.className = 'ny2027-piece';
    piece.style.left = Math.random() * 100 + 'vw';
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDuration = (2.5 + Math.random() * 2.5) + 's';
    piece.style.animationDelay = (Math.random() * 1.5) + 's';
    piece.style.width = (6 + Math.random() * 8) + 'px';
    piece.style.height = (10 + Math.random() * 10) + 'px';
    container.appendChild(piece);
  }

  setTimeout(() => {
    container.remove();
  }, 6000);
}

/* === REKOMENDASI === */
function initRecommendationsPage() {
  try {
    Object.keys(localStorage)
      .filter(k => k.startsWith('kurasi_feed_v1_'))
      .forEach(k => localStorage.removeItem(k));
  } catch {}

  let recs = loadList(REC_STORAGE_KEY, DEFAULT_RECS);
  let activeCategory = 'Semua', onlyFav = false, onlyPromo = false, searchQuery = '', selectedRating = 5;
  let currentAudio = null, playingUrl = '', searchId = 0, feed = [], feedRun = 0, myPosition = null;

  const grid = document.getElementById('recGrid');
  const chipsContainer = document.getElementById('categoryChips');
  const searchInput = document.getElementById('searchInput');
  const favFilterBtn = document.getElementById('favFilterBtn');
  const promoFilterBtn = document.getElementById('promoFilterBtn');
  const modal = document.getElementById('recModal');
  const openModalBtn = document.getElementById('openModalBtn');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const form = document.getElementById('recForm');
  const catSelect = document.getElementById('recCategory');
  const apiBox = document.getElementById('apiSearchBox');
  const apiLabel = document.getElementById('apiLabel');
  const apiQuery = document.getElementById('apiQuery');
  const apiSearchBtn = document.getElementById('apiSearchBtn');
  const apiStatus = document.getElementById('apiStatus');
  const apiResults = document.getElementById('apiResults');

  function saveRecs() { saveList(REC_STORAGE_KEY, recs); }

  function stopAudio() {
    if (currentAudio) { currentAudio.pause(); currentAudio = null; }
    playingUrl = '';
    grid.querySelectorAll('[data-preview]').forEach(b => { b.textContent = '▶ Preview'; });
  }

  function renderChips() {
    chipsContainer.innerHTML = CATEGORIES.map(cat => `
      <button class="chip ${activeCategory === cat ? 'active' : ''}" data-cat="${escapeHTML(cat)}">
        ${getCategoryIcon(cat)}
        <span>${escapeHTML(cat)}</span>
      </button>
    `).join('');
    chipsContainer.querySelectorAll('.chip').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.cat;
        renderChips();
        renderGrid();
      });
    });
  }

  function renderGrid() {
    const q = searchQuery.trim().toLowerCase();
    const saved = new Set(recs.map(x => x.category + '|' + x.title));
    const all = [...recs, ...feed.filter(x => !saved.has(x.category + '|' + x.title))];
    const filtered = all.filter(item => {
      const matchCat = activeCategory === 'Semua' || item.category === activeCategory;
      const matchFav = !onlyFav || item.favorite;
      const matchPromo = !onlyPromo || item.promo;
      const matchText = !q ||
        item.title.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q) ||
        (item.creator || '').toLowerCase().includes(q);
      return matchCat && matchFav && matchPromo && matchText;
    });

    if (!filtered.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">Belum ada rekomendasi yang cocok.</div>`;
      return;
    }

    grid.innerHTML = filtered.map(item => `
      <article class="card">
        <div>
          <div class="card-top">
            <span class="badge">${getCategoryIcon(item.category)}${escapeHTML(item.category)}</span>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${item.promo ? promoBadgeHTML() : ''}
              <span class="rating">${item.auto ? 'Otomatis' : '★'.repeat(item.rating) + '☆'.repeat(5 - item.rating)}</span>
            </div>
          </div>
          ${item.cover ? `<div class="cover-wrap" style="margin-top:12px;"><img src="${escapeHTML(item.cover)}" alt="${escapeHTML(item.title)}" onerror="this.parentElement.style.display='none'" /></div>` : ''}
          <h3 class="card-title" style="margin-top:12px;">${escapeHTML(item.title)}</h3>
          ${item.creator ? `<div class="card-sub" style="margin-top:4px;">${escapeHTML(item.creator)}</div>` : ''}
          ${item.username ? `<div class="card-sub" style="margin-top:2px;">👤 ${escapeHTML(item.username)}</div>` : ''}
          <p class="card-note" style="margin-top:10px;">${escapeHTML(item.note)}</p>
        </div>
        <div class="card-actions">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button class="icon-btn ${item.favorite ? 'fav-active' : ''}" data-fav="${item.id}">${item.favorite ? '♥ Favorit' : '♡ Favorit'}</button>
            <button class="icon-btn ${item.promo ? 'promo-active' : ''}" data-promo="${item.id}">
              <img src="promo.png" alt="" class="promo-icon" onerror="this.style.display='none'" />
              ${item.promo ? 'Promo ✓' : 'Promo'}
            </button>
            <button class="icon-btn" data-share="${item.id}">↗ Bagikan</button>
            ${item.previewUrl ? `<button class="icon-btn" data-preview="${escapeHTML(item.previewUrl)}">${playingUrl === item.previewUrl ? '❚❚ Jeda' : '▶ Preview'}</button>` : ''}
            ${safeUrl(item.link) ? `<a class="icon-btn" href="${escapeHTML(item.link)}" target="_blank" rel="noopener">Buka ↗</a>` : ''}
          </div>
          ${item.auto ? `<button class="icon-btn" data-save="${item.id}">+ Simpan</button>` : `<button class="icon-btn" data-del="${item.id}">Hapus</button>`}
        </div>
      </article>
    `).join('');

    function keep(id, favorite, promo = false) {
      const item = feed.find(x => x.id === id);
      if (!item) return;
      const { auto, ...data } = item;
      recs.unshift({ ...data, rating: 5, favorite, promo });
      saveRecs();
      renderGrid();
    }

    grid.querySelectorAll('[data-save]').forEach(btn => btn.addEventListener('click', () => keep(btn.dataset.save, false, false)));
    grid.querySelectorAll('[data-fav]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!recs.some(r => r.id === btn.dataset.fav)) return keep(btn.dataset.fav, true);
        const target = recs.find(r => r.id === btn.dataset.fav);
        if (target) { target.favorite = !target.favorite; saveRecs(); renderGrid(); }
      });
    });
    grid.querySelectorAll('[data-promo]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.promo;
        if (!recs.some(r => r.id === id)) return keep(id, false, true);
        const target = recs.find(r => r.id === id);
        if (target) { target.promo = !target.promo; saveRecs(); renderGrid(); }
      });
    });
    grid.querySelectorAll('[data-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = recs.find(r => r.id === btn.dataset.del);
        if (!target || !confirm(`Hapus "${target.title}"?`)) return;
        if (target.previewUrl === playingUrl) stopAudio();
        recs = recs.filter(r => r !== target);
        saveRecs();
        renderGrid();
      });
    });
    grid.querySelectorAll('[data-share]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.share;
        const item = feed.find(x => x.id === id) || recs.find(x => x.id === id);
        if (item) shareItem(item);
      });
    });
    grid.querySelectorAll('[data-preview]').forEach(btn => {
      btn.addEventListener('click', () => {
        const url = btn.dataset.preview;
        const same = playingUrl === url;
        stopAudio();
        if (same) return;
        currentAudio = new Audio(url);
        playingUrl = url;
        btn.textContent = '❚❚ Jeda';
        currentAudio.addEventListener('ended', stopAudio);
        currentAudio.play().catch(stopAudio);
      });
    });
  }

  function updateApiBox() {
    const val = catSelect.value;
    searchId++;
    apiQuery.value = '';
    document.getElementById('recPreviewUrl').value = '';
    apiResults.innerHTML = '';
    apiStatus.textContent = '';
    if (val === 'Musik') {
      apiBox.style.display = 'block';
      apiLabel.textContent = 'Cari Lagu / Artis (iTunes Search API)';
      apiQuery.placeholder = 'Contoh: Tulus, Nadin Amizah...';
    } else if (val === 'Buku & Komik') {
      apiBox.style.display = 'block';
      apiLabel.textContent = 'Cari Novel / Buku (Gramedia / Open Library)';
      apiQuery.placeholder = 'Contoh: Laut Bercerita, Atomic Habits...';
    } else if (val === 'Film & Serial') {
      apiBox.style.display = 'block';
      apiLabel.textContent = 'Cari Film / Serial (XXI · Supabase)';
      apiQuery.placeholder = 'Contoh: Laskar Pelangi, Spirited Away...';
    } else if (val === 'Kuliner') {
      apiBox.style.display = 'block';
      apiLabel.textContent = 'Cari Tempat Makan (OpenStreetMap)';
      apiQuery.placeholder = 'Contoh: bakmi Jakarta, sate Senayan...';
    } else if (val === 'Tempat Liburan') {
      apiBox.style.display = 'block';
      apiLabel.textContent = 'Cari Hotel / Tempat Liburan (Traveloka · Supabase)';
      apiQuery.placeholder = 'Contoh: Jakarta, Yogyakarta, Bandung...';
    } else {
      apiBox.style.display = 'none';
    }
  }

  async function getJson(url, timeoutMs = 6000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } finally { clearTimeout(timer); }
  }

  async function getXXIMovies() {
    const url = `${SUPABASE_URL}/rest/v1/xxi_movies?select=*&order=id.asc&limit=200`;
    const res = await fetch(url, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } });
    if (!res.ok) throw new Error('Supabase HTTP ' + res.status);
    const list = await res.json();
    const seen = new Set(); const unique = [];
    for (const m of (Array.isArray(list) ? list : [])) {
      const key = (m.title || '').trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key); unique.push(m);
      if (unique.length >= MIN_ITEMS) break;
    }
    return unique.map(m => ({
      title: m.title || 'Film XXI',
      creator: [m.cinema, m.city].filter(Boolean).join(' · ') || 'Sedang tayang di XXI',
      note: [m.age_rating ? `Rating ${m.age_rating}` : '', m.showtime ? String(m.showtime).slice(0, 80) : ''].filter(Boolean).join(' · ') || 'Film XXI.',
      cover: m.poster || '',
      link: m.link || 'https://m.21cineplex.com'
    }));
  }

  async function searchXXI(query) {
    const q = query.trim(); if (!q) return [];
    const url = `${SUPABASE_URL}/rest/v1/xxi_movies?select=*&title=ilike.%25${encodeURIComponent(q)}%25&limit=50`;
    const res = await fetch(url, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } });
    if (!res.ok) throw new Error('Supabase search HTTP ' + res.status);
    const list = await res.json();
    const seen = new Set(); const unique = [];
    for (const m of (Array.isArray(list) ? list : [])) {
      const key = (m.title || '').trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key); unique.push(m);
    }
    return unique.map(m => ({
      title: m.title || 'Film XXI',
      creator: [m.cinema, m.city].filter(Boolean).join(' · ') || 'XXI',
      note: [m.age_rating ? `Rating ${m.age_rating}` : '', m.showtime ? String(m.showtime).slice(0, 80) : ''].filter(Boolean).join(' · ') || 'Film XXI.',
      cover: m.poster || '',
      link: m.link || 'https://m.21cineplex.com'
    }));
  }

  function mapGramedia(p) {
    const meta = [];
    if (p.price_idr) meta.push(`Rp${p.price_idr}`);
    if (p.rating) meta.push(`★ ${p.rating}`);
    if (p.format) meta.push(p.format);
    return {
      title: p.title || 'Novel Gramedia',
      creator: p.author || 'Penulis',
      note: meta.join(' · ') || (p.description || 'Rekomendasi novel dari Gramedia.').slice(0, 120),
      cover: p.cover || '',
      link: p.link || 'https://www.gramedia.com'
    };
  }

  async function getGramediaProducts() {
    const url = `${SUPABASE_URL}/rest/v1/gramedia_products?select=*&order=id.asc&limit=200`;
    const res = await fetch(url, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } });
    if (!res.ok) throw new Error('Supabase Gramedia HTTP ' + res.status);
    const list = await res.json();
    const seen = new Set(); const unique = [];
    for (const p of (Array.isArray(list) ? list : [])) {
      const key = (p.title || '').trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key); unique.push(p);
      if (unique.length >= MIN_ITEMS) break;
    }
    return unique.map(mapGramedia);
  }

  async function searchGramedia(query) {
    const q = query.trim(); if (!q) return [];
    const url = `${SUPABASE_URL}/rest/v1/gramedia_products?select=*&title=ilike.%25${encodeURIComponent(q)}%25&limit=50`;
    const res = await fetch(url, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } });
    if (!res.ok) throw new Error('Supabase Gramedia search HTTP ' + res.status);
    const list = await res.json();
    return (Array.isArray(list) ? list : []).map(mapGramedia);
  }

  async function getTravelokaPlaces() {
    const url = `${SUPABASE_URL}/rest/v1/traveloka_places?select=*&order=id.asc&limit=100`;
    const res = await fetch(url, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } });
    if (!res.ok) throw new Error('Supabase Traveloka HTTP ' + res.status);
    const list = await res.json();
    const seen = new Set(); const unique = [];
    for (const p of (Array.isArray(list) ? list : [])) {
      const key = (p.name || '').trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key); unique.push(p);
      if (unique.length >= MIN_ITEMS) break;
    }
    return unique.map(p => {
      const meta = [];
      if (p.price) meta.push(`Rp${p.price}`);
      if (p.rating) meta.push(`★ ${p.rating}`);
      if (p.star_rating) meta.push(`${p.star_rating}★ Hotel`);
      return {
        title: p.name || 'Hotel Traveloka',
        creator: p.location || 'Traveloka',
        note: [p.promotion, ...meta].filter(Boolean).join(' · ') || 'Rekomendasi tempat liburan.',
        cover: p.cover || '',
        link: p.link || 'https://www.traveloka.com',
        promo: Boolean(p.promotion)
      };
    });
  }

  async function searchTraveloka(query) {
    const q = query.trim(); if (!q) return [];
    const url = `${SUPABASE_URL}/rest/v1/traveloka_places?select=*&name=ilike.%25${encodeURIComponent(q)}%25&limit=20`;
    const res = await fetch(url, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } });
    if (!res.ok) throw new Error('Supabase Traveloka search HTTP ' + res.status);
    const list = await res.json();
    return (Array.isArray(list) ? list : []).map(p => ({
      title: p.name || 'Hotel Traveloka',
      creator: p.location || 'Traveloka',
      note: [p.promotion, p.price ? `Rp${p.price}` : ''].filter(Boolean).join(' · ') || 'Tempat liburan.',
      cover: p.cover || '',
      link: p.link || 'https://www.traveloka.com'
    }));
  }

  async function searchWikiFilms(query) {
    const url = `https://id.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(query + ' film')}&gsrlimit=20&prop=pageimages|extracts|info&piprop=thumbnail&pithumbsize=400&pilicense=any&exintro=1&explaintext=1&exsentences=2&exlimit=20&inprop=url`;
    const data = await getJson(url, 6000);
    return Object.values(data.query?.pages || {}).sort((a, b) => a.index - b.index).map(p => ({
      title: p.title, creator: 'Film Indonesia · Wikipedia', note: (p.extract || 'Film Indonesia.').slice(0, 140),
      cover: p.thumbnail?.source || '', link: p.fullurl || ''
    }));
  }

  async function getWikiIndonesianFilms() {
    const url = `https://id.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=categorymembers&gcmtitle=Kategori:Film_Indonesia&gcmtype=page&gcmlimit=20&prop=pageimages|extracts|info&piprop=thumbnail&pithumbsize=400&pilicense=any&exintro=1&explaintext=1&exsentences=2&exlimit=20&inprop=url`;
    const data = await getJson(url, 6000);
    return Object.values(data.query?.pages || {}).map(p => ({
      title: p.title, creator: 'Film Indonesia · Wikipedia', note: (p.extract || 'Film Indonesia.').slice(0, 140),
      cover: p.thumbnail?.source || '', link: p.fullurl || ''
    }));
  }

  async function searchShows(query) {
    const data = await getJson(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`, 6000);
    return data.slice(0, 20).map(item => {
      const show = item.show;
      return {
        title: show.name,
        creator: (show.network?.name || show.webChannel?.name || 'TV Show') + ' · TVMaze',
        note: show.summary ? show.summary.replace(/<[^>]+>/g, '').slice(0, 120) + '...' : 'Tidak ada deskripsi.',
        cover: show.image?.medium || '',
        link: show.url || ''
      };
    });
  }

  async function getPopularShows() {
    try {
      const xxi = await getXXIMovies();
      if (xxi.length > 0) return xxi;
    } catch (e) { console.warn('XXI gagal:', e.message); }

    let items = [];
    try { items = await getWikiIndonesianFilms(); } catch (e) { console.warn('Wiki gagal:', e.message); }

    if (items.length < MIN_ITEMS) {
      try {
        const data = await getJson('https://api.tvmaze.com/shows?page=0', 6000);
        const tv = data.slice(0, 25).map(show => ({
          title: show.name,
          creator: (show.network?.name || show.webChannel?.name || 'TV Show') + ' · TVMaze',
          note: show.summary ? show.summary.replace(/<[^>]+>/g, '').slice(0, 120) + '...' : 'Tidak ada deskripsi.',
          cover: show.image?.medium || '',
          link: show.url || ''
        }));
        items = items.concat(tv);
      } catch (e) { console.warn('TVMaze gagal:', e.message); }
    }

    if (!items.length) items = FALLBACK_FILMS.map(f => ({ ...f }));
    return items.slice(0, MIN_ITEMS);
  }

  async function searchPlaces(query) {
    const data = await getJson(`https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=id&limit=20&accept-language=id&q=${encodeURIComponent(query)}`, 6000);
    return data.filter(p => p.name).map(p => {
      const address = p.display_name.split(', ').slice(1, 4).join(', ');
      return {
        title: p.name, creator: address, note: `Tempat di ${address}.`, cover: '',
        link: `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}`
      };
    });
  }

  function showResults(items) {
    if (!items.length) { apiStatus.textContent = 'Tidak ditemukan.'; return; }
    apiStatus.textContent = 'Klik salah satu hasil untuk mengisi otomatis:';
    apiResults.innerHTML = items.map((item, idx) => `
      <button type="button" class="api-item" data-idx="${idx}">
        ${item.cover ? `<img src="${escapeHTML(item.cover)}" alt="" />` : ''}
        <div>
          <div style="font-weight: 800; font-size: 0.88rem;">${escapeHTML(item.title)}</div>
          <div style="font-size: 0.78rem;">${escapeHTML(item.creator || item.note.slice(0, 80))}</div>
        </div>
      </button>
    `).join('');
    apiResults.querySelectorAll('.api-item').forEach(el => {
      el.addEventListener('click', () => {
        const item = items[Number(el.dataset.idx)];
        document.getElementById('recTitle').value = item.title;
        document.getElementById('recCreator').value = item.creator;
        document.getElementById('recNote').value = item.note;
        document.getElementById('recCover').value = item.cover;
        document.getElementById('recLink').value = item.link;
        document.getElementById('recPreviewUrl').value = '';
        apiStatus.textContent = 'Data berhasil dimasukkan!';
      });
    });
  }

  async function runApiSearch() {
    const query = apiQuery.value.trim(); const cat = catSelect.value;
    if (!query) return;
    const id = ++searchId;
    apiStatus.textContent = 'Mencari...'; apiResults.innerHTML = '';

    try {
      if (cat === 'Film & Serial') {
        let items = [];
        try { items = await searchXXI(query); } catch (e) { console.warn('XXI search gagal:', e.message); }
        try {
          const wiki = await searchWikiFilms(query);
          const seen = new Set(items.map(x => x.title.toLowerCase()));
          items = items.concat(wiki.filter(x => !seen.has(x.title.toLowerCase())));
        } catch (e) { console.warn('Wiki search gagal:', e.message); }
        try {
          const tv = await searchShows(query);
          const seen = new Set(items.map(x => x.title.toLowerCase()));
          items = items.concat(tv.filter(x => !seen.has(x.title.toLowerCase())));
        } catch (e) { console.warn('TVMaze search gagal:', e.message); }
        if (!items.length) {
          const q = query.toLowerCase();
          items = FALLBACK_FILMS.filter(f => f.title.toLowerCase().includes(q)).map(f => ({ ...f }));
        }
        if (id !== searchId) return;
        showResults(items.slice(0, 20));
      } else if (cat === 'Kuliner') {
        const items = await searchPlaces(query);
        if (id !== searchId) return;
        showResults(items.slice(0, 20));
      } else if (cat === 'Musik') {
        const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&limit=25`);
        const data = await res.json();
        if (id !== searchId) return;
        if (!data.results?.length) { apiStatus.textContent = 'Tidak ditemukan.'; return; }
        apiStatus.textContent = 'Klik salah satu hasil untuk mengisi otomatis:';
        apiResults.innerHTML = data.results.slice(0, 20).map((track, idx) => `
          <button type="button" class="api-item" data-idx="${idx}">
            <img src="${escapeHTML(track.artworkUrl100 || '')}" alt="" />
            <div>
              <div style="font-weight: 800; font-size: 0.88rem;">${escapeHTML(track.trackName || track.collectionName)}</div>
              <div style="font-size: 0.78rem;">${escapeHTML(track.artistName)}</div>
            </div>
          </button>
        `).join('');
        apiResults.querySelectorAll('.api-item').forEach(el => {
          el.addEventListener('click', () => {
            const t = data.results[Number(el.dataset.idx)];
            document.getElementById('recTitle').value = t.trackName || t.collectionName || '';
            document.getElementById('recCreator').value = t.artistName || '';
            document.getElementById('recCover').value = (t.artworkUrl100 || '').replace('100x100', '400x400');
            document.getElementById('recLink').value = t.trackViewUrl || '';
            document.getElementById('recPreviewUrl').value = t.previewUrl || '';
            document.getElementById('recNote').value = [t.primaryGenreName, t.collectionName].filter(Boolean).join(' · ') || 'Rekomendasi musik.';
            apiStatus.textContent = 'Data lagu berhasil dimasukkan!';
          });
        });
      } else if (cat === 'Buku & Komik') {
        let items = [];
        try { items = await searchGramedia(query); } catch (e) { console.warn('Gramedia search gagal:', e.message); }
        if (!items.length) {
          try {
            const res = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=25`);
            const data = await res.json();
            if (id !== searchId) return;
            if (!data.docs?.length) { apiStatus.textContent = 'Tidak ditemukan.'; return; }
            items = data.docs.map(doc => ({
              title: doc.title || 'Buku',
              creator: (doc.author_name && doc.author_name.join(', ')) || 'Penulis tidak diketahui',
              note: doc.first_publish_year ? `Terbit pertama ${doc.first_publish_year}.` : 'Rekomendasi bacaan.',
              cover: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : '',
              link: doc.key ? `https://openlibrary.org${doc.key}` : ''
            }));
          } catch (e) { console.warn('Open Library gagal:', e.message); }
        }
        if (id !== searchId) return;
        showResults(items.slice(0, 20));
      } else if (cat === 'Tempat Liburan') {
        try {
          const items = await searchTraveloka(query);
          if (id !== searchId) return;
          showResults(items.slice(0, 20));
        } catch (e) { console.warn('Traveloka search gagal:', e.message); }
      }
    } catch (e) {
      if (id !== searchId) return;
      console.warn('API search error:', e);
      apiStatus.textContent = 'Gagal memuat data API. Kamu tetap bisa isi manual.';
    }
  }

  searchInput.addEventListener('input', e => { searchQuery = e.target.value; renderGrid(); });
  favFilterBtn.addEventListener('click', () => {
    onlyFav = !onlyFav;
    favFilterBtn.classList.toggle('active', onlyFav);
    renderGrid();
  });
  promoFilterBtn?.addEventListener('click', () => {
    onlyPromo = !onlyPromo;
    promoFilterBtn.classList.toggle('active', onlyPromo);
    renderGrid();
  });

  openModalBtn.addEventListener('click', () => {
    if (!currentUser) { openAuthModal(); return; }
    form.reset();
    document.getElementById('recPreviewUrl').value = '';
    selectedRating = 5;
    document.querySelectorAll('.star-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.val) === 5));
    updateApiBox();
    modal.classList.add('open');
  });

  closeModalBtn.addEventListener('click', () => modal.classList.remove('open'));
  modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });
  catSelect.addEventListener('change', updateApiBox);
  apiSearchBtn.addEventListener('click', runApiSearch);
  apiQuery.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); runApiSearch(); } });
  bindModalEscape(modal);

  document.querySelectorAll('.star-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedRating = Number(btn.dataset.val);
      document.querySelectorAll('.star-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.val) === selectedRating));
    });
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!currentUser) { openAuthModal(); return; }
    recs.unshift({
      id: 'rec-' + Date.now(),
      category: catSelect.value,
      title: document.getElementById('recTitle').value.trim(),
      creator: document.getElementById('recCreator').value.trim(),
      rating: selectedRating,
      note: document.getElementById('recNote').value.trim(),
      cover: document.getElementById('recCover').value.trim(),
      link: document.getElementById('recLink').value.trim(),
      previewUrl: document.getElementById('recPreviewUrl').value.trim(),
      favorite: false,
      promo: false,
      username: currentProfile?.username || currentUser.email || 'user'
    });
    saveRecs();
    renderGrid();
    modal.classList.remove('open');
  });

  const FEED_SOURCES = {
    'Film & Serial': getPopularShows,
    'Musik': async () => {
      try {
        const data = await getJson('https://itunes.apple.com/search?term=indonesia&country=id&media=music&entity=song&limit=25', 6000);
        const seen = new Set(); const unique = [];
        for (const t of (data.results || [])) {
          const key = (t.trackName || '').toLowerCase();
          if (!key || seen.has(key)) continue;
          seen.add(key); unique.push(t);
          if (unique.length >= MIN_ITEMS) break;
        }
        return unique.map(t => ({
          title: t.trackName, creator: t.artistName,
          note: [t.primaryGenreName, t.collectionName].filter(Boolean).join(' · '),
          cover: (t.artworkUrl100 || '').replace('100x100', '400x400'),
          link: t.trackViewUrl || '', previewUrl: t.previewUrl || ''
        }));
      } catch { return []; }
    },
    'Kuliner': () => (myPosition ? searchNearby(myPosition) : searchPlaces('restoran Jakarta')),
    'Buku & Komik': async () => {
      try { const items = await getGramediaProducts(); if (items.length >= MIN_ITEMS) return items.slice(0, MIN_ITEMS); } catch (e) { console.warn('Gramedia gagal:', e.message); }
      try {
        const data = await getJson('https://openlibrary.org/search.json?q=language%3Aind&limit=25', 6000);
        const seen = new Set(); const unique = [];
        for (const d of (data.docs || [])) {
          const key = (d.title || '').toLowerCase();
          if (!key || seen.has(key)) continue;
          seen.add(key); unique.push(d);
          if (unique.length >= MIN_ITEMS) break;
        }
        return unique.map(d => ({
          title: d.title, creator: (d.author_name || []).join(', '),
          note: d.first_publish_year ? `Terbit pertama ${d.first_publish_year}.` : 'Rekomendasi bacaan.',
          cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : '',
          link: d.key ? `https://openlibrary.org${d.key}` : ''
        }));
      } catch { return []; }
    },
    'Tempat Liburan': getTravelokaPlaces
  };

  async function searchNearby({ latitude, longitude }) {
    const d = 0.02;
    const data = await getJson(`https://nominatim.openstreetmap.org/search?format=jsonv2&q=restaurant&bounded=1&limit=30&accept-language=id&viewbox=${longitude - d},${latitude + d},${longitude + d},${latitude - d}`, 6000);
    const km = p => 111 * Math.hypot(p.lat - latitude, (p.lon - longitude) * Math.cos(latitude * Math.PI / 180));
    return data.filter(p => p.name).sort((a, b) => km(a) - km(b)).map(p => ({
      title: p.name, creator: `± ${km(p).toFixed(1)} km dari kamu`,
      note: p.display_name.split(', ').slice(1, 4).join(', '),
      cover: '', link: `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}`
    }));
  }

  function loadFeed() {
    const run = ++feedRun; feed = [];
    Object.entries(FEED_SOURCES).forEach(async ([category, source], c) => {
      const key = 'kurasi_feed_v2_' + category;
      let items;
      try {
        const cache = JSON.parse(localStorage.getItem(key));
        if (cache && Date.now() - cache.time < 86400000 && Array.isArray(cache.items) && cache.items.length > 0) {
          items = cache.items;
        }
      } catch {}
      if (!items) {
        try { items = (await source()).slice(0, MIN_ITEMS); } catch (e) { console.warn(category, 'feed gagal:', e.message); return; }
        if (items.length) { try { localStorage.setItem(key, JSON.stringify({ time: Date.now(), items })); } catch {} }
      }
      if (run !== feedRun) return;
      feed = feed.concat(items.map((item, i) => ({
        ...item, id: `auto-${c}-${i}`, category, auto: true, favorite: false, promo: Boolean(item.promo)
      })));
      renderGrid();
    });
  }

  document.getElementById('reloadFeedBtn').addEventListener('click', () => {
    try { Object.keys(localStorage).filter(k => k.startsWith('kurasi_feed_')).forEach(k => localStorage.removeItem(k)); } catch {}
    loadFeed(); renderGrid();
  });

  document.getElementById('shareAllBtn')?.addEventListener('click', () => shareAll(recs, onlyFav));

  const nearbyBtn = document.getElementById('nearbyBtn');
  nearbyBtn.addEventListener('click', () => {
    if (!navigator.geolocation) return alert('Browser ini tidak mendukung lokasi.');
    nearbyBtn.textContent = 'Mencari lokasi...';
    navigator.geolocation.getCurrentPosition(pos => {
      nearbyBtn.textContent = 'Kuliner terdekat';
      myPosition = pos.coords;
      activeCategory = 'Kuliner';
      renderChips(); loadFeed(); renderGrid();
    }, () => {
      nearbyBtn.textContent = 'Kuliner terdekat';
      alert('Lokasi tidak bisa diambil. Pastikan izin lokasi sudah diberikan.');
    }, { timeout: 10000 });
  });

  renderChips();
  renderGrid();
  loadFeed();
}

/* === RADIO + SINKRONISASI SUPABASE === */
async function fetchStationsFromSupabase() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${ST_SUPABASE_TABLE}?select=*&order=created_at.asc`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return await res.json();
}

async function insertStationToSupabase(st) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${ST_SUPABASE_TABLE}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation'
    },
    body: JSON.stringify({
      id: st.id,
      name: st.name,
      freq: st.freq,
      mood: st.mood,
      region: st.region,
      desc: st.desc,
      favorite: Boolean(st.favorite),
      urls: st.urls,
      username: st.username || ''
    })
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return await res.json();
}

async function updateStationInSupabase(st) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${ST_SUPABASE_TABLE}?id=eq.${encodeURIComponent(st.id)}`, {
    method: 'PATCH',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      favorite: Boolean(st.favorite),
      name: st.name,
      freq: st.freq,
      mood: st.mood,
      region: st.region,
      desc: st.desc,
      urls: st.urls
    })
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
}

function initRadioPage() {
  let stations = loadList(ST_STORAGE_KEY, DEFAULT_STATIONS);
  stations.forEach(st => {
    const preset = DEFAULT_STATIONS.find(d => d.id === st.id);
    if (preset) { st.urls = preset.urls; st.region = preset.region; }
    if (!st.region) st.region = 'Lainnya';
  });

  let currentIndex = 0, activeMood = 'Semua', activeRegion = 'Semua', isPlaying = false;
  const audio = new Audio();
  let hls = null, session = 0, status = 'idle';

  const moodChips = document.getElementById('moodChips');
  const regionChips = document.getElementById('regionChips');
  const stationGrid = document.getElementById('stationGrid');
  const playBtn = document.getElementById('playToggleBtn');
  const prevBtn = document.getElementById('prevStationBtn');
  const nextBtn = document.getElementById('nextStationBtn');
  const volumeSlider = document.getElementById('volumeSlider');
  const onAirBadge = document.getElementById('onAirBadge');
  const onAirText = document.getElementById('onAirText');
  const equalizer = document.getElementById('equalizer');
  const stModal = document.getElementById('stationModal');
  const openStModalBtn = document.getElementById('openStationModalBtn');
  const closeStModalBtn = document.getElementById('closeStationModalBtn');
  const stForm = document.getElementById('stationForm');

  function saveStations() { saveList(ST_STORAGE_KEY, stations); }
  function stopStream() {
    session++;
    if (hls) { hls.destroy(); hls = null; }
    audio.pause(); audio.removeAttribute('src'); audio.load(); status = 'idle';
  }

  function startStream(urlIndex = 0) {
    stopStream();
    const id = session;
    const url = stations[currentIndex]?.urls?.[urlIndex];
    if (!url) { isPlaying = false; status = 'error'; refresh(); return; }
    const fail = () => { if (id === session) startStream(urlIndex + 1); };
    status = 'loading';
    audio.volume = Number(volumeSlider.value);
    audio.onplaying = () => { status = 'playing'; refresh(); };
    audio.onwaiting = () => { status = 'loading'; refresh(); };
    audio.onerror = fail;
    const play = () => audio.play().catch(err => {
      if (id !== session) return;
      if (err.name === 'NotAllowedError') { isPlaying = false; status = 'idle'; refresh(); }
      else fail();
    });
    if (/\.m3u8($|\?)/i.test(url) && window.Hls?.isSupported()) {
      hls = new Hls();
      hls.on(Hls.Events.ERROR, (_, data) => { if (data.fatal) fail(); });
      hls.on(Hls.Events.MANIFEST_PARSED, play);
      hls.loadSource(url);
      hls.attachMedia(audio);
    } else { audio.src = url; play(); }
    refresh();
  }

  function refresh() { syncPlayerUI(); renderStations(); }

  function syncPlayerUI() {
    const st = stations[currentIndex] || stations[0];
    document.getElementById('stationFreq').textContent = st.freq;
    document.getElementById('stationName').textContent = st.name;
    document.getElementById('stationDesc').textContent = st.desc;
    document.getElementById('stationMoodBadge').textContent = st.mood;
    playBtn.textContent = isPlaying ? '❚❚ Jeda' : '▶ Putar';
    const live = status === 'playing';
    onAirBadge.classList.toggle('playing', live);
    onAirText.textContent = live ? 'ON AIR' : status === 'loading' ? 'MENYAMBUNG...' : status === 'error' ? 'STREAM GAGAL' : 'STANDBY';
    equalizer.classList.toggle('active', live);
  }

  function renderMoods() {
    moodChips.innerHTML = MOODS.map(m => `
      <button class="chip ${activeMood === m ? 'active' : ''}" data-mood="${escapeHTML(m)}">${escapeHTML(m)}</button>
    `).join('');
    moodChips.querySelectorAll('.chip').forEach(btn => {
      btn.addEventListener('click', () => { activeMood = btn.dataset.mood; renderMoods(); renderStations(); });
    });
  }

  function renderRegions() {
    if (!regionChips) return;
    regionChips.innerHTML = REGIONS.map(r => `
      <button class="chip ${activeRegion === r ? 'active' : ''}" data-region="${escapeHTML(r)}">${escapeHTML(r)}</button>
    `).join('');
    regionChips.querySelectorAll('.chip').forEach(btn => {
      btn.addEventListener('click', () => { activeRegion = btn.dataset.region; renderRegions(); renderStations(); });
    });
  }

  function renderStations() {
    const list = stations.filter(s => {
      const matchMood = activeMood === 'Semua' || s.mood === activeMood;
      const matchRegion = activeRegion === 'Semua' || s.region === activeRegion;
      return matchMood && matchRegion;
    });
    if (!list.length) {
      stationGrid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">Tidak ada stasiun untuk filter ini.</div>`;
      return;
    }
    stationGrid.innerHTML = list.map(st => {
      const realIdx = stations.findIndex(item => item.id === st.id);
      const isCurrent = realIdx === currentIndex;
      return `
        <article class="card" style="${isCurrent ? 'background: var(--pink);' : ''}">
          <div>
            <div class="card-top">
              <span class="badge">${escapeHTML(st.freq)}</span>
              <span class="badge">${escapeHTML(st.region)}</span>
            </div>
            <div class="card-top" style="margin-top: 6px;">
              <span class="badge">${escapeHTML(st.mood)}</span>
            </div>
            <h3 class="card-title" style="margin-top: 12px;">${escapeHTML(st.name)}</h3>
            <p class="card-note" style="margin-top: 10px;">${escapeHTML(st.desc)}</p>
          </div>
          <div class="card-actions">
            <button class="btn btn-primary" style="padding: 8px 14px;" data-tune="${realIdx}">
              ${isCurrent && isPlaying ? 'Sedang Diputar' : 'Dengarkan'}
            </button>
            <button class="icon-btn ${st.favorite ? 'fav-active' : ''}" data-stfav="${st.id}">
              ${st.favorite ? '♥' : '♡'}
            </button>
          </div>
        </article>
      `;
    }).join('');

    stationGrid.querySelectorAll('[data-tune]').forEach(btn => {
      btn.addEventListener('click', () => { currentIndex = Number(btn.dataset.tune); isPlaying = true; startStream(); });
    });
    stationGrid.querySelectorAll('[data-stfav]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = stations.find(s => s.id === btn.dataset.stfav);
        if (target) {
          target.favorite = !target.favorite;
          saveStations();
          renderStations();
          updateStationInSupabase(target).catch(e => console.warn('Gagal update favorit Supabase:', e.message));
        }
      });
    });
  }

  playBtn.addEventListener('click', () => {
    isPlaying = !isPlaying;
    if (isPlaying) startStream(); else { stopStream(); refresh(); }
  });
  prevBtn.addEventListener('click', () => {
    currentIndex = (currentIndex - 1 + stations.length) % stations.length;
    if (isPlaying) startStream(); else { status = 'idle'; refresh(); }
  });
  nextBtn.addEventListener('click', () => {
    currentIndex = (currentIndex + 1) % stations.length;
    if (isPlaying) startStream(); else { status = 'idle'; refresh(); }
  });
  volumeSlider.addEventListener('input', () => { audio.volume = Number(volumeSlider.value); });

  openStModalBtn.addEventListener('click', () => {
    if (!currentUser) { openAuthModal(); return; }
    stForm.reset(); stModal.classList.add('open');
  });
  closeStModalBtn.addEventListener('click', () => stModal.classList.remove('open'));
  stModal.addEventListener('click', e => { if (e.target === stModal) stModal.classList.remove('open'); });
  bindModalEscape(stModal);

  stForm.addEventListener('submit', e => {
    e.preventDefault();
    if (!currentUser) { openAuthModal(); return; }
    const mood = document.getElementById('stMood').value;
    const region = document.getElementById('stRegion')?.value || 'Lainnya';
    const newStation = {
      id: 'st-' + Date.now(),
      name: document.getElementById('stName').value.trim(),
      freq: document.getElementById('stFreq').value.trim(),
      mood, region,
      desc: document.getElementById('stDesc').value.trim(),
      favorite: false,
      urls: [document.getElementById('stUrl').value.trim()],
      username: currentProfile?.username || currentUser.email || 'user'
    };
    stations.push(newStation);
    saveStations(); renderMoods(); renderRegions(); renderStations();
    stModal.classList.remove('open');

    insertStationToSupabase(newStation)
      .catch(e => console.warn('Gagal sinkron stasiun ke Supabase:', e.message));
  });

  // Muat stasiun tambahan dari Supabase (lintas perangkat)
  fetchStationsFromSupabase().then(remote => {
    if (!Array.isArray(remote) || !remote.length) return;
    const seen = new Set(stations.map(s => s.id));
    let added = false;
    remote.forEach(r => {
      if (!r.id || seen.has(r.id)) return;
      stations.push({
        id: r.id,
        name: r.name,
        freq: r.freq,
        mood: r.mood || 'Lainnya',
        region: r.region || 'Lainnya',
        desc: r.desc || '',
        favorite: Boolean(r.favorite),
        urls: Array.isArray(r.urls) ? r.urls : (r.urls ? [r.urls] : []),
        username: r.username || 'user'
      });
      added = true;
    });
    if (added) {
      saveStations();
      renderStations();
    }
  }).catch(e => console.warn('Gagal memuat stasiun Supabase:', e.message));

  renderMoods();
  renderRegions();
  renderStations();
  syncPlayerUI();
}

/* === EVENT GLOBAL === */
document.addEventListener('DOMContentLoaded', () => {
  initAuth();
  initKejutan2027();

  const authModal = document.getElementById('authModal');
  const profileModal = document.getElementById('profileModal');

  if (authModal) {
    document.getElementById('closeAuthModalBtn')?.addEventListener('click', () => authModal.classList.remove('open'));
    authModal.addEventListener('click', e => { if (e.target === authModal) authModal.classList.remove('open'); });
  }
  if (profileModal) {
    document.getElementById('closeProfileModalBtn')?.addEventListener('click', () => profileModal.classList.remove('open'));
    profileModal.addEventListener('click', e => { if (e.target === profileModal) profileModal.classList.remove('open'); });
  }

  document.getElementById('googleLoginBtn')?.addEventListener('click', async () => {
    await supabaseClient.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
  });
  document.getElementById('facebookLoginBtn')?.addEventListener('click', async () => {
    await supabaseClient.auth.signInWithOAuth({ provider: 'facebook', options: { redirectTo: location.origin + location.pathname } });
  });
  document.getElementById('discordLoginBtn')?.addEventListener('click', async () => {
    await supabaseClient.auth.signInWithOAuth({ provider: 'discord', options: { redirectTo: location.origin + location.pathname } });
  });

  const emailForm = document.getElementById('emailAuthForm');
  if (emailForm) emailForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('authEmail').value.trim();
    const password = document.getElementById('authPassword').value;
    const statusEl = document.getElementById('authStatus');
    statusEl.textContent = 'Memproses...';
    let { error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) {
      const { error: signUpError } = await supabaseClient.auth.signUp({ email, password });
      if (signUpError) { statusEl.textContent = 'Gagal: ' + signUpError.message; return; }
      statusEl.textContent = 'Cek email untuk verifikasi, lalu masuk.';
      return;
    }
    authModal.classList.remove('open');
  });

  const profileForm = document.getElementById('profileForm');
  if (profileForm) profileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    const username = document.getElementById('profileUsername').value.trim();
    const bio = document.getElementById('profileBio').value.trim();
    const avatar_url = document.getElementById('profileAvatar').value.trim();
    const { error } = await supabaseClient.from('profiles').upsert({ id: currentUser.id, username, bio, avatar_url }).select();
    if (error) { alert('Gagal simpan profil: ' + error.message); return; }
    await loadProfile(); updateAuthUI();
    profileModal.classList.remove('open');
  });

  document.getElementById('logoutBtn')?.addEventListener('click', async () => {
    await supabaseClient.auth.signOut();
    currentUser = null; currentProfile = null;
    updateAuthUI();
    profileModal.classList.remove('open');
  });

  // === VERSI & CHANGELOG ===
  const versionBadge = document.getElementById('versionBadge');
  if (versionBadge) {
    versionBadge.textContent = 'v' + APP_VERSION;
    versionBadge.addEventListener('click', openChangelogModal);
  }
  const footerVersion = document.getElementById('footerVersion');
  if (footerVersion) footerVersion.textContent = 'V ' + APP_VERSION;

  const changelogModal = document.getElementById('changelogModal');
  document.getElementById('closeChangelogModalBtn')?.addEventListener('click', () => changelogModal?.classList.remove('open'));
  changelogModal?.addEventListener('click', e => { if (e.target === changelogModal) changelogModal.classList.remove('open'); });

  // === LAPORAN ===
  const reportModal = document.getElementById('reportModal');
  const openReportBtn = document.getElementById('reportBugBtn');

  if (openReportBtn) {
    openReportBtn.addEventListener('click', () => {
      reportModal?.classList.add('open');
      const st = document.getElementById('reportStatus');
      if (st) st.textContent = '';
    });
  }
  document.getElementById('closeReportModalBtn')?.addEventListener('click', () => reportModal?.classList.remove('open'));
  reportModal?.addEventListener('click', e => { if (e.target === reportModal) reportModal.classList.remove('open'); });

  const reportForm = document.getElementById('reportForm');
  if (reportForm) reportForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const type = document.getElementById('reportType').value;
    const message = document.getElementById('reportMessage').value.trim();
    const statusEl = document.getElementById('reportStatus');
    if (!message) return;

    statusEl.textContent = 'Mengirim laporan...';
    const username = currentProfile?.username || currentUser?.email || 'Tamu';
    const page = document.body.dataset.page || 'unknown';
    const time = new Date().toLocaleString('id-ID');

    const payload = {
      username: 'Kurasi Report',
      embeds: [{
        title: `Laporan: ${type}`,
        color: 0x6B050F,
        fields: [
          { name: 'Pelapor', value: username, inline: true },
          { name: 'Halaman', value: page, inline: true },
          { name: 'Waktu', value: time, inline: false },
          { name: 'Pesan', value: message.slice(0, 1000), inline: false }
        ],
        footer: { text: `Kurasi Web V ${APP_VERSION}` }
      }]
    };

    try {
      if (DISCORD_WEBHOOK_URL.includes('ISI_DENGAN')) {
        throw new Error('Webhook belum diisi');
      }
      const res = await fetch(DISCORD_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      statusEl.textContent = 'Laporan berhasil dikirim! Terima kasih.';
      document.getElementById('reportMessage').value = '';
      setTimeout(() => reportModal?.classList.remove('open'), 1200);
    } catch (err) {
      console.warn('Gagal kirim laporan:', err);
      statusEl.textContent = 'Gagal mengirim laporan. Coba lagi nanti.';
    }
  });

  try {
    const page = document.body.dataset.page;
    if (page === 'recommendations') initRecommendationsPage();
    if (page === 'radio') initRadioPage();
  } catch (e) { console.error('[Kurasi Init Error]', e); }
});