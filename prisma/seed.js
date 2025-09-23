const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function seedBadges() {
  const badges = [
    {
      name: 'Yazılımcı',
      description: 'Platformun teknik gelişimine katkıda bulunan yazılım geliştiricisi',
      icon: 'Code',
      color: 'bg-blue-500/15',
      textColor: 'text-blue-500'
    },
    {
      name: 'Tasarımcı',
      description: 'Platform tasarımı ve kullanıcı deneyimine katkıda bulunan tasarımcı',
      icon: 'Palette',
      color: 'bg-pink-500/15',
      textColor: 'text-pink-500'
    },
    {
      name: 'İçerik Editörü',
      description: 'Sanatçı ve eser içeriklerini düzenleyen ve geliştiren katkıcı',
      icon: 'Edit',
      color: 'bg-green-500/15',
      textColor: 'text-green-500'
    },
    {
      name: 'Harita Uzmanı',
      description: 'Coğrafi lokasyonlar ve rotalar konusunda uzman katkıcı',
      icon: 'MapPin',
      color: 'bg-orange-500/15',
      textColor: 'text-orange-500'
    },
    {
      name: 'Topluluk Lideri',
      description: 'Topluluk yönetimi ve etkileşimi konusunda lider rol üstlenen üye',
      icon: 'Users',
      color: 'bg-purple-500/15',
      textColor: 'text-purple-500'
    },
    {
      name: 'Araştırmacı',
      description: 'Edebi tarihe dair derinlemesine araştırma yapan akademik katkıcı',
      icon: 'BookOpen',
      color: 'bg-indigo-500/15',
      textColor: 'text-indigo-500'
    },
    {
      name: 'Beta Tester',
      description: 'Platform geliştirme sürecinde test ve geri bildirim sağlayan katkıcı',
      icon: 'Bug',
      color: 'bg-yellow-500/15',
      textColor: 'text-yellow-500'
    },    {
      name: 'Mentor',
      description: 'Yeni üyelere rehberlik eden deneyimli topluluk üyesi',
      icon: 'GraduationCap',
      color: 'bg-teal-500/15',
      textColor: 'text-teal-500'
    }
  ];

  for (const badge of badges) {
    await prisma.badge.upsert({
      where: { name: badge.name },
      update: badge,
      create: badge
    });
  }

  console.log('Badges seeded successfully!');
}

async function seedArtists() {
  const artists = [
    {
      id: 'nazim-hikmet',
      name: 'Nazım Hikmet',
      image: '/crew/nazim-hikmet.jpg',
      content_tr: 'Türk şair ve oyun yazarı. Modern Türk şiirinin kurucularından biri olarak kabul edilir.',
      content_edb: '1902 yılında Selanik\'te doğdu. İlk şiirlerini 1917\'de yayımladı.',
      isPublished: true,
      views: 156
    },
    {
      id: 'ahmet-hamdi-tanpinar',
      name: 'Ahmet Hamdi Tanpınar',
      image: '/crew/tanpinar.jpg',
      content_tr: 'Türk edebiyatının en önemli romancı, şair ve edebiyat tarihçilerinden biri.',
      content_edb: '1901 yılında İstanbul\'da doğdu. Saatleri Ayarlama Enstitüsü eseriyle tanınır.',
      isPublished: true,
      views: 142
    },
    {
      id: 'yasar-kemal',
      name: 'Yaşar Kemal',
      image: '/crew/yasar-kemal.jpg',
      content_tr: 'Türk edebiyatının en önemli romancılarından biri. İnce Memed serisiyle dünya çapında tanınır.',
      content_edb: '1923 yılında Adana\'nın Hemite köyünde doğdu.',
      isPublished: true,
      views: 189
    },
    {
      id: 'orhan-pamuk',
      name: 'Orhan Pamuk',
      image: '/crew/orhan-pamuk.jpg',
      content_tr: 'Nobel Edebiyat Ödülü sahibi Türk romancı. Benim Adım Kırmızı, Kar gibi eserlerle tanınır.',
      content_edb: '1952 yılında İstanbul\'da doğdu. 2006 yılında Nobel Edebiyat Ödülü aldı.',
      isPublished: true,
      views: 267
    },
    {
      id: 'sait-faik-abasiyanik',
      name: 'Sait Faik Abasıyanık',
      image: '/crew/sait-faik.jpg',
      content_tr: 'Türk edebiyatının en önemli hikayecilerinden biri. Modern Türk hikayeciliğinin ustası.',
      content_edb: '1906 yılında Adapazarı\'nda doğdu. Alemdağ\'da Var Bir Yılan gibi hikayelerle tanınır.',
      isPublished: true,
      views: 134
    },
    {
      id: 'attila-ilhan',
      name: 'Attila İlhan',
      image: '/crew/attila-ilhan.jpg',
      content_tr: 'İkinci Yeni akımının önemli şairlerinden biri. Aynı zamanda roman yazarı ve sinema yönetmeni.',
      content_edb: '1925 yılında Menemen\'de doğdu. Sisler Bulvarı romanıyla da tanınır.',
      isPublished: true,
      views: 98
    }
  ];

  for (const artist of artists) {
    await prisma.artist.upsert({
      where: { id: artist.id },
      update: artist,
      create: artist
    });
  }

  console.log('Artists seeded successfully!');
}

async function seedMarkers() {
  const markers = [
    // Nazım Hikmet Markerları
    {
      title: 'Nazım Hikmet\'in Doğduğu Ev',
      description: 'Nazım Hikmet\'in 1902 yılında dünyaya geldiği ev. Selanik\'te bulunan bu ev, şairin ilk yıllarının geçtiği yerdir.',
      lat: 40.6401,
      lng: 22.9444,
      category: 'LIVING_PLACE',
      artistId: 'nazim-hikmet'
    },
    {
      title: 'Robert Kolej',
      description: 'Nazım Hikmet\'in eğitim aldığı okul. Burada edebiyata olan ilgisi başlamıştır.',
      lat: 41.0844,
      lng: 29.0464,
      category: 'EDUCATION_RECEIVED',
      artistId: 'nazim-hikmet'
    },
    {
      title: 'Nazım Hikmet\'in Moskova Evi',
      description: 'Şairin sürgün yıllarında yaşadığı Moskova\'daki ev. Burada pek çok önemli eserini yazmıştır.',
      lat: 55.7558,
      lng: 37.6176,
      category: 'LIVING_PLACE',
      artistId: 'nazim-hikmet'
    },
    
    // Ahmet Hamdi Tanpınar Markerları
    {
      title: 'Tanpınar\'ın Doğduğu Ev',
      description: 'Ahmet Hamdi Tanpınar\'ın 1901 yılında doğduğu İstanbul\'daki ev.',
      lat: 41.0082,
      lng: 28.9784,
      category: 'LIVING_PLACE',
      artistId: 'ahmet-hamdi-tanpinar'
    },
    {
      title: 'İstanbul Üniversitesi Edebiyat Fakültesi',
      description: 'Tanpınar\'ın hem eğitim aldığı hem de öğretmenlik yaptığı kurum.',
      lat: 41.0100,
      lng: 28.9603,
      category: 'EDUCATION_GIVEN',
      artistId: 'ahmet-hamdi-tanpinar'
    },
    {
      title: 'Tanpınar\'ın Mezarı',
      description: 'Ahmet Hamdi Tanpınar\'ın Karacaahmet Mezarlığı\'ndaki kabri.',
      lat: 40.9897,
      lng: 29.0601,
      category: 'BURIAL_PLACE',
      artistId: 'ahmet-hamdi-tanpinar'
    },
    
    // Yaşar Kemal Markerları
    {
      title: 'Yaşar Kemal\'in Doğduğu Köy',
      description: 'Yaşar Kemal\'in 1923 yılında doğduğu Adana\'nın Hemite köyü.',
      lat: 37.0000,
      lng: 35.3213,
      category: 'LIVING_PLACE',
      artistId: 'yasar-kemal'
    },
    {
      title: 'Cumhuriyet Gazetesi',
      description: 'Yaşar Kemal\'in gazeteci olarak çalıştığı Cumhuriyet Gazetesi\'nin İstanbul ofisi.',
      lat: 41.0370,
      lng: 28.9856,
      category: 'WORKING_PLACE',
      artistId: 'yasar-kemal'
    },
    
    // Orhan Pamuk Markerları
    {
      title: 'Orhan Pamuk\'un Doğduğu Ev',
      description: 'Orhan Pamuk\'un 1952 yılında doğduğu İstanbul\'daki ev.',
      lat: 41.0369,
      lng: 28.9875,
      category: 'LIVING_PLACE',
      artistId: 'orhan-pamuk'
    },
    {
      title: 'İstanbul Teknik Üniversitesi',
      description: 'Orhan Pamuk\'un mimarlık eğitimi aldığı üniversite.',
      lat: 41.1044,
      lng: 29.0233,
      category: 'EDUCATION_RECEIVED',
      artistId: 'orhan-pamuk'
    },
    {
      title: 'Masumiyet Müzesi',
      description: 'Orhan Pamuk\'un romanından esinlenerek kurduğu müze.',
      lat: 41.0301,
      lng: 28.9744,
      category: 'WORKING_PLACE',
      artistId: 'orhan-pamuk'
    },
    
    // Sait Faik Abasıyanık Markerları
    {
      title: 'Sait Faik\'in Doğduğu Ev',
      description: 'Sait Faik Abasıyanık\'ın 1906 yılında doğduğu Adapazarı\'ndaki ev.',
      lat: 40.7818,
      lng: 30.4030,
      category: 'LIVING_PLACE',
      artistId: 'sait-faik-abasiyanik'
    },
    {
      title: 'Burgaz Ada Evi',
      description: 'Sait Faik\'in yaşamının son yıllarını geçirdiği Burgaz Ada\'daki ev.',
      lat: 40.8788,
      lng: 29.0669,
      category: 'LIVING_PLACE',
      artistId: 'sait-faik-abasiyanik'
    },
    {
      title: 'Sait Faik\'in Mezarı',
      description: 'Sait Faik Abasıyanık\'ın Burgaz Ada\'daki kabri.',
      lat: 40.8790,
      lng: 29.0670,
      category: 'BURIAL_PLACE',
      artistId: 'sait-faik-abasiyanik'
    },
    
    // Attila İlhan Markerları
    {
      title: 'Attila İlhan\'ın Doğduğu Ev',
      description: 'Attila İlhan\'ın 1925 yılında doğduğu Menemen\'deki ev.',
      lat: 38.6056,
      lng: 27.0731,
      category: 'LIVING_PLACE',
      artistId: 'attila-ilhan'
    },
    {
      title: 'Ankara Üniversitesi',
      description: 'Attila İlhan\'ın eğitim aldığı Ankara Üniversitesi Dil ve Tarih-Coğrafya Fakültesi.',
      lat: 39.9208,
      lng: 32.8541,
      category: 'EDUCATION_RECEIVED',
      artistId: 'attila-ilhan'
    },
    {
      title: 'Yeni İstanbul Gazetesi',
      description: 'Attila İlhan\'ın gazeteci olarak çalıştığı gazete.',
      lat: 41.0082,
      lng: 28.9784,
      category: 'WORKING_PLACE',
      artistId: 'attila-ilhan'
    },
    
    // Genel Edebiyat Markerları
    {
      title: 'Türk Dil Kurumu',
      description: 'Türk dilinin gelişimi için kurulan önemli kurum. Pek çok yazarın çalıştığı yer.',
      lat: 39.9208,
      lng: 32.8541,
      category: 'WORKING_PLACE'
    },
    {
      title: 'İstanbul Şehir Üniversitesi',
      description: 'Edebiyat ve kültür alanında önemli çalışmaların yapıldığı üniversite.',
      lat: 41.0370,
      lng: 29.0059,
      category: 'EDUCATION_GIVEN'
    },
    {
      title: 'Beyoğlu Kitapçılar Çarşısı',
      description: 'İstanbul\'un en eski kitap alışveriş merkezi. Pek çok yazarın uğrak yeri.',
      lat: 41.0370,
      lng: 28.9785,
      category: 'WORKING_PLACE'
    }
  ];

  for (const marker of markers) {
    await prisma.marker.create({
      data: marker
    });
  }

  console.log('Markers seeded successfully!');
}

async function main() {
  console.log('🌱 Starting seed process...');
  
  try {
    await seedBadges();
    await seedArtists();
    await seedMarkers();
    
    console.log('✅ Seed process completed successfully!');
  } catch (error) {
    console.error('❌ Error during seed process:', error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });