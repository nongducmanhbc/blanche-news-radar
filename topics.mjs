// Từ điển chủ đề. Mỗi khóa: [nhóm, trọng số, ...bí danh]. Bí danh so theo đầu từ (gốc từ),
// chữ thường, nên "refiner" khớp refinery/refineries, "нпз" khớp НПЗ. Thêm tiếng Ukraina/Nga cho tin Telegram.

export const CATS = {
  strike_ru: { vi: 'Đánh sâu vào Nga', w: 1.0 },
  crimea:    { vi: 'Crimea',            w: 0.95 },
  navy:      { vi: 'Hải quân',          w: 1.0 },
  target:    { vi: 'Mục tiêu',          w: 0.8 },
  weapon:    { vi: 'Vũ khí',            w: 0.85 },
  air:       { vi: 'Không quân',        w: 0.8 },
  front:     { vi: 'Mặt trận',          w: 0.7 },
  city_ua:   { vi: 'Đô thị Ukraina',    w: 0.5 },
  losses:    { vi: 'Thương vong, tù binh', w: 0.6 },
  econ:      { vi: 'Kinh tế Nga',       w: 0.65 },
  diplo:     { vi: 'Ngoại giao',        w: 0.45 },
  people:    { vi: 'Nhân vật',          w: 0.35 },
  asia:      { vi: 'Châu Á',            w: 0.7 },
  europe:    { vi: 'Châu Âu',           w: 0.55 },
  // --- nhánh Đông Á (kênh Nhật)
  jp_def:    { vi: 'Quốc phòng Nhật',   w: 1.0 },
  jp_cn:     { vi: 'Nhật – Trung',      w: 1.0 },
  taiwan_strait: { vi: 'Eo biển Đài Loan', w: 0.95 },
  pla:       { vi: 'Quân đội Trung Quốc', w: 0.9 },
  korea:     { vi: 'Bán đảo Triều Tiên', w: 0.85 },
  jp_ally:   { vi: 'Đồng minh của Nhật', w: 0.85 },
  jp_tech:   { vi: 'Công nghệ, công nghiệp Nhật', w: 0.85 },
  jp_pol:    { vi: 'Chính trường Nhật', w: 0.55 },
  // --- nhánh thế giới (kênh Nhật hoặc Đức)
  w_us:      { vi: 'Mỹ, thượng đỉnh',   w: 0.65 },
  w_mideast: { vi: 'Trung Đông',        w: 0.75 },
  w_conflict:{ vi: 'Xung đột, khủng bố', w: 0.75 },
  w_econ:    { vi: 'Kinh tế, công nghệ', w: 0.7 },
  de_pol:    { vi: 'Chính trường Đức',  w: 0.8 },
  w_disaster:{ vi: 'Thiên tai, thảm họa', w: 0.5 },
};

export const TOPICS = {
  // --- đánh sâu vào lãnh thổ Nga
  moscow:      ['strike_ru', 1, 'moscow', 'москв', 'moskau'],
  belgorod:    ['strike_ru', 1, 'belgorod', 'бєлгород', 'белгород'],
  kursk:       ['strike_ru', 1, 'kursk', 'курськ', 'курск'],
  bryansk:     ['strike_ru', 1, 'bryansk', 'брянськ', 'брянск'],
  novorossiysk:['strike_ru', 1.2, 'novorossiysk', 'новоросійськ', 'новороссийск', 'noworossijsk'],
  tuapse:      ['strike_ru', 1.2, 'tuapse', 'туапсе'],
  krasnodar:   ['strike_ru', 1, 'krasnodar', 'краснодар'],
  rostov:      ['strike_ru', 1, 'rostov', 'ростов'],
  voronezh:    ['strike_ru', 1, 'voronezh', 'воронеж'],
  saratov:     ['strike_ru', 1, 'saratov', 'саратов'],
  engels:      ['strike_ru', 1.2, 'engels', 'енгельс', 'энгельс'],
  samara:      ['strike_ru', 1, 'samara', 'самар', 'syzran', 'сизран', 'сызран', 'novokuibyshevsk'],
  tatarstan:   ['strike_ru', 1.1, 'tatarstan', 'kazan', 'казан', 'татарстан', 'nizhnekamsk', 'нижньокамськ', 'нижнекамск', 'yelabuga', 'alabuga', 'алабуг', 'єлабуг', 'елабуг'],
  ryazan:      ['strike_ru', 1, 'ryazan', 'рязан'],
  volgograd:   ['strike_ru', 1, 'volgograd', 'волгоград'],
  baltic_ports:['strike_ru', 1.1, 'ust-luga', 'усть-луга', 'primorsk', 'приморськ', 'приморск'],
  stpete:      ['strike_ru', 1, 'st. petersburg', 'saint petersburg', 'st petersburg', 'петербург', 'leningrad oblast', 'ленінградськ', 'ленинградск'],
  kaliningrad: ['strike_ru', 1, 'kaliningrad', 'калінінград', 'калининград'],
  sarov:       ['strike_ru', 1.1, 'sarov', 'саров', 'sarow'],
  bashkortostan:['strike_ru', 1, 'bashkortostan', 'ufa ', 'уфа', 'башкортостан', 'salavat'],
  orenburg:    ['strike_ru', 1, 'orenburg', 'оренбург', 'orsk'],
  murmansk:    ['strike_ru', 1, 'murmansk', 'мурманськ', 'мурманск', 'olenya', 'оленья', 'severomorsk'],
  chechnya:    ['strike_ru', 0.9, 'chechnya', 'grozny', 'чечн', 'грозн'],
  dagestan:    ['strike_ru', 0.9, 'dagestan', 'kaspiysk', 'дагестан', 'каспійськ', 'каспийск'],
  cheboksary:  ['strike_ru', 1, 'cheboksary', 'чебоксар'],
  perm:        ['strike_ru', 0.9, 'perm krai', 'perm region', 'пермськ', 'пермск'],
  tver:        ['strike_ru', 0.9, 'tver', 'твер', 'toropets'],
  lipetsk:     ['strike_ru', 0.9, 'lipetsk', 'ліпецьк', 'липецк'],
  oryol:       ['strike_ru', 0.9, 'oryol', 'orel', 'орел', 'орл'],
  smolensk:    ['strike_ru', 0.9, 'smolensk', 'смоленськ', 'смоленск'],

  // --- Crimea
  crimea:      ['crimea', 1, 'crimea', 'crimean', 'крим', 'крым', 'krim'],
  sevastopol:  ['crimea', 1.1, 'sevastopol', 'севастопол', 'sewastopol'],
  kerch:       ['crimea', 1.2, 'kerch', 'керч', 'crimean bridge', 'кримський міст', 'крымский мост', 'krimbrücke'],
  crimea_bases:['crimea', 1, 'saky', 'belbek', 'dzhankoi', 'джанкой', 'бельбек', 'feodosi', 'феодосі', 'феодоси', 'yevpatori', 'євпаторі', 'евпатори', 'saki airfield', 'kacha'],

  // --- hải quân
  black_sea_fleet:['navy', 1.2, 'black sea fleet', 'чорноморськ', 'черноморск', 'schwarzmeerflotte'],
  warship:     ['navy', 1.1, 'warship', 'frigate', 'corvette', 'landing ship', 'фрегат', 'корвет', 'десантн', 'корабл', 'корабел', 'kriegsschiff', 'missile ship', 'patrol ship'],
  submarine:   ['navy', 1.2, 'submarine', 'підводн', 'подводн', 'u-boot'],
  sea_drone:   ['navy', 1.2, 'sea drone', 'naval drone', 'maritime drone', 'unmanned surface', 'морськ дрон', 'морський дрон', 'безекіпажн', 'magura', 'sea baby', 'seebaby'],
  shadow_fleet:['navy', 1.1, 'shadow fleet', 'тіньов', 'теневой флот', 'schattenflotte', 'tanker', 'танкер'],
  port:        ['navy', 0.8, 'port of', 'seaport', 'oil terminal', 'порт '],

  // --- mục tiêu
  refinery:    ['target', 1.3, 'refiner', 'oil depot', 'oil terminal', 'fuel depot', 'нпз', 'нафтобаз', 'нефтебаз', 'нафтопереро', 'нефтепере', 'raffinerie', 'öldepot'],
  airbase:     ['target', 1.2, 'airbase', 'air base', 'airfield', 'аеродром', 'аэродром', 'luftwaffenstützpunkt', 'flugplatz'],
  ammo:        ['target', 1.1, 'ammunition depot', 'ammo depot', 'arsenal', 'склад боєприпас', 'склад боеприпас', 'арсенал', 'munitionslager'],
  energy:      ['target', 0.9, 'power plant', 'substation', 'power grid', 'energy infrastructure', 'blackout', 'електростанц', 'электростанц', 'підстанц', 'подстанц', 'енергетик', 'энергетик', 'kraftwerk', 'tpp', 'thermal power'],
  defense_plant:['target', 1.1, 'defense plant', 'defence plant', 'arms factory', 'military plant', 'chemical plant', 'explosives plant', 'завод', 'rüstungsfabrik', 'rüstungswerk'],
  railway:     ['target', 0.8, 'railway', 'rail bridge', 'freight train', 'залізниц', 'железн', 'bahnbrücke'],
  air_defense: ['target', 1, 's-400', 's-300', 's-500', 'pantsir', 'buk ', 'tor-m', 'radar', 'с-400', 'с-300', 'панцир', 'радар', 'рлс'],
  pipeline:    ['target', 0.9, 'pipeline', 'druzhba', 'дружба', 'pumping station', 'трубопровід', 'трубопровод', 'pipeline'],

  // --- vũ khí
  atacms:      ['weapon', 1, 'atacms'],
  storm_shadow:['weapon', 1, 'storm shadow', 'scalp'],
  taurus:      ['weapon', 1, 'taurus'],
  tomahawk:    ['weapon', 1.1, 'tomahawk', 'томагавк'],
  neptune:     ['weapon', 1.1, 'neptune', 'нептун', 'long neptune'],
  flamingo:    ['weapon', 1.2, 'flamingo', 'фламінго', 'фламинго', 'fp-5'],
  ua_longrange:['weapon', 1.1, 'long-range drone', 'long range drone', 'liutyi', 'лютий', 'rubaka', 'бобер', 'bober', 'дальнобійн', 'peklo', 'пекло', 'palianytsia', 'паляниц', 'ruta', 'barracuda'],
  himars:      ['weapon', 0.9, 'himars', 'хаймарс'],
  f16:         ['air', 1, 'f-16', 'f16', 'mirage', 'міраж', 'gripen', 'грипен'],
  patriot:     ['weapon', 0.9, 'patriot', 'патріот', 'iris-t', 'nasams', 'samp/t'],
  shahed:      ['weapon', 0.9, 'shahed', 'шахед', 'geran', 'герань', 'гербер', 'gerbera'],
  iskander:    ['weapon', 1, 'iskander', 'іскандер', 'искандер'],
  kinzhal:     ['weapon', 1, 'kinzhal', 'кинджал', 'кинжал', 'zircon', 'циркон'],
  oreshnik:    ['weapon', 1.2, 'oreshnik', 'орєшнік', 'орешник', 'ballistic missile', 'балістичн', 'баллистич'],
  kalibr:      ['weapon', 0.9, 'kalibr', 'калібр', 'калибр', 'kh-101', 'х-101', 'cruise missile', 'крилат', 'крылат'],
  glide_bomb:  ['weapon', 0.9, 'glide bomb', 'guided bomb', 'kab', 'каб', 'fab-', 'фаб-', 'umpk'],
  fpv:         ['weapon', 0.8, 'fpv', 'fiber-optic', 'fibre-optic', 'оптоволок', 'interceptor drone', 'дрон-перехоплювач', 'перехоплювач'],
  rubikon:     ['weapon', 1, 'rubikon', 'рубікон', 'рубикон'],
  laser:       ['weapon', 1, 'laser', 'лазер', 'tryzub laser'],
  nuclear:     ['weapon', 1, 'nuclear', 'ядерн', 'atom', 'burevestnik', 'буревісник', 'poseidon', 'посейдон', 'sarmat', 'сармат'],

  // --- không quân Nga
  aircraft:    ['air', 1.2, 'su-34', 'su-35', 'su-30', 'su-25', 'su-57', 'tu-95', 'tu-22', 'tu-160', 'a-50', 'il-76', 'be-12', 'mig-31', 'су-34', 'су-35', 'су-30', 'су-25', 'су-57', 'ту-95', 'ту-22', 'ту-160', 'а-50', 'іл-76', 'ил-76', 'міг-31', 'миг-31', 'bomber', 'бомбардувальн'],
  helicopter:  ['air', 1, 'helicopter', 'гелікоптер', 'вертоліт', 'вертолет', 'ka-52', 'mi-8', 'mi-28', 'ка-52', 'мі-8', 'ми-8'],

  // --- mặt trận
  pokrovsk:    ['front', 1, 'pokrovsk', 'покровськ', 'покровск', 'myrnohrad', 'мирноград', 'dobropillia', 'добропілл'],
  kostiantynivka:['front', 1, 'kostiantynivka', 'kostyantynivka', 'костянтинівк', 'константиновк', 'druzhkivka', 'дружківк'],
  kramatorsk:  ['front', 0.9, 'kramatorsk', 'краматорськ', 'краматорск', 'sloviansk', "слов'янськ", 'славянск'],
  kupiansk:    ['front', 1, 'kupiansk', 'kupyansk', "куп'янськ", 'купянськ', 'купянск', 'oskil', 'оскіл'],
  lyman:       ['front', 1, 'lyman', 'лиман', 'siversk', 'сіверськ', 'северск', 'borova', 'борова'],
  huliaipole:  ['front', 1, 'huliaipole', 'hulyaipole', 'гуляйпол', 'orikhiv', 'оріхів', 'stepnohirsk', 'степногірськ'],
  zaporizhzhia:['front', 0.9, 'zaporizhzhia', 'zaporizhia', 'запоріжж', 'запорож', 'saporischschja', 'saporischja'],
  znpp:        ['target', 0.9, 'znpp', 'zaporizhzhia nuclear', 'zaporizhzhia npp', 'zaporizhzhia power plant', 'запорізьк аес', 'запорізької аес', 'запорожской аэс', 'запорожская аэс', 'заэс', 'заес', 'enerhodar', 'energodar', 'енергодар', 'энергодар', 'akw saporischschja', 'atomkraftwerk saporischschja', 'nhà máy hạt nhân zaporizhzhia', 'nhà máy hạt nhân'],
  kherson:     ['front', 0.9, 'kherson', 'херсон', 'dnipro river', 'кринки', 'krynky'],
  kharkiv:     ['front', 0.9, 'kharkiv', 'харків', 'харьков', 'vovchansk', 'вовчанськ', 'волчанск'],
  sumy:        ['front', 0.9, 'sumy', 'суми', 'сумы', 'сумщин'],
  chasiv_yar:  ['front', 0.9, 'chasiv yar', 'часів яр', 'часов яр', 'toretsk', 'торецьк', 'bakhmut', 'бахмут'],
  dnipropetrovsk:['front', 0.8, 'dnipropetrovsk', 'дніпропетровськ', 'днепропетровск', 'pavlohrad', 'павлоград'],
  donetsk:     ['front', 0.7, 'donetsk', 'донецьк', 'донецк', 'donbas', 'донбас', 'luhansk', 'луганськ', 'луганск'],

  // --- đô thị bị tấn công
  kyiv:        ['city_ua', 1, 'kyiv', 'kiev', 'київ', 'киев', 'kiew'],
  odesa:       ['city_ua', 1, 'odesa', 'odessa', 'одес', 'izmail', 'ізмаїл'],
  lviv:        ['city_ua', 1, 'lviv', 'львів', 'львов', 'lemberg'],
  dnipro_city: ['city_ua', 0.9, 'dnipro', 'дніпр', 'днепр'],
  mykolaiv:    ['city_ua', 0.9, 'mykolaiv', 'миколаїв', 'николаев'],
  massive_attack:['city_ua', 1.1, 'massive attack', 'massive strike', 'combined attack', 'масован', 'массирован', 'комбінован'],

  // --- thương vong, tù binh
  pow:         ['losses', 1.2, 'prisoner exchange', 'prisoner swap', 'pows', 'prisoners of war', 'обмін полонен', 'обмен пленн', 'полонен', 'военноплен', 'gefangenenaustausch'],
  casualties:  ['losses', 1, 'casualties', 'losses', 'killed in action', 'втрати', 'потери', 'ліквідовано', 'verluste'],
  north_korea: ['asia', 1.2, 'north korea', 'north korean', 'кндр', 'північнокорей', 'северокорей', 'nordkorea', 'kim jong', '北朝鮮', '金正恩', 'pyongyang', '平壌'],
  desertion:   ['losses', 0.9, 'desert', 'сзч', 'дезерт', 'mobiliz', 'мобіліз', 'мобилиз', 'recruit', 'conscript'],

  // --- kinh tế Nga
  oil_price:   ['econ', 1, 'oil price', 'oil revenue', 'urals', 'oil export', 'нафт', 'нефт', 'ölpreis'],
  gasoline:    ['econ', 1.1, 'gasoline', 'petrol shortage', 'fuel shortage', 'fuel crisis', 'бензин', 'дефіцит пального', 'дефицит топлива'],
  ruble:       ['econ', 0.9, 'ruble', 'rouble', 'рубл', 'central bank of russia', 'key rate', 'inflation in russia', 'recession', 'budget deficit'],
  sanctions:   ['econ', 0.9, 'sanction', 'санкц', 'sanktion'],
  frozen_assets:['econ', 0.9, 'frozen assets', 'frozen russian assets', 'reparations loan', 'euroclear', 'заморожен'],

  // --- ngoại giao
  peace_talks: ['diplo', 1, 'peace talks', 'peace plan', 'peace deal', 'negotiat', 'ceasefire', 'truce', 'переговор', 'перемир', 'мирн план', 'friedensplan', 'waffenstillstand'],
  guarantees:  ['diplo', 0.9, 'security guarantee', 'coalition of the willing', 'reassurance force', 'гарантії безпеки', 'sicherheitsgarantie'],
  nato:        ['europe', 0.8, 'nato', 'нато', 'article 5'],
  eu:          ['europe', 0.6, 'european union', 'eu leaders', 'european commission', 'brussels', 'євросоюз', 'евросоюз'],
  baltics:     ['europe', 1, 'estonia', 'latvia', 'lithuania', 'baltic', 'естон', 'латв', 'литв', 'балті', 'балти'],
  poland:      ['europe', 0.9, 'poland', 'polish', 'польщ', 'польш', 'polen'],
  moldova:     ['europe', 0.9, 'moldova', 'transnistria', 'молдов', 'придністров', 'приднестров'],
  finland:     ['europe', 0.8, 'finland', 'finnish', 'фінлянд', 'финлянд'],
  germany:     ['europe', 0.7, 'germany', 'german', 'merz', 'bundeswehr', 'німеччин', 'германи'],
  drone_incursion:['europe', 1.2, 'airspace violation', 'violated airspace', 'drone incursion', 'drones over', 'drone sighting', 'airport closed', 'повітряного простору'],

  // --- nhân vật
  zelensky:    ['people', 0.6, 'zelensk', 'зеленськ', 'зеленск', 'selenskyj'],
  putin:       ['people', 0.6, 'putin', 'путін', 'путин'],
  trump:       ['people', 0.6, 'trump', 'трамп', 'witkoff', 'віткофф', 'уиткофф', 'vance'],
  syrskyi:     ['people', 0.8, 'syrskyi', 'syrsky', 'сирськ', 'сырск', 'budanov', 'буданов', 'hur ', 'гур ', 'military intelligence', 'sbu', 'сбу'],
  ru_brass:    ['people', 0.9, 'gerasimov', 'герасимов', 'belousov', 'бєлоусов', 'белоусов', 'shoigu', 'шойгу', 'medvedev', 'медведєв', 'медведев', 'peskov', 'пєсков', 'песков', 'lavrov', 'лавров'],

  // --- châu Á
  china:       ['asia', 0.9, 'china', 'chinese', 'beijing', 'xi jinping', 'китай', 'китаю', 'пекін', 'пекин', '中国', '中国政府', '北京'],
  taiwan:      ['asia', 1, 'taiwan', 'тайван', '台湾'],
  japan:       ['asia', 1.3, 'japan', 'japanese', 'tokyo', 'takaichi', 'японі', 'япони', 'токіо', 'токио'],
  iran:        ['asia', 0.8, 'iran', 'іран', 'иран'],
  india:       ['asia', 0.7, 'india', 'індія', 'индия', 'modi'],
};

// Chủ đề riêng của nhánh Đông Á: chỉ gắn cho tin nhánh asia (và world), không ảnh hưởng điểm nhánh chiến sự.
// Bí danh chữ Hán/kana so ở bất kỳ vị trí nào (tiếng Nhật không có dấu cách giữa các từ).
export const ASIA_TOPICS = {
  senkaku:     ['jp_cn', 1.3, 'senkaku', 'diaoyu', '尖閣', '釣魚', 'china coast guard', 'chinese coast guard', '海警', '領海侵入', '領海に侵入', '接続水域'],
  jp_cn_rel:   ['jp_cn', 1.1, 'japan-china', 'china-japan', 'sino-japanese', 'japan and china', 'tokyo and beijing', '日中', '中国大使', '駐日大使', 'xue jian', '薛剣', '渡航自粛', 'travel advisory', '水産物', 'seafood ban', 'rare earth', 'レアアース'],
  jsdf:        ['jp_def', 1.2, 'self-defense force', 'self-defence force', 'jsdf', 'sdf ', '自衛隊', '陸自', '海自', '空自', '陸上自衛隊', '海上自衛隊', '航空自衛隊', '統合幕僚'],
  jp_defpol:   ['jp_def', 1.1, "japan's defense", "japan's defence", 'japanese defense', 'japan defense ministry', '防衛省', '防衛相', '防衛大臣', 'koizumi', '小泉', '防衛費', '防衛予算', '反撃能力', 'counterstrike capabilit', '敵基地', '安保3文書', '安全保障'],
  jp_missile:  ['jp_def', 1.1, 'type-12', 'type 12', '12式', 'hypersonic', '極超音速', 'standoff missile', 'スタンドオフ', '長射程ミサイル'],
  jp_navy:     ['jp_def', 1.1, 'izumo', 'いずも', 'かが', '護衛艦', 'aegis', 'イージス', '潜水艦', 'jmsdf'],
  jp_air:      ['jp_def', 1.0, 'scramble', '緊急発進', 'スクランブル', 'f-35', 'gcap', '次期戦闘機', 'radar lock', 'レーダー照射', '領空侵犯', 'airspace violation'],
  okinawa:     ['jp_def', 1.0, 'okinawa', '沖縄', 'yonaguni', '与那国', 'ishigaki', '石垣', 'miyako', '宮古', 'nansei', '南西諸島', '先島'],
  jp_export:   ['jp_tech', 1.2, 'mogami', 'もがみ', 'arms export', 'defense export', '防衛装備移転', '装備移転', '防衛装備品'],
  jp_tech:     ['jp_tech', 0.9, 'semiconductor', '半導体', 'rapidus', 'ラピダス', 'tsmc', 'toyota', 'トヨタ', 'h3 rocket', 'h3ロケット', 'jaxa', 'mitsubishi heavy', '三菱重工', 'kawasaki heavy', '川崎重工', 'shipbuilding', '造船'],
  jp_pm:       ['jp_pol', 0.8, 'prime minister takaichi', 'takaichi', '高市', "japan's prime minister", 'japanese prime minister', '首相', '官房長官', 'motegi', '茂木', '外相', '外務省'],
  jp_diet:     ['jp_pol', 0.6, 'japanese diet', "japan's parliament", '国会', 'ldp', '自民', '衆院', '参院', '解散', '総選挙'],
  us_jp:       ['jp_ally', 1.0, 'us-japan', 'japan-us', 'u.s.-japan', '日米', '在日米軍', 'us forces japan', 'quad', 'クアッド', 'aukus', '米軍'],
  jp_kr:       ['jp_ally', 0.9, 'japan-south korea', 'japan-korea', 'seoul and tokyo', 'tokyo and seoul', '日韓', 'lee jae-myung', 'lee jae myung', '李在明'],
  jp_partners: ['jp_ally', 0.8, 'philippines', 'フィリピン', 'australia', '豪州', 'オーストラリア', 'reciprocal access', '円滑化協定', 'indo-pacific', 'インド太平洋'],
  jp_russia:   ['jp_ally', 0.9, 'russia-japan', 'japan-russia', '日露', '北方領土', 'northern territories', 'kuril', '千島', 'ロシア軍機', '中ロ', '中露'],
  pla_navy:    ['pla', 1.2, 'pla navy', 'aircraft carrier', '空母', 'fujian', '福建', 'shandong', '山東', 'liaoning', '遼寧', 'type 076', '076型', '中国海軍'],
  pla:         ['pla', 1.0, "people's liberation army", 'pla ', '解放軍', '中国軍', '中国空軍', 'military drills', '軍事演習', 'strait thunder', 'joint sword', '台湾包囲'],
  cn_leaders:  ['pla', 0.8, '習近平', 'zhang youxia', '張又侠', 'central military commission', '中央軍事委員会', 'purge', '粛清', 'he weidong'],
  tw_strait:   ['taiwan_strait', 1.2, 'taiwan strait', '台湾海峡', '台湾有事', 'lai ching-te', '頼清徳', '賴清德', 'adiz', '防空識別圏', 'kmt', '国民党', 'taipei', '台北'],
  korea_south: ['korea', 0.8, 'south korea', 'south korean', 'seoul', '韓国', 'ソウル', 'yoon suk', '尹錫悦'],
  nk_missile:  ['korea', 1.2, 'icbm', 'ballistic missile', '弾道ミサイル', 'hwasong', '火星', 'kim yo jong', '金与正', 'missile launch', 'ミサイル発射', '核実験', 'nuclear test'],
};

// Chủ đề riêng của nhánh thế giới.
export const WORLD_TOPICS = {
  us_pol:      ['w_us', 0.8, 'white house', 'congress', 'senate', 'republican', 'democrat', 'shutdown', 'ホワイトハウス', '米議会', 'weißes haus', 'weisses haus', 'us-regierung'],
  summit:      ['w_us', 0.7, 'g7', 'g20', 'united nations', 'un security council', 'apec', 'summit', '国連', '首脳会談', 'サミット', 'gipfel', 'vereinte nationen', 'uno-'],
  tariffs:     ['w_econ', 1.0, 'tariff', '関税', 'zoll', 'zölle', 'trade war', '貿易戦争', 'handelskrieg', 'handelsstreit'],
  ai_tech:     ['w_econ', 0.9, 'artificial intelligence', 'ai ', 'nvidia', 'openai', 'chipmaker', 'chips', '生成ai', '人工知能', 'künstliche intelligenz', 'ki-'],
  markets:     ['w_econ', 0.7, 'stock market', 'wall street', 'recession', 'inflation', 'dax', '株価', '日経平均', '円安', '円相場', 'yen', 'börse', 'konjunktur'],
  israel_gaza: ['w_mideast', 1.0, 'gaza', 'israel', 'hamas', 'netanyahu', 'hezbollah', 'west bank', 'ガザ', 'イスラエル', 'ハマス', 'ネタニヤフ', 'nahost', 'westjordanland'],
  iran_w:      ['w_mideast', 1.0, 'tehran', 'iranian', 'khamenei', 'イラン', 'teheran', 'hormuz', 'ホルムズ'],
  syria_yemen: ['w_mideast', 0.8, 'syria', 'yemen', 'houthi', 'lebanon', 'シリア', 'イエメン', 'フーシ', 'レバノン', 'huthi', 'libanon'],
  venezuela:   ['w_conflict', 0.9, 'venezuela', 'maduro', 'caracas', 'ベネズエラ', 'マドゥロ'],
  africa_conf: ['w_conflict', 0.7, 'sudan', 'congo', 'sahel', 'スーダン', 'kongo'],
  india_pak:   ['w_conflict', 0.8, 'pakistan', 'kashmir', 'パキスタン', 'カシミール'],
  terror:      ['w_conflict', 0.9, 'terror', 'gunman', 'mass shooting', 'テロ', '銃撃', 'anschlag', 'attentat', 'terroranschlag'],
  de_gov:      ['de_pol', 1.0, 'bundestag', 'bundesregierung', 'kanzler', 'chancellor merz', 'pistorius', 'wadephul', 'afd', 'cdu', 'spd', 'grünen', 'ampel', 'koalition', 'ドイツ', 'メルツ', 'wehrpflicht', 'wehrdienst'],
  disaster:    ['w_disaster', 0.8, 'earthquake', 'tsunami', 'typhoon', 'hurricane', 'wildfire', 'flood', 'volcano', '地震', '津波', '台風', '洪水', '噴火', 'erdbeben', 'überschwemmung', 'waldbrand', 'hochwasser'],
};

// Từ cho thấy sự kiện "có hình, có số": đòn đánh, phá hủy, lần đầu, kỷ lục.
export const IMPACT = [
  'destroyed', 'destroy', 'struck', 'strike', 'hit ', 'sunk', 'sank', 'shot down', 'downed', 'explosion', 'blast', 'fire at', 'ablaze',
  'first time', 'first-ever', 'for the first', 'record', 'largest', 'biggest', 'unprecedented', 'captured', 'liberated', 'encircl',
  'знищ', 'уничтож', 'ураж', 'пораж', 'вибух', 'взрыв', 'пожеж', 'пожар', 'вперше', 'впервые', 'рекорд', 'збит', 'сбит', 'звільн', 'освобожд',
  'zerstört', 'getroffen', 'explosion', 'erstmals', 'rekord',
  'launch', 'fired', 'intrud', 'incursion', 'seized', 'collision', 'warning shot', 'abgeschossen', 'angriff',
  '侵入', '発射', '撃墜', '初めて', '初の', '過去最大', '過去最多', '爆発', '衝突', '拿捕', '領空侵犯', '異例', '緊急発進',
];

// Bộ lọc thô: tin của nguồn "filter: true" phải chứa ít nhất một từ này mới được giữ.
export const WAR_TERMS = [
  'ukrain', 'russia', 'russian', 'kremlin', 'putin', 'zelensk', 'kyiv', 'moscow', 'crimea', 'drone', 'missile', 'nato', 'war ',
  'україн', 'росі', 'росси', 'кремл', 'дрон', 'ракет', 'війн', 'войн', 'фронт',
];

// Bộ lọc thô của nhánh Đông Á.
export const ASIA_TERMS = [
  'japan', 'tokyo', 'china', 'chinese', 'beijing', 'taiwan', 'taipei', 'korea', 'pyongyang', 'seoul', 'senkaku', 'okinawa', 'pla ',
  'indo-pacific', 'east china sea', 'south china sea', 'xi jinping',
  '日本', '中国', '台湾', '韓国', '北朝鮮', '尖閣', '沖縄', '自衛隊', '防衛', '日米', '日中', '日韓', '日露', 'ミサイル', '習近平', '米軍',
  '安全保障', '安保', '外相', '外務省', '領海', '領空', '海警', '解放軍', '北方領土', 'ロシア', '東シナ海', '南シナ海',
];

// Tin vặt bỏ khỏi nhánh thế giới (theo tiêu đề).
export const WORLD_NOISE = [
  'football', 'soccer', 'premier league', 'champions league', 'bundesliga', 'olympi', 'nba', 'nfl', 'tennis', 'formula 1', 'grand prix', 'cricket', 'golf',
  'fußball', 'fussball', 'wetter', 'horoskop', 'lotto', 'tatort', 'dschungelcamp', 'promi', 'weather', 'horoscope', 'recipe', 'quiz', 'crossword',
  'サッカー', '野球', '大谷', '相撲', '芸能', 'ドラマ', '五輪', 'ゴルフ', 'テニス', 'Ｗ杯', 'W杯', '天気',
];

// Từ quá phổ biến, không dùng để ghép tin cùng sự kiện.
export const STOP = new Set(`
a an the and or but of to in on at for from by with as is are was were be been being has have had it its this that these those
not no yes will would can could may might should says said say told after before over under into about against amid during
than then there their they them he she his her we our you your who whom which what when where why how all any some more most
new news live update updates report reports reported reportedly according also just now today yesterday week weeks day days year
years month months time first one two three four five six seven eight nine ten hundreds thousands people including other
ukraine ukraine's ukrainian ukrainians russia russia's russian russians war wars military forces force army country countries
official officials minister ministry president government state states world europe european region oblast city village area
attack attacks attacked strikes struck drone drones missile missiles near amid while still since back down like
україни україна україні росії росія рф російські російських які який яка що це також буде було від для про під над при
россии россия российские которые который также будет было для про под над при это как так его она они
日本 政府 関係 問題 発表 会見 記者 方針 今回 去年 今年 ニュース 速報 午前 午後 明らか 可能性 情報 対応 検討 状況 動画
regierung deutschland heute jahr jahren prozent sagte nach gegen eine einer einen sich nicht auch wird wurde werden über unter
`.trim().split(/\s+/));
