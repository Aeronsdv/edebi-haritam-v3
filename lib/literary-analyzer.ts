/**
 * Literary Taxonomy and Dynamic Profiling Engine
 * Edebi Haritam - Kişiselleştirilmiş Edebi Kimlik Analiz Motoru
 */

export interface ArtistProfile {
  id: string;
  name: string;
  era: string;
  movement: string;
  genres: string[];
  focusArea: string;
  archetype: string;
}

export interface LiteraryAnalysisResult {
  literaryType: string;
  favoriteGenre: string;
  favoriteEra: string;
  topMovement: string;
  focusArea: string;
  genreBreakdown: { genre: string; count: number; percentage: number }[];
  aiComment: string;
  unexploredSuggestions: {
    id: string;
    title: string;
    type: 'book' | 'artist' | 'route' | 'collection';
    url: string;
    reason: string;
    subtitle?: string;
    image?: string | null;
  }[];
  dominantTraits: {
    topArtists: string[];
    topThemes: string[];
  };
}

// 66 Yazar için zengin edebi sınıflandırma haritası
export const ARTIST_TAXONOMY: Record<string, ArtistProfile> = {
  Ahmet_Hamdi_Tanpınar: {
    id: 'Ahmet_Hamdi_Tanpınar',
    name: 'Ahmet Hamdi Tanpınar',
    era: 'Erken Cumhuriyet & Saf Şiir (1923-1950)',
    movement: 'Bireyin İç Dünyası & Zaman-Rüya Estetizmi',
    genres: ['Roman', 'Şiir', 'Deneme'],
    focusArea: 'İstanbul & Boğaziçi Edebiyatı',
    archetype: 'Zaman ve Rüya Kâşifi',
  },
  Ahmet_Ümit: {
    id: 'Ahmet_Ümit',
    name: 'Ahmet Ümit',
    era: 'Postmodern & Çağdaş Dönem (1980+)',
    movement: 'Polisiye & Tarihi Gizem Romanı',
    genres: ['Polisiye', 'Roman', 'Öykü'],
    focusArea: 'İstanbul Sokakları & Gizemli Tarih',
    archetype: 'Postmodernist Dedektif',
  },
  Ahmet_Mithat_Efendi: {
    id: 'Ahmet_Mithat_Efendi',
    name: 'Ahmet Mithat Efendi',
    era: 'Tanzimat Edebiyatı (1860-1896)',
    movement: 'Tanzimat Halkçılığı & Didaktik Anlatı',
    genres: ['Roman', 'Hikâye', 'Felsefe'],
    focusArea: 'Doğu-Batı Sentezi & Toplumsal Aydınlanma',
    archetype: 'Tanzimat Aydınlanmacısı',
  },
  Ahmet_Rasim: {
    id: 'Ahmet_Rasim',
    name: 'Ahmet Rasim',
    era: 'Servet-i Fünûn Dönemi Bağımsızı',
    movement: 'Şehir Monografisi & Sohbet Geleneği',
    genres: ['Anı', 'Deneme', 'Hikâye'],
    focusArea: 'Eski İstanbul & Sokak Kültürü',
    archetype: 'Eski İstanbul Hatıratçısı',
  },
  Ahmet_Sezai_Karakoç: {
    id: 'Ahmet_Sezai_Karakoç',
    name: 'Sezai Karakoç',
    era: 'İkinci Yeni & Diriliş Nesli (1950-1980)',
    movement: 'Mistik & Metafizik İkinci Yeni',
    genres: ['Şiir', 'Deneme', 'Felsefe'],
    focusArea: 'Diriliş Felsefesi & Metafizik Derinlik',
    archetype: 'Mistik ve Diriliş Düşünürü',
  },
  Ali_Emiri_Efendi: {
    id: 'Ali_Emiri_Efendi',
    name: 'Ali Emiri Efendi',
    era: 'Klasik & Divan Edebiyatı Mirası',
    movement: 'Divan Edebiyatı & Kitapçılık Tarihi',
    genres: ['İnceleme', 'Biyografi', 'Divan Edebiyatı'],
    focusArea: 'Klasik Metinler & Kütüphanecilik',
    archetype: 'Klasik Metin Bibliyofili',
  },
  Ataol_Behramoğlu: {
    id: 'Ataol_Behramoğlu',
    name: 'Ataol Behramoğlu',
    era: '1970-1980 Toplumcu Şiir Kuşağı',
    movement: 'İkinci Dönem Toplumcu Şiir',
    genres: ['Şiir', 'Deneme', 'Gezi Yazısı'],
    focusArea: 'Toplumsal Mücadele & Yaşam Sevinci',
    archetype: 'Toplumcu ve Umut Şiiri Yolcusu',
  },
  Attila_İlhan: {
    id: 'Attila_İlhan',
    name: 'Attilâ İlhan',
    era: '1950 Kuşağı & Mavi Akımı',
    movement: 'Mavi Akımı & Sosyalist Romantizm',
    genres: ['Şiir', 'Roman', 'Deneme'],
    focusArea: 'Şehir Yalnızlığı & Toplumcu Romantizm',
    archetype: 'Mavi Akımı ve Romantizm Kâşifi',
  },
  Ayşe_Kulin: {
    id: 'Ayşe_Kulin',
    name: 'Ayşe Kulin',
    era: 'Çağdaş Türk Romanı (1990+)',
    movement: 'Biyografik & Tarihsel Anlatı',
    genres: ['Biyografik Roman', 'Öykü', 'Anı'],
    focusArea: 'Yakın Tarih & Kadın Hafızası',
    archetype: 'Biyografik Tarih Kurgucusu',
  },
  Bedri_Rahmi_Eyüboğlu: {
    id: 'Bedri_Rahmi_Eyüboğlu',
    name: 'Bedri Rahmi Eyüboğlu',
    era: 'Cumhuriyet Dönemi (1940-1970)',
    movement: 'Anadolu Folkloru & Renk/İmge Şiiri',
    genres: ['Şiir', 'Deneme', 'Gezi Notları'],
    focusArea: 'Anadolu Mozaiği & Halk Sanatı',
    archetype: 'Anadolu Folkloru ve Renk Şairi',
  },
  Cahit_Zarifoğlu: {
    id: 'Cahit_Zarifoğlu',
    name: 'Cahit Zarifoğlu',
    era: '1970-1980 İslami / Sezgici Şiir',
    movement: 'Mistik & İmgeci Modern Şiir',
    genres: ['Şiir', 'Günlük', 'Deneme'],
    focusArea: 'İçsel Yolculuk & Ruhani Sezgi',
    archetype: 'Sezgisel ve Mistik Şiir Yolcusu',
  },
  Cahit_Sıtkı_Tarancı: {
    id: 'Cahit_Sıtkı_Tarancı',
    name: 'Cahit Sıtkı Tarancı',
    era: 'Erken Cumhuriyet & Saf Şiir (1930-1950)',
    movement: 'Saf (Öz) Şiir & Varoluşsal Hüzün',
    genres: ['Şiir', 'Mektup', 'Öykü'],
    focusArea: 'Ölüm, Yalnızlık & Yaşama Tutkusu',
    archetype: 'Yaşama Sevinci ve Hüzün Şairi',
  },
  Cemal_Süreya: {
    id: 'Cemal_Süreya',
    name: 'Cemal Süreya',
    era: 'İkinci Yeni Şiiri (1950-1970)',
    movement: 'İkinci Yeni & İronik / Erotik İmgecilik',
    genres: ['Şiir', 'Deneme', 'Günlük'],
    focusArea: 'Aşk, Dil Oyunları & Şehir Modernizmi',
    archetype: 'İkinci Yeni Melankoliği',
  },
  Cenap_Şahabettin: {
    id: 'Cenap_Şahabettin',
    name: 'Cenap Şahabettin',
    era: 'Servet-i Fünûn Dönemi (1896-1901)',
    movement: 'Sembolizm & Parnasizm / Saf Şiir',
    genres: ['Şiir', 'Özdeyiş', 'Gezi Yazısı'],
    focusArea: 'Estetik Büyü & Müzikalite',
    archetype: 'Sembolist Estetik Kâşifi',
  },
  Eşref_Edip_Fergan: {
    id: 'Eşref_Edip_Fergan',
    name: 'Eşref Edip Fergan',
    era: 'Millî Edebiyat & Erken Cumhuriyet',
    movement: 'İslami Fikir Edebiyatı & Gazetecilik',
    genres: ['Makale', 'Hatırat', 'Düşünce'],
    focusArea: 'Millî Mücadele Ruhu & Fikir Dünyası',
    archetype: 'Millî Düşünce ve Fikir Muhafızı',
  },
  Fakir_Baykurt: {
    id: 'Fakir_Baykurt',
    name: 'Fakir Baykurt',
    era: '1950-1980 Köy Edebiyatı Kuşağı',
    movement: 'Köy Edebiyatı & Sosyalist Gerçekçilik',
    genres: ['Roman', 'Öykü', 'Anı'],
    focusArea: 'Köy Gerçeği & Anadolu İnsanı',
    archetype: 'Köy Edebiyatı ve Toplum Gerçekçisi',
  },
  Faruk_Nafiz_Çamlıbel: {
    id: 'Faruk_Nafiz_Çamlıbel',
    name: 'Faruk Nafiz Çamlıbel',
    era: 'Millî Edebiyat & Beş Hececiler',
    movement: 'Memleket Edebiyatı & Hece Şiiri',
    genres: ['Şiir', 'Tiyatro', 'Roman'],
    focusArea: 'Anadolu Manzaraları & Han Duvarları',
    archetype: 'Memleket Edebiyatı ve Hece Ozanı',
  },
  Haldun_Taner: {
    id: 'Haldun_Taner',
    name: 'Haldun Taner',
    era: 'Cumhuriyet Dönemi (1950-1980)',
    movement: 'Epik Tiyatro & İronik Durum Öyküsü',
    genres: ['Tiyatro', 'Öykü', 'Deneme'],
    focusArea: 'Şehir Burjuvazisi & Toplumsal Hiciv',
    archetype: 'Kabare ve İronik Öykü Kâşifi',
  },
  Halide_Edip_Adıvar: {
    id: 'Halide_Edip_Adıvar',
    name: 'Halide Edip Adıvar',
    era: 'Millî Edebiyat & Cumhuriyet (1910-1950)',
    movement: 'Millî Mücadele Realizmi & Kadın Psikolojisi',
    genres: ['Roman', 'Hatırat', 'Öykü'],
    focusArea: 'Kurtuluş Savaşı & Kadın Aydınlanması',
    archetype: 'Millî Mücadele ve Kadın Romanı Kâşifi',
  },
  Halit_Ziya_Uşaklıgil: {
    id: 'Halit_Ziya_Uşaklıgil',
    name: 'Halit Ziya Uşaklıgil',
    era: 'Servet-i Fünûn Dönemi (1896-1901)',
    movement: 'Realizm & Modern Türk Romanı',
    genres: ['Roman', 'Hikâye', 'Mensur Şiir'],
    focusArea: 'İstanbul Konak Yaşamı & Ruhsal Tahlil',
    archetype: 'Modern Roman ve Konak Esteti',
  },
  Hüseyin_Akın: {
    id: 'Hüseyin_Akın',
    name: 'Hüseyin Akın',
    era: 'Çağdaş Türk Şiiri (1990+)',
    movement: 'Şehir Duyarlılığı & Lirik Düşünce',
    genres: ['Şiir', 'Deneme', 'İnceleme'],
    focusArea: 'Modern Kent Hayatı & Hüzün',
    archetype: 'Modern Kent Duyarlılığı Şairi',
  },
  Hüseyin_Cahit_Yalçın: {
    id: 'Hüseyin_Cahit_Yalçın',
    name: 'Hüseyin Cahit Yalçın',
    era: 'Servet-i Fünûn Dönemi (1896-1901)',
    movement: 'Realist Edebiyat & Siyasi Fikir Yazarlığı',
    genres: ['Roman', 'Hikâye', 'Makale'],
    focusArea: 'Hürriyet Mücadelesi & Edebi Tenkit',
    archetype: 'Servet-i Fünûn ve Tenkit Kâşifi',
  },
  Hüseyin_Cemil_Meriç: {
    id: 'Hüseyin_Cemil_Meriç',
    name: 'Cemil Meriç',
    era: 'Cumhuriyet Dönemi Düşünce & Deneme',
    movement: 'Medeniyet Felsefesi & Özgün Deneme',
    genres: ['Deneme', 'Felsefe', 'İnceleme'],
    focusArea: 'Doğu-Batı Hesaplaşması & Kültür',
    archetype: 'Kültür ve Medeniyet Düşünürü',
  },
  Hüseyin_Nihal_Atsız: {
    id: 'Hüseyin_Nihal_Atsız',
    name: 'Hüseyin Nihal Atsız',
    era: 'Cumhuriyet Dönemi Türkçülük (1930-1970)',
    movement: 'Epik Tarih Romanı & Milliyetçi Şiir',
    genres: ['Tarihi Roman', 'Şiir', 'Araştırma'],
    focusArea: 'Bozkır Destanları & Türk Tarihi',
    archetype: 'Bozkır Destanları ve Epik Tarih Kâşifi',
  },
  Hüseyin_Rahmi_Gürpınar: {
    id: 'Hüseyin_Rahmi_Gürpınar',
    name: 'Hüseyin Rahmi Gürpınar',
    era: 'Servet-i Fünûn Dönemi Bağımsızı',
    movement: 'Natüralizm & Sokak Edebiyatı',
    genres: ['Roman', 'Hikâye', 'Tiyatro'],
    focusArea: 'İstanbul Mahalle Kültürü & Sosyal Hiciv',
    archetype: 'Sokağı Edebiyata Taşıyan Roman Kâşifi',
  },
  İbrahim_Şinasi: {
    id: 'İbrahim_Şinasi',
    name: 'İbrahim Şinasi',
    era: 'Tanzimat Edebiyatı (1860-1875)',
    movement: 'Tanzimat Öncülüğü & Akılcılık/Aydınlanma',
    genres: ['Tiyatro', 'Şiir', 'Makale'],
    focusArea: 'Batılılaşma, Hak ve Hürriyet',
    archetype: 'Tanzimat ve Aydınlanma Öncüsü',
  },
  İskender_Pala: {
    id: 'İskender_Pala',
    name: 'İskender Pala',
    era: 'Çağdaş Dönem & Tarihi Roman (1990+)',
    movement: 'Divan Edebiyatı Romanlaştırması & Tasavvuf',
    genres: ['Tarihi Roman', 'Deneme', 'Divan İncelemesi'],
    focusArea: 'Divan Şiiri & Osmanlı Tarihi',
    archetype: 'Divan Şiiri ve Tarihi Roman Kâşifi',
  },
  İsmel_Özel: {
    id: 'İsmel_Özel',
    name: 'İsmet Özel',
    era: '1960-1980 Toplumcu & İslami / Varoluşçu Çizgi',
    movement: 'Modern Türk Şiiri & Düşünsel Radikalizm',
    genres: ['Şiir', 'Deneme', 'Felsefe'],
    focusArea: 'Bireyin İsyanı & Medeniyet Eleştirisi',
    archetype: 'İsyan ve Varoluş Şiiri Yolcusu',
  },
  Kemal_Tahir: {
    id: 'Kemal_Tahir',
    name: 'Kemal Tahir',
    era: 'Cumhuriyet Dönemi Tarih & Toplumcu Roman',
    movement: 'Yerlilik & Tarihsel / Toplumcu Gerçekçilik',
    genres: ['Tarihsel Roman', 'Köy Romanı', 'Senaryo'],
    focusArea: 'Osmanlı Mirası & Köy Düzeni',
    archetype: 'Tarihsel ve Toplumcu Roman Kâşifi',
  },
  Mehmet_Akif_Ersoy: {
    id: 'Mehmet_Akif_Ersoy',
    name: 'Mehmet Akif Ersoy',
    era: 'Millî Edebiyat & Erken Cumhuriyet (1908-1936)',
    movement: 'İslamcılık, Realizm & Millî Şiir',
    genres: ['Şiir', 'Manzum Hikâye', 'Makale'],
    focusArea: 'Toplumsal Ahlak & İstiklal Mücadelesi',
    archetype: 'İstiklal ve Millî Vicdan Şairi',
  },
  Mehmet_Emin_Yurdakul: {
    id: 'Mehmet_Emin_Yurdakul',
    name: 'Mehmet Emin Yurdakul',
    era: 'Millî Edebiyatın Öncüleri (1897-1923)',
    movement: 'Millî Şiir & Hece Vezni',
    genres: ['Şiir', 'Düşünce'],
    focusArea: 'Milli Şuur & Vatan Sevgisi',
    archetype: 'Millî Şiir ve Vatan Şairi',
  },
  Mehmet_Kaplan: {
    id: 'Mehmet_Kaplan',
    name: 'Mehmet Kaplan',
    era: 'Cumhuriyet Dönemi Edebiyat Tarihi & Eleştiri',
    movement: 'Metin Tahlili & Kültür Tenkiti',
    genres: ['Edebi Tahlil', 'Deneme', 'Biyografi'],
    focusArea: 'Şiir ve Roman Tahlilleri',
    archetype: 'Edebi Metin Tahlilcisi',
  },
  Mehmet_Rauf: {
    id: 'Mehmet_Rauf',
    name: 'Mehmet Rauf',
    era: 'Servet-i Fünûn Dönemi (1896-1901)',
    movement: 'Psikolojik Roman & Romantik Duygusallık',
    genres: ['Psikolojik Roman', 'Hikâye', 'Mensur Şiir'],
    focusArea: 'İçsel Aşk & Ruhsal Çözümlemeler',
    archetype: 'Eylül Hüzünlerinin Psikolojik Romancısı',
  },
  Melih_Cevdet_Anday: {
    id: 'Melih_Cevdet_Anday',
    name: 'Melih Cevdet Anday',
    era: 'Garip Akımı & Felsefi Şiir (1940-1980)',
    movement: 'Garipçilik & Düşünsel / Mitolojik Şiir',
    genres: ['Şiir', 'Roman', 'Deneme', 'Tiyatro'],
    focusArea: 'Akılcılık, Mitoloji & Varoluş',
    archetype: 'Felsefi ve Mitolojik Şiir Kâşifi',
  },
  Muallim_Naci: {
    id: 'Muallim_Naci',
    name: 'Muallim Naci',
    era: 'Tanzimat 2. Dönem (1876-1893)',
    movement: 'Klasikçi Şiir & Eski-Yeni Tartışması',
    genres: ['Şiir', 'Tenkit', 'Sözlük'],
    focusArea: 'Divan Mirası & Köy Şiirinin İlk Örneği',
    archetype: 'Klasik Şiir Mirası Savunucusu',
  },
  Mustafa_Kutlu: {
    id: 'Mustafa_Kutlu',
    name: 'Mustafa Kutlu',
    era: 'Çağdaş Türk Hikâyeciliği (1970+)',
    movement: 'Yerli & Tasavvufi Hikâyecilik',
    genres: ['Hikâye', 'Deneme', 'İnceleme'],
    focusArea: 'Taşra-Kent Göçü & Gönül Dünyası',
    archetype: 'Gönül ve Taşra Hikâyeleri Yolcusu',
  },
  Namık_Kemal: {
    id: 'Namık_Kemal',
    name: 'Namık Kemal',
    era: 'Tanzimat Edebiyatı (1860-1888)',
    movement: 'Romantizm & Hürriyet / Vatan Edebiyatı',
    genres: ['Tiyatro', 'Şiir', 'Roman', 'Makale'],
    focusArea: 'Vatan ve Hürriyet Sevdası',
    archetype: 'Vatan ve Hürriyet Sevdalısı',
  },
  Nazım_Hikmet: {
    id: 'Nazım_Hikmet',
    name: 'Nazım Hikmet',
    era: 'Erken Cumhuriyet & Toplumcu Şiir (1920-1960)',
    movement: 'Toplumcu Gerçekçi Serbest Şiir',
    genres: ['Şiir', 'Tiyatro', 'Roman', 'Mektup'],
    focusArea: 'İnsan Manzaraları, Memleket & Evrensel Barış',
    archetype: 'Toplumcu ve Serbest Şiir Tutkunu',
  },
  Necip_Fazıl_Kısakürek: {
    id: 'Necip_Fazıl_Kısakürek',
    name: 'Necip Fazıl Kısakürek',
    era: 'Erken Cumhuriyet & Mistik Şiir (1925-1980)',
    movement: 'Mistik / Metafizik Şiir & Büyük Doğu',
    genres: ['Şiir', 'Tiyatro', 'Fikir', 'Roman'],
    focusArea: 'Madde-Ruh Çatışması & Sonsuzluk Arayışı',
    archetype: 'Kaldırımların Mistik ve Fikir Yolcusu',
  },
  Nuri_Pakdil: {
    id: 'Nuri_Pakdil',
    name: 'Nuri Pakdil',
    era: 'Edebiyat Dergisi & Diriliş Nesli (1970-2000)',
    movement: 'İslam Duyarlılığı & Avangard Düşünce',
    genres: ['Deneme', 'Şiir', 'Tiyatro'],
    focusArea: 'Kudüs Sevdası & Yürek Çağrısı',
    archetype: 'Kudüs Düşünürü ve Edebiyat Eylemcisi',
  },
  Oğuz_Atay: {
    id: 'Oğuz_Atay',
    name: 'Oğuz Atay',
    era: '1970 Kuşağı & Modernizm / Postmodernizm',
    movement: 'Postmodernizm & Tutunamayanlar Estetiği',
    genres: ['Roman', 'Öykü', 'Tiyatro', 'Günlük'],
    focusArea: 'Bireysel Yabancılaşma & İronik Aydın Eleştirisi',
    archetype: 'Tutunamayanlar ve Varoluş Kâşifi',
  },
  Ömer_Seyfettin: {
    id: 'Ömer_Seyfettin',
    name: 'Ömer Seyfettin',
    era: 'Millî Edebiyat (1911-1920)',
    movement: 'Yeni Lisan & Maupassant Tarzı Olay Öyküsü',
    genres: ['Hikâye', 'Şiir', 'Makale'],
    focusArea: 'Millî Şuur & Sade Türkçe',
    archetype: 'Millî Hikâye ve Olay Öyküsü Ustası',
  },
  Orhan_Pamuk: {
    id: 'Orhan_Pamuk',
    name: 'Orhan Pamuk',
    era: 'Postmodern & Çağdaş Türk Romanı (1980+)',
    movement: 'Postmodernizm & Üstkurmaca Roman',
    genres: ['Roman', 'Deneme', 'Anı'],
    focusArea: 'Doğu-Batı Kimlik Çatışması & İstanbul Hafızası',
    archetype: 'Postmodern Hafıza ve Doğu-Batı Romancısı',
  },
  Orhan_Veli_Kanık: {
    id: 'Orhan_Veli_Kanık',
    name: 'Orhan Veli Kanık',
    era: 'Garip Hareketi (1940-1950)',
    movement: 'Garip Akımı / Sokak Şiiri & Sıradan İnsan',
    genres: ['Şiir', 'Hikâye', 'Deneme', 'Çeviri'],
    focusArea: 'İstanbul Sevdası & Sıradan İnsanın Hayatı',
    archetype: 'Garip Şiiri ve Boğaziçi Kâşifi',
  },
  Özdemir_Asaf: {
    id: 'Özdemir_Asaf',
    name: 'Özdemir Asaf',
    era: 'Cumhuriyet Dönemi Bağımsız Şiir (1950-1980)',
    movement: 'Aforizmatik & Bireysel Felsefi Şiir',
    genres: ['Şiir', 'Aforizma', 'Deneme'],
    focusArea: 'İnsan İlişkileri, Yalnızlık & Çelişkiler',
    archetype: 'Aforizmatik ve Felsefi Şiir Ozanı',
  },
  Peyami_Safa: {
    id: 'Peyami_Safa',
    name: 'Peyami Safa',
    era: 'Cumhuriyet Dönemi Psikolojik Roman (1920-1960)',
    movement: 'Psikolojik Realizm & Doğu-Batı Sentezi',
    genres: ['Roman', 'Fıkra', 'Felsefe'],
    focusArea: 'Bireyin Ruh Bunalımı & Materyalizm Eleştirisi',
    archetype: 'Ruh Çözümlemeleri ve Doğu-Batı Kâşifi',
  },
  Rasim_Özdenören: {
    id: 'Rasim_Özdenören',
    name: 'Rasim Özdenören',
    era: '1970 Kuşağı & Yedi Güzel Adam',
    movement: 'Yerli Düşünce & Modern Durum Hikâyesi',
    genres: ['Hikâye', 'Deneme', 'Düşünce'],
    focusArea: 'Kültürel Çözülme & Ruhani Arayış',
    archetype: 'Gül Yetiştiren Adamın Öykü Yolcusu',
  },
  Recaizade_Mahmut_Ekrem: {
    id: 'Recaizade_Mahmut_Ekrem',
    name: 'Recaizade Mahmut Ekrem',
    era: 'Tanzimat 2. Dönem (1876-1896)',
    movement: 'Romantizm & Realizme Geçiş',
    genres: ['Roman', 'Şiir', 'Tiyatro', 'Edebi Teori'],
    focusArea: 'Yanlış Batılılaşma & Tabiat Aşkı',
    archetype: 'Araba Sevdası ve Yenilikçi Romancı',
  },
  Refik_Halit_Karay: {
    id: 'Refik_Halit_Karay',
    name: 'Refik Halit Karay',
    era: 'Millî Edebiyat & Cumhuriyet (1910-1960)',
    movement: 'Memleket Edebiyatı & Mizahi / Realist Hikâye',
    genres: ['Hikâye', 'Roman', 'Fıkra & Hiciv'],
    focusArea: 'Memleket ve Gurbet Hikâyeleri',
    archetype: 'Memleket ve Gurbet Hikâyeleri Kâşifi',
  },
  Reşat_Nuri_Güntekin: {
    id: 'Reşat_Nuri_Güntekin',
    name: 'Reşat Nuri Güntekin',
    era: 'Millî Edebiyat & Cumhuriyet (1920-1955)',
    movement: 'Realizm & Memleket Romanı',
    genres: ['Roman', 'Gezi Yazısı', 'Tiyatro', 'Öykü'],
    focusArea: 'Anadolu Maarifi, Çalıkuşu & Taşra Realizmi',
    archetype: 'Anadolu ve Çalıkuşu Roman Kâşifi',
  },
  Rıfat_Ilgaz: {
    id: 'Rıfat_Ilgaz',
    name: 'Rıfat Ilgaz',
    era: 'Cumhuriyet Dönemi Toplumcu Mizah (1940-1980)',
    movement: 'Toplumcu Gerçekçilik & Eleştirel Mizah',
    genres: ['Mizahi Roman', 'Şiir', 'Öykü', 'Tiyatro'],
    focusArea: 'Eğitim Eleştirisi & Emekçi Halk',
    archetype: 'Toplumcu Mizah ve Eleştiri Kâşifi',
  },
  Sabahattin_Ali: {
    id: 'Sabahattin_Ali',
    name: 'Sabahattin Ali',
    era: 'Erken Cumhuriyet & Toplumcu Realizm (1930-1948)',
    movement: 'Toplumcu Gerçekçilik & Psikolojik Realizm',
    genres: ['Roman', 'Hikâye', 'Şiir'],
    focusArea: 'Kürk Mantolu Madonna, Taşra & Saf Sevgi',
    archetype: 'Lirik Realizm ve Saf Sevgi Kâşifi',
  },
  Sait_Faik_Abasıyanık: {
    id: 'Sait_Faik_Abasıyanık',
    name: 'Sait Faik Abasıyanık',
    era: 'Cumhuriyet Dönemi Çağdaş Hikâye (1935-1954)',
    movement: 'Durum Hikâyeciliği & Hümanizm',
    genres: ['Hikâye', 'Öykü', 'Şiir', 'Roman'],
    focusArea: 'Burgazada, Balıkçılar & Yaşama Sevinci',
    archetype: 'Adalar ve Durum Hikâyesi Tutkunu',
  },
  Salah_Birsel: {
    id: 'Salah_Birsel',
    name: 'Salâh Birsel',
    era: 'Cumhuriyet Dönemi Deneme & Şiir (1950-1990)',
    movement: 'Özgün Deneme & Bohem İstanbul Kültürü',
    genres: ['Deneme', 'Günlük', 'Şiir'],
    focusArea: 'Beyoğlu Kahveleri & Edebiyat Sohbetleri',
    archetype: 'Bohem İstanbul ve Deneme Tutkunu',
  },
  Samipaşazade_Sezai: {
    id: 'Samipaşazade_Sezai',
    name: 'Samipaşazade Sezai',
    era: 'Tanzimat 2. Dönem (1876-1896)',
    movement: 'Realizm & Romantizm (Sergüzeşt)',
    genres: ['Roman', 'Küçük Şeyler', 'Hatırat'],
    focusArea: 'Esaret, İnsan Hakları & Modern Küçük Hikâye',
    archetype: 'Sergüzeşt ve Küçük Şeyler Kâşifi',
  },
  Samiha_Ayverdi: {
    id: 'Samiha_Ayverdi',
    name: 'Samiha Ayverdi',
    era: 'Cumhuriyet Dönemi Tasavvuf & Gelenek',
    movement: 'Tasavvufi Roman & Osmanlı Medeniyeti',
    genres: ['Roman', 'Anı', 'İnceleme'],
    focusArea: 'Eski İstanbul Konakları & Tasavvufi Ahlak',
    archetype: 'Tasavvufi Konak Romanı Kâşifi',
  },
  Tevfik_Fikret: {
    id: 'Tevfik_Fikret',
    name: 'Tevfik Fikret',
    era: 'Servet-i Fünûn Dönemi (1896-1915)',
    movement: 'Parnasizm & Batıcı / Hümanist Şiir',
    genres: ['Şiir', 'Çocuk Edebiyatı', 'Düşünce'],
    focusArea: 'Hürriyet, Bilim & İnsanlık Sevgisi',
    archetype: 'Aşiyan ve Hürriyet Şiiri Kâşifi',
  },
  Turgut_Uyar: {
    id: 'Turgut_Uyar',
    name: 'Turgut Uyar',
    era: 'İkinci Yeni Şiiri (1950-1980)',
    movement: 'İkinci Yeni / Trajik & Varoluşsal Şiir',
    genres: ['Şiir', 'İnceleme', 'Deneme'],
    focusArea: 'Göğe Bakma Durağı, Şehir Bunalımı & Aşk',
    archetype: 'Göğe Bakan Melankolik Şair',
  },
  Ümit_Yaşar_Oğuzcan: {
    id: 'Ümit_Yaşar_Oğuzcan',
    name: 'Ümit Yaşar Oğuzcan',
    era: 'Cumhuriyet Dönemi Lirik Şiir (1950-1980)',
    movement: 'Lirik & Romantik Şiir',
    genres: ['Şiir', 'Şarkı Sözü', 'Taşlama'],
    focusArea: 'Aşk Acısı, Yalnızlık & Melankoli',
    archetype: 'Lirik Aşk ve Hüzün Şairi',
  },
  Vedat_Türkali: {
    id: 'Vedat_Türkali',
    name: 'Vedat Türkali',
    era: '1960-2000 Toplumcu Gerçekçilik',
    movement: 'Sosyalist Gerçekçi Nehir Roman',
    genres: ['Nehir Roman', 'Senaryo', 'Tiyatro'],
    focusArea: 'Türkiye’nin Siyasi Tarihi & Emekçi Mücadelesi',
    archetype: 'Toplumcu Nehir Roman Kâşifi',
  },
  Yahya_Kemal_Beyatlı: {
    id: 'Yahya_Kemal_Beyatlı',
    name: 'Yahya Kemal Beyatlı',
    era: 'Millî Edebiyat & Saf Şiir (1910-1958)',
    movement: 'Neo-Klasisizm & Saf (Öz) Şiir',
    genres: ['Şiir', 'Tarihi Deneme', 'Hatırat'],
    focusArea: 'Kendi Gök Kubbemiz & Aziz İstanbul',
    archetype: 'Aziz İstanbul ve Aruz Şiiri Tutkunu',
  },
  Yaşar_Kemal: {
    id: 'Yaşar_Kemal',
    name: 'Yaşar Kemal',
    era: 'Cumhuriyet Dönemi Epik Roman (1950-2015)',
    movement: 'Epik & Efsanevi Toplumcu Gerçekçilik',
    genres: ['Roman', 'Röportaj', 'Efsane & Masal'],
    focusArea: 'Çukurova, İnce Memed & Toroslar',
    archetype: 'Toroslar ve Epik Roman Kâşifi',
  },
  Yaşar_Nabi_Nayır: {
    id: 'Yaşar_Nabi_Nayır',
    name: 'Yaşar Nabi Nayır',
    era: 'Yedi Meşaleciler & Varlık Hareketi',
    movement: 'Yedi Meşale & Edebi Yayıncılık',
    genres: ['Şiir', 'Hikâye', 'Dergicilik & Eleştiri'],
    focusArea: 'Edebiyat Dünyasını Birleştirme & Varlık Dergisi',
    archetype: 'Varlık ve Edebiyat Kalesi Kâşifi',
  },
  Yusuf_Atılgan: {
    id: 'Yusuf_Atılgan',
    name: 'Yusuf Atılgan',
    era: '1950-1980 Modernizm & Varoluşçuluk',
    movement: 'Varoluşçuluk & Modernist / Psikolojik Roman',
    genres: ['Roman', 'Öykü', 'Deneme'],
    focusArea: 'Aylak Adam, Anayurt Oteli & Yabancılaşma',
    archetype: 'Aylak ve Varoluşçu Anlatı Kâşifi',
  },
  Ziya_Paşa: {
    id: 'Ziya_Paşa',
    name: 'Ziya Paşa',
    era: 'Tanzimat Edebiyatı (1860-1880)',
    movement: 'Tanzimat Klasisizmi & Hikmetli Şiir',
    genres: ['Şiir', 'Hiciv', 'Hatırat', 'Makale'],
    focusArea: 'Terkib-i Bend & Sosyal Adalet',
    archetype: 'Hikmetli Şiir ve Hiciv Kâşifi',
  },
  Adil_Erdem_Bayazıt: {
    id: 'Adil_Erdem_Bayazıt',
    name: 'Erdem Bayazıt',
    era: '1970-1980 İslami / Destansı Şiir',
    movement: 'Mistik & Destansı / Lirik Şiir',
    genres: ['Şiir', 'Gezi Yazısı', 'Deneme'],
    focusArea: 'Sebeb Ey & Ruhun Dirilişi',
    archetype: 'Sebeb Ey ve Destansı Şiir Yolcusu',
  },
};

// Helper: Normalize artist names or IDs to taxonomy keys
export function findTaxonomyKey(rawNameOrId: string): string | null {
  if (!rawNameOrId) return null;
  const clean = rawNameOrId.trim();

  // Direct match
  if (ARTIST_TAXONOMY[clean]) return clean;

  const normalized = clean
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[çÇ]/g, 'c')
    .replace(/[ğĞ]/g, 'g')
    .replace(/[ıİi]/g, 'i')
    .replace(/[öÖ]/g, 'o')
    .replace(/[şŞ]/g, 's')
    .replace(/[üÜ]/g, 'u')
    .replace(/[^a-z0-9_]/g, '');

  for (const [key, profile] of Object.entries(ARTIST_TAXONOMY)) {
    const keyNorm = key.toLowerCase();
    const nameNorm = profile.name
      .toLowerCase()
      .replace(/\s+/g, '_')
      .replace(/[çÇ]/g, 'c')
      .replace(/[ğĞ]/g, 'g')
      .replace(/[ıİi]/g, 'i')
      .replace(/[öÖ]/g, 'o')
      .replace(/[şŞ]/g, 's')
      .replace(/[üÜ]/g, 'u')
      .replace(/[^a-z0-9_]/g, '');

    if (key === clean || keyNorm === normalized || nameNorm === normalized) {
      return key;
    }

    // Partial contains
    if (normalized.length >= 5 && (keyNorm.includes(normalized) || nameNorm.includes(normalized))) {
      return key;
    }
  }

  // Soft search
  const lower = clean.toLowerCase();
  for (const [key, profile] of Object.entries(ARTIST_TAXONOMY)) {
    if (profile.name.toLowerCase().includes(lower) || lower.includes(profile.name.toLowerCase())) {
      return key;
    }
  }

  return null;
}

// Comprehensive Analyzer Class
export class LiteraryAnalyzer {
  static analyze(userData: {
    userName: string;
    bookViews: any[];
    artistViews: any[];
    collections: any[];
    collectionViews: any[];
    routes: any[];
    routeViews: any[];
    allBooks: any[];
    allArtists: any[];
  }): LiteraryAnalysisResult {
    const {
      userName,
      bookViews,
      artistViews,
      collections,
      collectionViews,
      routes,
      routeViews,
      allBooks,
      allArtists,
    } = userData;

    // Weight score accumulators
    const eraScores: Record<string, number> = {};
    const movementScores: Record<string, number> = {};
    const genreScores: Record<string, number> = {};
    const focusScores: Record<string, number> = {};
    const archetypeScores: Record<string, number> = {};

    const touchedArtistIds = new Set<string>();
    const touchedBookIds = new Set<string>();

    const artistFrequency: Record<string, number> = {};

    // 1. Process Artist Views (Weight: 3.5 per view)
    artistViews.forEach((av) => {
      const art = av.artist;
      if (!art) return;
      touchedArtistIds.add(art.id);
      artistFrequency[art.id] = (artistFrequency[art.id] || 0) + 1;

      const taxKey = findTaxonomyKey(art.id) || findTaxonomyKey(art.name);
      if (taxKey && ARTIST_TAXONOMY[taxKey]) {
        const p = ARTIST_TAXONOMY[taxKey];
        eraScores[p.era] = (eraScores[p.era] || 0) + 3.5;
        movementScores[p.movement] = (movementScores[p.movement] || 0) + 3.5;
        focusScores[p.focusArea] = (focusScores[p.focusArea] || 0) + 3.0;
        archetypeScores[p.archetype] = (archetypeScores[p.archetype] || 0) + 3.5;

        p.genres.forEach((g, idx) => {
          const weight = idx === 0 ? 3.0 : 1.5;
          genreScores[g] = (genreScores[g] || 0) + weight;
        });
      }
    });

    // 2. Process Book Views (Weight: 4.0 per view)
    bookViews.forEach((bv) => {
      const bk = bv.book;
      if (!bk) return;
      touchedBookIds.add(bk.id);

      // Genre from book_type
      const rawType = bk.book_type || 'Roman';
      const parts = rawType.split(/[,/&]/).map((s: string) => s.trim()).filter(Boolean);
      parts.forEach((g: string) => {
        genreScores[g] = (genreScores[g] || 0) + 4.0;
      });

      // From Book's Artist
      if (bk.artist) {
        touchedArtistIds.add(bk.artist.id);
        artistFrequency[bk.artist.id] = (artistFrequency[bk.artist.id] || 0) + 1;

        const taxKey = findTaxonomyKey(bk.artist.id) || findTaxonomyKey(bk.artist.name);
        if (taxKey && ARTIST_TAXONOMY[taxKey]) {
          const p = ARTIST_TAXONOMY[taxKey];
          eraScores[p.era] = (eraScores[p.era] || 0) + 3.0;
          movementScores[p.movement] = (movementScores[p.movement] || 0) + 3.0;
          focusScores[p.focusArea] = (focusScores[p.focusArea] || 0) + 2.5;
          archetypeScores[p.archetype] = (archetypeScores[p.archetype] || 0) + 3.0;
        }
      }
    });

    // 3. Process Created Collections & Collection Views
    const allColls = [
      ...collections.map((c) => ({ coll: c, weight: 3.0 })),
      ...collectionViews.map((cv) => ({ coll: cv.collection, weight: 1.5 })),
    ];

    allColls.forEach(({ coll, weight }) => {
      if (!coll) return;
      if (coll.artists && Array.isArray(coll.artists)) {
        coll.artists.forEach((art: any) => {
          touchedArtistIds.add(art.id);
          const taxKey = findTaxonomyKey(art.id) || findTaxonomyKey(art.name);
          if (taxKey && ARTIST_TAXONOMY[taxKey]) {
            const p = ARTIST_TAXONOMY[taxKey];
            eraScores[p.era] = (eraScores[p.era] || 0) + weight;
            movementScores[p.movement] = (movementScores[p.movement] || 0) + weight;
            focusScores[p.focusArea] = (focusScores[p.focusArea] || 0) + weight;
            archetypeScores[p.archetype] = (archetypeScores[p.archetype] || 0) + weight;
          }
        });
      }
      if (coll.books && Array.isArray(coll.books)) {
        coll.books.forEach((b: any) => {
          touchedBookIds.add(b.id);
          const rawType = b.book_type || 'Roman';
          const parts = rawType.split(/[,/&]/).map((s: string) => s.trim()).filter(Boolean);
          parts.forEach((g: string) => {
            genreScores[g] = (genreScores[g] || 0) + weight;
          });
        });
      }
    });

    // 4. Process Routes and Route Views
    const allRoutesList = [
      ...routes.map((r) => ({ route: r, weight: 3.0 })),
      ...routeViews.map((rv) => ({ route: rv.route, weight: 1.5 })),
    ];

    allRoutesList.forEach(({ route, weight }) => {
      if (!route) return;
      focusScores['İstanbul & Mekân Keşfi'] = (focusScores['İstanbul & Mekân Keşfi'] || 0) + weight * 1.5;
    });

    // Fallback if user has zero interaction: give balanced discovery baseline
    if (Object.keys(genreScores).length === 0) {
      genreScores['Roman'] = 4;
      genreScores['Şiir'] = 4;
      genreScores['Deneme'] = 2;
    }
    if (Object.keys(eraScores).length === 0) {
      eraScores['Cumhuriyet Dönemi & Çağdaş Edebiyat'] = 5;
    }
    if (Object.keys(movementScores).length === 0) {
      movementScores['Modernist & Toplumcu Edebiyat'] = 5;
    }
    if (Object.keys(focusScores).length === 0) {
      focusScores['İstanbul & Çağdaş Kültür'] = 5;
    }

    // Sort and get top winners
    const getTopKey = (obj: Record<string, number>, fallback: string): string => {
      const entries = Object.entries(obj).sort((a, b) => b[1] - a[1]);
      return entries[0] ? entries[0][0] : fallback;
    };

    const favoriteGenre = getTopKey(genreScores, 'Roman');
    const favoriteEra = getTopKey(eraScores, 'Cumhuriyet Dönemi');
    const topMovement = getTopKey(movementScores, 'Toplumcu Gerçekçilik');
    const focusArea = getTopKey(focusScores, 'İstanbul & Boğaziçi Edebiyatı');
    const topArchetype = getTopKey(archetypeScores, '');

    // Compute literary archetype (Title)
    let literaryType = topArchetype;
    if (!literaryType) {
      if (favoriteGenre.includes('Şiir')) {
        literaryType = topMovement.includes('İkinci Yeni') ? 'İkinci Yeni Melankoliği' : 'Lirik Şiir Kâşifi';
      } else if (favoriteGenre.includes('Polisiye') || topMovement.includes('Polisiye')) {
        literaryType = 'Postmodernist Dedektif';
      } else if (favoriteGenre.includes('Deneme') || topMovement.includes('Felsefe')) {
        literaryType = 'Felsefi Deneme Düşünürü';
      } else if (topMovement.includes('Bireyin İç Dünyası') || topMovement.includes('Modernizm')) {
        literaryType = 'Bireyin İç Dünyası Kâşifi';
      } else if (topMovement.includes('Mistik') || topMovement.includes('Metafizik')) {
        literaryType = 'Mistik & Metafizik Düşünür';
      } else if (favoriteEra.includes('Tanzimat')) {
        literaryType = 'Tanzimat Aydınlanmacısı';
      } else if (favoriteEra.includes('Servet-i Fünûn')) {
        literaryType = 'Servet-i Fünûn Esteti';
      } else if (topMovement.includes('Toplumcu') || topMovement.includes('Köy')) {
        literaryType = 'Toplumcu Gerçekçi Sözcü';
      } else {
        literaryType = `${favoriteGenre} Tutkunu Kâşif`;
      }
    }

    // Compute Genre Breakdown Percentage summing cleanly to 100%
    const totalGenreScore = Object.values(genreScores).reduce((a, b) => a + b, 0);
    const sortedGenreEntries = Object.entries(genreScores)
      .map(([genre, score]) => ({
        genre,
        count: Math.round(score),
        percentage: Math.round((score / totalGenreScore) * 100),
      }))
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, 5);

    const sumPercentage = sortedGenreEntries.reduce((acc, curr) => acc + curr.percentage, 0);
    if (sortedGenreEntries.length > 0 && sumPercentage !== 100) {
      sortedGenreEntries[0].percentage += 100 - sumPercentage;
    }

    // Top interacted artists names
    const topArtistEntries = Object.entries(artistFrequency)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([artId]) => {
        const found = allArtists.find((a) => a.id === artId);
        return found ? found.name : artId.replace(/_/g, ' ');
      });

    // Construct tailored AI comment
    let aiComment = '';
    const nameStr = userName || 'Okur';
    const artistHighlight = topArtistEntries.length > 0
      ? `Özellikle ${topArtistEntries.slice(0, 2).join(' ve ')} gibi ustalara gösterdiğin ilgi,`
      : 'Edebi haritada yaptığın derinlemesine keşifler,';

    if (topMovement.includes('İkinci Yeni') || favoriteGenre.includes('Şiir')) {
      aiComment = `Sevgili ${nameStr}, ${artistHighlight} senin imgesel derinliği yüksek, şiirsel ve lirik metinlere karşı özel bir duyarlılığa sahip olduğunu gösteriyor. ${favoriteEra} atmosferinde gezinirken kelimelerin ruhuna dokunuyorsun.`;
    } else if (topMovement.includes('Polisiye') || favoriteGenre.includes('Polisiye')) {
      aiComment = `Sevgili ${nameStr}, ${artistHighlight} edebiyatta gizem, entrika ve zekâ dolu kurgulardan beslendiğini ortaya koyuyor. Tarihi sokakların ve olay örgülerinin izini sürerken tam bir ${literaryType} profili çiziyorsun.`;
    } else if (topMovement.includes('Bireyin İç Dünyası') || topMovement.includes('Postmodernizm')) {
      aiComment = `Sevgili ${nameStr}, ${artistHighlight} insan psikolojisinin derin kıvrımlarına, bilinç akışına ve varoluşsal arayışlara olan tutkunu yansıtıyor. ${favoriteEra} temsilcilerinin ruh tahlilleri senin edebi rehberin olmuş.`;
    } else if (topMovement.includes('Mistik') || topMovement.includes('Metafizik')) {
      aiComment = `Sevgili ${nameStr}, ${artistHighlight} edebiyatın metafizik boyutuna, tasavvufi ve manevi derinliklerine odaklandığını vurguluyor. Düşünce ve ruh dünyasını besleyen yapıtlarla özgün bir edebi kimlik inşa ediyorsun.`;
    } else if (favoriteEra.includes('Tanzimat') || favoriteEra.includes('Servet-i Fünûn')) {
      aiComment = `Sevgili ${nameStr}, ${artistHighlight} Türk edebiyatının klasikleşmiş ve yenileşme dönemi şaheserlerine verdiğin değeri kanıtlıyor. ${favoriteEra} yapıtlarıyla edebiyatımızın köklü mirasını zevkle inceliyorsun.`;
    } else {
      aiComment = `Sevgili ${nameStr}, ${artistHighlight} en çok ${favoriteGenre.toLowerCase()} türünde ve ${favoriteEra} ekseninde şekillenen zengin bir okuma zevkine sahip olduğunu gösteriyor. ${focusArea} odaklı bu yolculuk sana eşsiz bir edebiyat kimliği kazandırıyor.`;
    }

    // Build smart unexplored suggestions (matching favorite movement / era / genre)
    const unexploredSuggestions: LiteraryAnalysisResult['unexploredSuggestions'] = [];

    // Filter unvisited artists
    const unvisitedArtists = allArtists.filter((a) => !touchedArtistIds.has(a.id));
    // Prioritize unvisited artist from matching era or movement
    const matchingArtist = unvisitedArtists.find((a) => {
      const tKey = findTaxonomyKey(a.id) || findTaxonomyKey(a.name);
      if (!tKey || !ARTIST_TAXONOMY[tKey]) return false;
      const p = ARTIST_TAXONOMY[tKey];
      return p.era.includes(favoriteEra) || p.movement.includes(topMovement) || p.genres.includes(favoriteGenre);
    }) || unvisitedArtists[0];

    if (matchingArtist) {
      const mTaxKey = findTaxonomyKey(matchingArtist.id) || findTaxonomyKey(matchingArtist.name);
      const mProfile = mTaxKey ? ARTIST_TAXONOMY[mTaxKey] : null;
      unexploredSuggestions.push({
        id: matchingArtist.id,
        title: matchingArtist.name,
        subtitle: mProfile?.archetype || 'Usta Yazar',
        type: 'artist',
        url: `/sanatci/${matchingArtist.id}`,
        reason: mProfile
          ? `${favoriteEra} ve ${mProfile.movement} çizgisinde henüz keşfetmediğin önemli bir usta kalem.`
          : `${favoriteEra} temsilcilerinden ilgini çekebilecek bir yazar.`,
        image: matchingArtist.image,
      });
    }

    // Filter unvisited books
    const unvisitedBooks = allBooks.filter((b) => !touchedBookIds.has(b.id));
    const matchingBook = unvisitedBooks.find((b) => {
      const bType = b.book_type || '';
      return bType.toLowerCase().includes(favoriteGenre.toLowerCase());
    }) || unvisitedBooks[0];

    if (matchingBook) {
      unexploredSuggestions.push({
        id: matchingBook.id,
        title: matchingBook.name,
        subtitle: `${matchingBook.artist?.name || 'Yazar'} • ${matchingBook.book_type || 'Eser'}`,
        type: 'book',
        url: `/eser/${matchingBook.id}`,
        reason: `${favoriteGenre} türündeki tercihlerine hitap eden, henüz listene almadığın seçkin bir yapıt.`,
        image: matchingBook.image,
      });
    }

    return {
      literaryType,
      favoriteGenre,
      favoriteEra,
      topMovement,
      focusArea,
      genreBreakdown: sortedGenreEntries,
      aiComment,
      unexploredSuggestions,
      dominantTraits: {
        topArtists: topArtistEntries,
        topThemes: [focusArea, topMovement],
      },
    };
  }
}
