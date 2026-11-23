# Migration geçmişi: baseline

Eski migration geçmişi sıfırdan kurulamıyordu: bazı tablolar (`Club`, `ClubMember`, topluluk ve
mesajlaşma tabloları vb.) hiçbir migration'da oluşturulmamış, `prisma db push` ile eklenmişti.
Bu yüzden boş bir veritabanında `prisma migrate deploy` ve gölge veritabanı kullanan komutlar
(`migrate dev`, `migrate diff --from-migrations`) `P3006` hatası veriyordu.

Geçmiş, şemanın bugünkü tam hâlini içeren tek bir migration'la değiştirildi:
`00000000000000_baseline`. Eski migration'lar git geçmişinde durur.

## Yeni (boş) veritabanı

```bash
npx prisma migrate deploy
```

Tüm tablolar ve varsayılan API planları (Free, Pro, Kurumsal) oluşturulur.

## Mevcut veritabanı (yerel kopya veya canlı)

Bu işlem veri silmez, ama önce **veritabanının yedeğini alın**.

1. Veritabanı ile şema arasındaki farkı görün:

   ```bash
   npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script > eksikler.sql
   ```

2. `eksikler.sql` boş değilse (ör. yeni eklenen API, okuma hedefi ve site ayarı tabloları),
   içeriğini kontrol edip uygulayın:

   ```bash
   npx prisma db execute --file eksikler.sql --schema prisma/schema.prisma
   ```

   Varsayılan API planları yoksa `00000000000000_baseline/migration.sql` dosyasının sonundaki
   `INSERT OR IGNORE INTO "ApiPlan" …` bölümünü de aynı şekilde çalıştırın.

3. Baseline'ı uygulanmış olarak işaretleyin:

   ```bash
   npx prisma migrate resolve --applied 00000000000000_baseline
   ```

4. Kontrol: `npx prisma migrate status` → "Database schema is up to date!"

Veritabanındaki eski migration kayıtları (`_prisma_migrations`) olduğu gibi kalabilir; Prisma
bunlar için hata vermez.

## Bundan sonra

Şema değişikliklerini `prisma db push` ile değil, migration ile yapın:

```bash
npx prisma migrate dev --name degisikligin-adi
```

Böylece geçmiş yeniden kopmaz.
