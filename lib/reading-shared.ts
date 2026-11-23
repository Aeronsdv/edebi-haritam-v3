/** Okuma özelliğinin istemci tarafında da kullanılan tipleri ve sabitleri (sunucu içe aktarması yok). */

export const WEEKDAYS_TR = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];

export const MONTHS_TR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

export interface ReadingLogItem {
  id: string;
  bookId: string | null;
  title: string;
  author: string | null;
  image: string | null;
  bookType: string | null;
  pages: number | null;
  rating: number | null;
  note: string | null;
  finishedAt: string;
}

export interface ReadingYear {
  year: number;
  target: number | null;
  logs: ReadingLogItem[];
  stats: {
    count: number;
    percent: number | null;
    pages: number;
    avgRating: number | null;
    months: number[];
    busiestMonth: number | null;
    topAuthor: { name: string; count: number } | null;
    types: Array<{ name: string; count: number }>;
    favorite: ReadingLogItem | null;
    longest: ReadingLogItem | null;
    /** Bugüne kadar okunmuş olması beklenen kitap sayısına göre fark (+ önde, - geride). Yalnızca içinde bulunulan yıl için. */
    pace: number | null;
  };
}
