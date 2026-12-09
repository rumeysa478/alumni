# 🏛️ Domain-Driven Design (DDD) & Data Architecture Specification
## Mezun Takip Sistemi — Alumni Tracking System (CONNEXT)

[⬅️ Ana Proje Dokümantasyonuna Dön (README.md)](./README.md) | [🎨 Brand Kılavuzu (brand.md)](./brand.md) | [✨ Design Kılavuzu (design.md)](./design.md)

---

## 📌 İçindekiler Tablosu (Table of Contents)

### [BÖLÜM I: Domain-Driven Design (DDD) Stratejik ve Taktiksel Modelleme](#bölüm-i-domain-driven-design-ddd-stratejik-ve-taktiksel-modelleme)
1. [Bounded Context (Identity & Access / User Management)](#1-bounded-context-identity--access--user-management)
   - [1.1. Context Sınırları ve Stratejik Sorumluluk](#11-context-sınırları-ve-stratejik-sorumluluk)
   - [1.2. Alt Alanlar ve Diğer Bounded Context'ler ile İlişkiler (Context Mapping)](#12-alt-alanlar-ve-diğer-bounded-contextler-ile-i̇lişkiler-context-mapping)
   - [1.3. Stratejik Context Map Şeması](#13-stratejik-context-map-şeması)
   - [1.4. Kimlik Doğrulama ve Oturum Yönetim Mimarisi (Authentication & Session Strategy)](#14-kimlik-doğrulama-ve-oturum-yönetim-mimarisi-authentication--session-strategy)
2. [Core Entities & Aggregates (Çekirdek Varlıklar ve Kümeler)](#2-core-entities--aggregates-çekirdek-varlıklar-ve-kümeler)
   - [2.1. `User` Aggregate Root (Kök Varlık Mimarisi)](#21-user-aggregate-root-kök-varlık-mimarisi)
   - [2.2. İlgili Profil Varlıkları (AlumniProfile, StudentProfile, AuthCredential)](#22-i̇lgili-profil-varlıkları)
   - [2.3. Kimlik Yaşam Döngüsü Durum Makinesi (Identity Lifecycle State Machine)](#23-kimlik-yaşam-döngüsü-durum-makinesi-identity-lifecycle-state-machine)
   - [2.4. TypeScript / Node.js Domain Aggregate Root Uygulaması](#24-typescript--nodejs-domain-aggregate-root-uygulaması)
   - [2.5. Prisma Şema Eşlemesi (`prisma/schema.prisma`)](#25-prisma-şema-eşlemesi-prismaschemaprisma)
3. [Value Objects (Değer Nesneleri)](#3-value-objects-değer-nesneleri)
   - [3.1. DDD Değer Nesnesi Prensipleri ve Değişmezlik (Immutability)](#31-ddd-değer-nesnesi-prensipleri-ve-değişmezlik-immutability)
   - [3.2. Temel Değer Nesneleri ve Doğrulama Değişmezleri (Invariants)](#32-temel-değer-nesneleri-ve-doğrulama-değişmezleri-invariants)
     - [`Email` (Kurumsal ve Şahsi E-Posta)](#email-kurumsal-ve-şahsi-e-posta)
     - [`GraduationYear` (Mezuniyet Yılı)](#graduationyear-mezuniyet-yılı)
     - [`StudentId` (Öğrenci Numarası)](#studentid-öğrenci-numarası)
     - [`RoleType` (Sistem Rol Tipi)](#roletype-sistem-rol-tipi)
     - [`VerificationStatus` (Doğrulama Statüsü)](#verificationstatus-doğrulama-statüsü)
     - [Destekleyici Nesneler: `FullName`, `HashedPassword`](#destekleyici-nesneler-fullname-hashedpassword)
   - [3.3. TypeScript Değer Nesneleri Referans Kodu](#33-typescript-değer-nesneleri-referans-kodu)
4. [System Roles & RBAC Matrix (Rol Tabanlı Erişim Kontrolü)](#4-system-roles--rbac-matrix-rol-tabanlı-erişim-kontrolü)
   - [4.1. Sistem Rolleri Sınıflandırması ve Kod Tabanı Uyumu](#41-sistem-rolleri-sınıflandırması-ve-kod-tabanı-uyumu)
   - [4.2. Kapsamlı İzin ve Yetki Matrisi (RBAC Matrix)](#42-kapsamlı-i̇zin-ve-yetki-matrisi-rbac-matrix)
   - [4.3. İş Kuralları, Değişmezler (Invariants) ve Durum Geçişleri](#43-i̇ş-kuralları-değişmezler-invariants-ve-durum-geçişleri)
      - [Öğrenci -> Mezun Terfi Motoru (Student to Alumni Promotion Engine)](#öğrenci---mezun-terfi-motoru-student-to-alumni-promotion-engine)
      - [Yönetici Değişmezleri (Admin Invariants & Safeguards)](#yönetici-değişmezleri-admin-invariants--safeguards)
      - [Mentörlük Uygunluk Değişmezleri (Mentorship Eligibility)](#mentörlük-uygunluk-değişmezleri-mentorship-eligibility)
      - [Askıya Alma ve Güvenlik Yaptırımları (Suspension Invariants)](#askıya-alma-ve-güvenlik-yaptırımları-suspension-invariants)
   - [4.4. TypeScript RBAC ve Kimlik Doğrulama Middleware Katmanı (authenticate & authorizeRoles)](#44-typescript-rbac-ve-kimlik-doğrulama-middleware-katmanı-authenticate--authorizeroles)
     - [Öğrenci -> Mezun Terfi Motoru (Student to Alumni Promotion Engine)](#öğrenci---mezun-terfi-motoru-student-to-alumni-promotion-engine)
     - [Yönetici Değişmezleri (Admin Invariants & Safeguards)](#yönetici-değişmezleri-admin-invariants--safeguards)
     - [Mentörlük Uygunluk Değişmezleri (Mentorship Eligibility)](#mentörlük-uygunluk-değişmezleri-mentorship-eligibility)
     - [Askıya Alma ve Güvenlik Yaptırımları (Suspension Invariants)](#askıya-alma-ve-güvenlik-yaptırımları-suspension-invariants)
5. [Domain Events (Alan Olayları)](#5-domain-events-alan-olayları)
   - [5.1. Olay Odaklı Mimari (EDA) ve Şema Standardı](#51-olay-odaklı-mimari-eda-ve-şema-standardı)
   - [5.2. Kritik Olay Tanımları, Yükleri (Payloads) ve Tetikleyicileri](#52-kritik-olay-tanımları-yükleri-payloads-ve-tetikleyicileri)
     - [`UserRegistered`](#userregistered)
     - [`AlumniStatusVerified`](#alumnistatusverified)
     - [`RoleAssigned`](#roleassigned)
     - [`UserSuspended`](#usersuspended)
     - [`StudentPromotedToAlumni`](#studentpromotedtoalumni)
   - [5.3. TypeScript Event Bus ve Bounded Context'ler Arası Olay Dağıtımı](#53-typescript-event-bus-ve-bounded-contextler-arası-olay-dağıtımı)

---

### [BÖLÜM II: İlişkisel Veritabanı Mimarisi, Şema ve Fiziksel Tasarım](#bölüm-ii-i̇lişkisel-veritabanı-mimarisi-şema-ve-fiziksel-tasarım)
6. [Giriş ve Veri Mimarisi](#6-giriş-ve-veri-mimarisi)
7. [Varlık-İlişki Diyagramı (ERD)](#7-varlık-i̇lişki-diyagramı-erd)
8. [Veri Sözlüğü ve Tablo Tanımları (Data Dictionary - 8 Tablo)](#8-veri-sözlüğü-ve-tablo-tanımları)
9. [Kardinalite, İlişki Kuralları ve Model Mimarisi](#9-kardinalite-i̇lişki-kuralları-ve-model-mimarisi)
10. [Normalizasyon Analizi (1NF, 2NF, 3NF)](#10-normalizasyon-analizi-1nf-2nf-3nf)
11. [İndeksleme ve Performans Stratejisi](#11-i̇ndeksleme-ve-performans-stratejisi)
12. [🌟 The Forgetting Test Sırrı (Docker Named Volumes & Veri Kalıcılığı)](#12--the-forgetting-test-sırrı-veri-kalıcılığı)
13. [PostgreSQL DDL Şema Tanımı (SQL Script)](#13-postgresql-ddl-şema-tanımı-sql-script)
14. [Migration ve Veritabanı Üretim Sistemi (Automated Migrations & Factories)](#14-migration-ve-veritabanı-üretim-sistemi)
15. [Middleware Mimarisi, İstek Günlükleme ve Hata Koruma (Guardians & Logging)](#15-middleware-mimarisi-i̇stek-günlükleme-ve-hata-koruma)

---

# BÖLÜM I: Domain-Driven Design (DDD) Stratejik ve Taktiksel Modelleme

Bu bölüm, **Mezun Takip Sistemi (CONNEXT)** yazılım mimarisini Eric Evans'ın Domain-Driven Design (Alan Odaklı Tasarım) standartlarına uygun olarak modeller. Kimlik Doğrulama, Kullanıcı Yaşam Döngüsü ve Rol Tabanlı Yetkilendirme (RBAC) mekanizmaları stratejik ve taktiksel desenlerle belgelenmiştir.

---

## 1. Bounded Context (Identity & Access / User Management)

### 1.1. Context Sınırları ve Stratejik Sorumluluk

**Identity & Access Management (IAM / User Management) Bounded Context**, platform içerisindeki tüm kimlik doğrulama (authentication), yetkilendirme (authorization), kullanıcı hesabı yaşam döngüsü, rol atamaları, şifre politikaları ve üniversite aidiyet doğrulama (alumni/student status verification) süreçlerinin **tek doğruluk kaynağıdır (Single Source of Truth)**.

#### Bu Bounded Context'in Kapsamı İçindekiler:
- Kullanıcı kaydı (Registration), giriş (Login), oturum ve JWT/Session token yaşam döngüsü.
- Kimlik doğrulama, e-posta aktivasyonu ve üniversite diploması/öğrenci belgesi teyidi.
- Kullanıcı rolü ve izinlerinin (RBAC claims) tutulması, güncellenmesi ve denetlenmesi.
- Temel kullanıcı profil verileri (`User`, `AlumniProfile`, `AuthCredential`).
- Güvenlik ihlallerinde kullanıcıların askıya alınması (`UserSuspended`) ve arşivlenmesi.

#### Bu Bounded Context'in Kapsamı Dışındakiler (Diğer Context'lerin Sorumluluğu):
- İş ilanlarının yayınlanması ve başvuru havuzu yönetimi -> *Career Opportunities Bounded Context*.
- Etkinlik takvimi, biletleme ve katılımcı yoklaması -> *Events & Networking Bounded Context*.
- Mentör-mentee görüşme takvimi ve mentörlük hedefleri -> *Mentorship Matching Bounded Context*.
- Genel duyuruların kategori bazlı dağıtımı -> *Communications / Announcements Context*.

---

### 1.2. Alt Alanlar ve Diğer Bounded Context'ler ile İlişkiler (Context Mapping)

DDD Stratejik Tasarımında alt alanların (Subdomains) ve Bounded Context'ler arası ilişkilerin belirlenmesi sistemin sürdürülebilirliğini sağlar:

```
[Identity & Access (Upstream / OHS / PL)]
         │
         ├─── (ACL) ───────────────> [Alumni Directory Context (Downstream)]
         ├─── (Customer/Supplier) ─> [Career Opportunities Context (Downstream)]
         ├─── (Domain Events) ─────> [Events & Networking Context (Downstream)]
         └─── (Published Language) ─> [Mentorship Context (Downstream)]
```

| İlişkili Bounded Context | Alt Alan Türü (Subdomain) | Entegrasyon Deseni (Relationship Pattern) | Veri ve Süreç Etkileşimi |
| :--- | :--- | :--- | :--- |
| **Identity & Access Context** | **Generic / Core Supporting** | **Upstream (U) — Open Host Service (OHS) & Published Language (PL)** | Kimlik bilgilerini, rollerini ve yetki token'larını downstream context'lere standart sözleşmelerle sunar. |
| **Alumni Directory Context** | **Core Domain** | **Downstream (D) — Anti-Corruption Layer (ACL)** | IAM'den gelen `User` ve `AlumniProfile` modellerini kendi arama, filtreleme ve mezun rozetleme modellerine dönüştürür. |
| **Career & Job Opportunities** | **Core Domain** | **Downstream (D) — Customer / Supplier (C/S)** | Başvuru yapacak veya ilan açacak aktörün `VERIFIED_ALUMNI` ya da `STUDENT` olup olmadığını IAM servisinden doğrular. |
| **Events & Networking Context** | **Supporting Domain** | **Downstream (D) — Event-Driven (Pub/Sub)** | `UserRegistered` ve `UserSuspended` alan olaylarını dinleyerek katılımcı listelerini ve bilet haklarını dinamik günceller. |
| **Mentorship Matching Context** | **Core Domain** | **Downstream (D) — Conformist / Shared Contract** | Mentörlük teklif edebilecek kullanıcıların `VERIFIED_ALUMNI` ya da `FACULTY_MODERATOR` rolü koşulunu doğrulamak için IAM sözleşmesine uyar. |
| **Platform Moderation & Audit** | **Supporting Domain** | **Downstream (D) — Audit Consumer** | Rol değişikliklerini (`RoleAssigned`), şüpheli giriş denemelerini ve hesap askıya almalarını (`UserSuspended`) değişmez denetim kütüğüne (audit trail) kaydeder. |

---

### 1.3. Stratejik Context Map Şeması

```mermaid
flowchart TD
    subgraph IdentityAccessContext["🔐 Identity & Access Bounded Context (Upstream)"]
        IAM_Core["User Aggregate Root<br/>(Identity, Roles, Verification)"]
        IAM_Token["Auth & Token Service<br/>(JWT Claims / RBAC Rules)"]
        IAM_Events["Domain Event Dispatcher<br/>(UserRegistered, AlumniVerified)"]
    end

    subgraph DirectoryContext["🎓 Alumni Directory Bounded Context (Downstream)"]
        Dir_ACL["Anti-Corruption Layer (ACL)"]
        Dir_Profile["Public Alumni Directory & Network"]
    end

    subgraph CareerContext["💼 Career Opportunities Bounded Context (Downstream)"]
        Job_Postings["Job Postings & Applications"]
        Job_Policy["Eligibility Guard (Verified Role Check)"]
    end

    subgraph EventsContext["📅 Events & Networking Bounded Context (Downstream)"]
        Evt_Attendee["Event Attendees & Registrations"]
    end

    subgraph MentorshipContext["🤝 Mentorship Matching Bounded Context (Downstream)"]
        Mnt_Pairs["Mentor - Mentee Relations"]
        Mnt_Rule["Role Invariant: Alumni Only Mentor"]
    end

    IAM_Core -->|Provides Claims & Identity| IAM_Token
    IAM_Token -->|Open Host Service / REST| Dir_ACL
    Dir_ACL --> Dir_Profile

    IAM_Token -->|Verify Poster & Applicant Roles| Job_Policy
    Job_Policy --> Job_Postings

    IAM_Events -->|Event: UserSuspended / UserRegistered| Evt_Attendee
    IAM_Token -->|Verify Mentor Invariant| Mnt_Rule
    Mnt_Rule --> Mnt_Pairs
```

---

### 1.4. Kimlik Doğrulama ve Oturum Yönetim Mimarisi (Authentication & Session Strategy)

CONNEXT platformunda kimlik doğrulama, modern web ve mobil istemcilerin gereksinimlerini karşılayacak biçimde **Stateless JWT (JSON Web Token)** ve **Güvenli HTTP-Only Cookie** çift katmanlı oturum stratejisiyle tasarlanmıştır.

#### 1. Oturum Belirteci Mimarisi (JWT Token Claims):
- **İmzalama Algoritması:** HMAC-SHA256 (`HS256`)
- **İçerilen Haklar (Claims):**
  - `userId`: Kullanıcının tekil sayısal/UUID kimliği (`sub`)
  - `email`: Kullanıcının doğrulanmış e-posta adresi
  - `role`: Kullanıcının anlık sistem rolü (`STUDENT`, `ALUMNI`, `ADMIN`)
  - `fullName`: Arayüz render optimizasyonu için ad ve soyad
- **Geçerlilik Süresi:**
  - Standart Oturum: **24 saat** (`24h`)
  - "Beni Hatırla" (Remember Me) Seçili Oturum: **30 gün** (`30d`)

#### 2. Çerez Güvenlik Politikası (Cookie Security Invariants):
- **Çerez Adı:** `connext_token`
- **`httpOnly: true`:** Tarayıcı tarafındaki JavaScript betiklerinin (XSS açıklarının) oturum belirtecine doğrudan erişmesini ve çalmasını engeller.
- **`sameSite: 'lax'`:** Siteler arası istek sahteciliği (CSRF) saldırılarına karşı doğal koruma sağlar.
- **`secure: process.env.NODE_ENV === 'production'`:** Üretim ortamında oturum çerezi yalnızca TLS/HTTPS şifreli kanallar üzerinden iletilir.

#### 3. Oturum Yaşam Döngüsü ve Rota Koruma Akışı:
```mermaid
sequenceDiagram
    autonumber
    actor Client as Tarayıcı / İstemci
    participant Direct as Direct / Auth Route
    participant Guard as Auth Guard Middleware
    participant Controller as Auth Controller
    participant UserAgg as User Aggregate / Model

    Client->>Direct: POST /api/auth/login (email, password, rememberMe)
    Direct->>Controller: login(req, res)
    Controller->>UserAgg: getByEmail(email)
    UserAgg-->>Controller: User Entity (passwordHash)
    Controller->>Controller: bcrypt.compare(password, hash)
    alt Şifre veya E-posta Geçersiz
        Controller-->>Client: 401 Unauthorized ("E-posta veya şifre hatalı.")
    else Kimlik Doğrulandı
        Controller->>Controller: generateAuthToken({ userId, email, role, fullName }, rememberMe)
        Controller->>Client: 200 OK + Set-Cookie (connext_token) + JSON { user, token }
    end

    Note over Client, Guard: Korumalı Rota İsteği (Örn: GET /api/auth/me)
    Client->>Guard: GET /api/auth/me (Cookie: connext_token)
    Guard->>Guard: verifyAuthToken() -> req.user = payload
    Guard->>Controller: me(req, res)
    Controller-->>Client: 200 OK { user: sanitizedProfile }

    Note over Client, Controller: Oturum Sonlandırma (Logout)
    Client->>Controller: POST /api/auth/logout (veya GET /logout)
    Controller->>Client: res.clearCookie('connext_token') -> 200 OK / 302 Redirect (/login)
```

#### 4. Kullanıcı Numaralandırma Saldırılarına Karşı Koruma (Anti-Enumeration Safeguard):
- Giriş (`POST /api/auth/login`) uç noktasında e-posta veritabanında bulunamadığında veya girilen şifre uyuşmadığında her iki durumda da dış dünyaya farksız genel hata döner:
  - **HTTP Durum Kodu:** `401 Unauthorized`
  - **Hata Mesajı:** `"E-posta veya şifre hatalı."`
- Bu kural, kötü niyetli aktörlerin sistemde hangi e-postaların kayıtlı olduğunu tespit etmesini (user enumeration / brute-force sniffing) engeller.

---

## 2. Core Entities & Aggregates (Çekirdek Varlıklar ve Kümeler)

### 2.1. `User` Aggregate Root (Kök Varlık Mimarisi)

Domain-Driven Design felsefesinde **Aggregate**, verinin işlem tutarlılığı sınırını (transactional boundary) belirler. **Aggregate Root (Kök Varlık)** ise küme içerisindeki tüm varlıklara dış dünyadan erişimin üzerinden sağlandığı yegane kapıdır. Dış bağlamlar veya servisler, küme içindeki varlıkların alanlarını doğrudan güncelleyemez; tüm mutasyonlar `User` kök varlığı üzerindeki domain metotları aracılığıyla gerçekleştirilir.

#### Aggregate Sınırları ve Değişmezleri (Invariants):
1. **Tekil Kimlik (Identity):** Her kullanıcı kümesi benzersiz bir `UserId` (UUID veya ilişkisel Serial ID) ile tanımlanır.
2. **E-Posta Benzersizliği:** Aynı e-posta adresiyle sistemde birden fazla aktif kullanıcı bulunamaz.
3. **Kapsüllenmiş Şifre Güvenliği:** Ham şifreler (plain text) kök varlık içerisinde asla saklanmaz; yalnızca doğrulanmış `HashedPassword` değer nesnesi tutulur.
4. **Doğrulama Ön Koşulu:** Doğrulanmamış (`UNVERIFIED_PENDING`) kullanıcılar sisteme ilan veremez, mentör olamaz ve başvuruda bulunamaz.
5. **İki Taraflı Kapsülleme:** Mezuniyet profili (`AlumniProfile`) doğrudan veritabanında güncellenemez; `User.linkAlumniProfile()` veya `User.updateAlumniDetails()` metotları üzerinden küme denetiminde yönetilir.

---

### 2.2. İlgili Profil Varlıkları

`Identity & Access` Bounded Context içerisinde `User` kök varlığına sıkı sıkıya bağlı yardımcı varlıklar:

1. **`AlumniProfile` (Varlık / Entity):**
   - `id`: Benzersiz profil kimliği.
   - `userId`: Bağlı olduğu `User` kök varlığının yabancı anahtarı (1:1 ilişki).
   - `currentCompany`, `currentTitle`, `city`, `country`, `bio`, `linkedinUrl`, `githubUrl`, `resumeUrl`.
   - *Kural:* Yalnızca kullanıcının rolü `ALUMNI` / `VERIFIED_ALUMNI` olduğunda aktifleşir ve düzenlenebilir.
2. **`StudentProfile` (Varlık / Mantıksal Alt Varlık):**
   - `studentId`: Üniversite öğrenci numarası (`StudentId` değer nesnesi).
   - `department`: Kayıtlı olduğu akademik bölüm.
   - `expectedGraduationYear`: Beklenen mezuniyet yılı (`GraduationYear` değer nesnesi).
   - *Kural:* Kullanıcı mezuniyete terfi ettiğinde arşivlenir ve yerini `AlumniProfile`'a bırakır.
3. **`AuthCredential` (Güvenlik Varlığı / Değer Nesnesi Kümesi):**
   - `passwordHash`: Bcrypt formatında özetlenmiş şifre.
   - `failedLoginAttempts`: Arka arkaya hatalı giriş sayısı (brute-force koruması).
   - `lockedUntil`: Geçici hesap kilitleme süresi.
   - `lastLoginAt`: Son başarılı giriş zaman damgası.

---

### 2.3. Kimlik Yaşam Döngüsü Durum Makinesi (Identity Lifecycle State Machine)

Kullanıcının sistemdeki tüm yaşamı, katı iş kuralları ile korunan sonlu durum makinesi (Finite State Machine) üzerinden ilerler:

```mermaid
stateDiagram-v2
    [*] --> UNVERIFIED_PENDING: Kayıt Olma (UserRegistered)
    
    UNVERIFIED_PENDING --> ACTIVE_STUDENT: Öğrenci Belgesi / E-posta Doğrulandı
    UNVERIFIED_PENDING --> VERIFIED_ALUMNI: Mezuniyet Belgesi / e-Devlet Onaylandı
    UNVERIFIED_PENDING --> REJECTED: Geçersiz Belge / Ret

    ACTIVE_STUDENT --> GRADUATION_PENDING: Mezuniyet Yılı Geldi / Başvuru Yapıldı
    GRADUATION_PENDING --> VERIFIED_ALUMNI: Mezuniyet Onaylandı (Promoted)
    
    VERIFIED_ALUMNI --> FACULTY_MODERATOR: Akademik Görevlendirme (Admin Role Assignment)
    VERIFIED_ALUMNI --> ADMIN: Sistem Yöneticisi Ataması

    ACTIVE_STUDENT --> SUSPENDED: Kural İhlali / Disiplin Cezası
    VERIFIED_ALUMNI --> SUSPENDED: Kural İhlali / Spam / Güvenlik
    
    SUSPENDED --> ACTIVE_STUDENT: Ceza Bitti / İtiraz Kabul Edildi
    SUSPENDED --> VERIFIED_ALUMNI: Ceza Bitti / İtiraz Kabul Edildi
    
    ACTIVE_STUDENT --> DEACTIVATED_ARCHIVED: Hesap Silme Talebi (KVKK/GDPR)
    VERIFIED_ALUMNI --> DEACTIVATED_ARCHIVED: Hesap Silme Talebi (KVKK/GDPR)
    SUSPENDED --> DEACTIVATED_ARCHIVED: Kalıcı Hesap Feshi
```

#### Durum Geçişleri Tablosu:

| Başlangıç Durumu | Tetikleyici Olay / Eylem | Hedef Durum | Gerekli Koşul ve Doğrulama (Invariants) |
| :--- | :--- | :--- | :--- |
| `[*]` | `User.register()` | `UNVERIFIED_PENDING` | Geçerli e-posta formatı, şifre güvenlik kuralı ve temel kimlik alanları. |
| `UNVERIFIED_PENDING` | `User.verifyAcademicStatus()` | `ACTIVE_STUDENT` | `@ogr.iu.edu.tr` uzantılı e-posta veya geçerli öğrenci işleri API doğrulaması. |
| `UNVERIFIED_PENDING` | `User.verifyAcademicStatus()` | `VERIFIED_ALUMNI` | Üniversite mezuniyet kütüğü, YÖKSİS/e-Devlet mezuniyet barkodu veya yönetici onayı. |
| `ACTIVE_STUDENT` | `User.promoteStudentToAlumni()` | `VERIFIED_ALUMNI` | `graduation_year` tamamlanmış olmalı; öğrenci kimliği arşive alınır, mezun profili üretilir. |
| `ACTIVE_STUDENT` / `VERIFIED_ALUMNI` | `User.suspend()` | `SUSPENDED` | Yönetici gerekçesi (`SuspensionReason`). Tüm aktif JWT/oturumlar iptal edilir. |
| `SUSPENDED` | `User.reinstate()` | Önceki Aktif Durum | Yetkili yöneticinin itirazı onaylaması ve hesabı tekrar aktifleştirmesi. |
| Herhangi Bir Durum | `User.deactivate()` | `DEACTIVATED_ARCHIVED` | Kullanıcının kendi rızasıyla hesabı kapatması; kişisel veriler anonimleştirilir. |

---

### 2.4. TypeScript / Node.js Domain Aggregate Root Uygulaması

Aşağıdaki sınıf, `User` Aggregate Root'unun TypeScript domain katmanındaki nesne yönelimli ve kural korumalı referans implementasyonudur:

```typescript
// src/domain/identity/UserAggregateRoot.ts

import { Email } from './value-objects/Email';
import { GraduationYear } from './value-objects/GraduationYear';
import { StudentId } from './value-objects/StudentId';
import { RoleType } from './value-objects/RoleType';
import { VerificationStatus } from './value-objects/VerificationStatus';
import { DomainEvent } from '../events/DomainEvent';
import { UserRegisteredEvent } from '../events/UserRegisteredEvent';
import { AlumniStatusVerifiedEvent } from '../events/AlumniStatusVerifiedEvent';
import { RoleAssignedEvent } from '../events/RoleAssignedEvent';
import { UserSuspendedEvent } from '../events/UserSuspendedEvent';

export interface UserProps {
  id: number;
  email: Email;
  passwordHash: string;
  firstName: string;
  lastName: string;
  role: RoleType;
  department?: string;
  studentId?: StudentId;
  graduationYear?: GraduationYear;
  verificationStatus: VerificationStatus;
  isActive: boolean;
  createdAt: Date;
  updatedAt?: Date;
}

export class UserAggregateRoot {
  private readonly _id: number;
  private _email: Email;
  private _passwordHash: string;
  private _firstName: string;
  private _lastName: string;
  private _role: RoleType;
  private _department?: string;
  private _studentId?: StudentId;
  private _graduationYear?: GraduationYear;
  private _verificationStatus: VerificationStatus;
  private _isActive: boolean;
  private readonly _createdAt: Date;
  private _updatedAt?: Date;

  // Domain Events kuyruğu (Aggregate dışına yayılacak olaylar)
  private _domainEvents: DomainEvent[] = [];

  private constructor(props: UserProps) {
    this._id = props.id;
    this._email = props.email;
    this._passwordHash = props.passwordHash;
    this._firstName = props.firstName;
    this._lastName = props.lastName;
    this._role = props.role;
    this._department = props.department;
    this._studentId = props.studentId;
    this._graduationYear = props.graduationYear;
    this._verificationStatus = props.verificationStatus;
    this._isActive = props.isActive;
    this._createdAt = props.createdAt;
    this._updatedAt = props.updatedAt;
  }

  // Fabrika Metodu: Yeni Kullanıcı Oluşturma (Registration Factory)
  public static create(
    id: number,
    email: Email,
    passwordHash: string,
    firstName: string,
    lastName: string,
    role: RoleType,
    department?: string,
    graduationYear?: GraduationYear,
    studentId?: StudentId
  ): UserAggregateRoot {
    const isStudent = role.isStudent();
    const isAlumni = role.isAlumni();

    // Domain Invariant: Öğrenci için beklenen mezuniyet yılı ve öğrenci no gereklidir
    if (isStudent && !graduationYear) {
      throw new Error('Domain Invariant Violation: Öğrenci kaydı için beklenen mezuniyet yılı zorunludur.');
    }

    const initialStatus = VerificationStatus.pending();

    const user = new UserAggregateRoot({
      id,
      email,
      passwordHash,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      role,
      department: department?.trim(),
      studentId,
      graduationYear,
      verificationStatus: initialStatus,
      isActive: true,
      createdAt: new Date()
    });

    // Domain Event Ekleme: UserRegistered
    user.addDomainEvent(new UserRegisteredEvent({
      userId: user._id,
      email: user._email.value,
      role: user._role.value,
      firstName: user._firstName,
      lastName: user._lastName,
      department: user._department,
      graduationYear: user._graduationYear?.value,
      occurredOn: new Date()
    }));

    return user;
  }

  // İş Mantığı: Mezuniyet Doğrulama (Alumni Verification)
  public verifyAlumniStatus(verifiedByAdminId: number, diplomaNumber?: string): void {
    if (this._role.isStudent()) {
      throw new Error('Domain Invariant Violation: Öğrenci rolündeki kullanıcı doğrudan mezun onaylanamaz. Önce terfi ettirilmelidir.');
    }

    this._verificationStatus = VerificationStatus.verified();
    this._updatedAt = new Date();

    this.addDomainEvent(new AlumniStatusVerifiedEvent({
      userId: this._id,
      verifiedByAdminId,
      diplomaNumber,
      verifiedAt: this._updatedAt
    }));
  }

  // İş Mantığı: Öğrencinin Mezuniyete Terfisi (Student to Alumni Promotion)
  public promoteStudentToAlumni(graduationYear: GraduationYear, verifiedByAdminId: number): void {
    if (!this._role.isStudent()) {
      throw new Error('Yalnızca öğrenci statüsündeki kullanıcılar mezuniyete terfi edebilir.');
    }

    this._role = RoleType.alumni();
    this._graduationYear = graduationYear;
    this._verificationStatus = VerificationStatus.verified();
    this._updatedAt = new Date();

    this.addDomainEvent(new RoleAssignedEvent({
      userId: this._id,
      previousRole: 'STUDENT',
      newRole: 'ALUMNI',
      assignedBy: verifiedByAdminId,
      reason: 'Öğrencinin mezuniyet süreci başarıyla tamamlandı ve mezuniyet kütüğüne aktarıldı.',
      occurredOn: this._updatedAt
    }));
  }

  // İş Mantığı: Rol Atama / Değiştirme
  public assignRole(newRole: RoleType, assignedByAdminId: number, reason: string): void {
    if (this._role.equals(newRole)) return;

    const previousRole = this._role.value;
    this._role = newRole;
    this._updatedAt = new Date();

    this.addDomainEvent(new RoleAssignedEvent({
      userId: this._id,
      previousRole,
      newRole: newRole.value,
      assignedBy: assignedByAdminId,
      reason,
      occurredOn: this._updatedAt
    }));
  }

  // İş Mantığı: Hesabı Askıya Alma (Suspension)
  public suspend(reason: string, adminId: number): void {
    if (this._role.isAdmin()) {
      throw new Error('Domain Safeguard: Sistem yöneticisi (ADMIN) hesabı bu arayüzden doğrudan askıya alınamaz.');
    }

    this._isActive = false;
    this._verificationStatus = VerificationStatus.suspended();
    this._updatedAt = new Date();

    this.addDomainEvent(new UserSuspendedEvent({
      userId: this._id,
      suspendedBy: adminId,
      reason,
      suspendedAt: this._updatedAt
    }));
  }

  // Domain Getters
  public get id(): number { return this._id; }
  public get email(): Email { return this._email; }
  public get fullName(): string { return `${this._firstName} ${this._lastName}`; }
  public get role(): RoleType { return this._role; }
  public get verificationStatus(): VerificationStatus { return this._verificationStatus; }
  public get isActive(): boolean { return this._isActive; }
  public get graduationYear(): GraduationYear | undefined { return this._graduationYear; }

  // Domain Events Yönetimi
  public get domainEvents(): DomainEvent[] { return [...this._domainEvents]; }
  public clearDomainEvents(): void { this._domainEvents = []; }
  protected addDomainEvent(event: DomainEvent): void { this._domainEvents.push(event); }
}
```

---

### 2.5. Prisma Şema Eşlemesi (`prisma/schema.prisma`)

Aşağıdaki Prisma şeması, PostgreSQL veritabanımız ile Domain-Driven Design `User` Aggregate Root ve ilişkili varlıkları arasındaki tipi güvenli (type-safe) eşlemeyi sağlar:

```prisma
// prisma/schema.prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

/// Sistem Yetki Rolleri (Database Enum)
enum Role {
  STUDENT
  ALUMNI
  ADMIN
}

/// Üniversite Onay Durumu (Verification Status)
enum VerificationStatus {
  VERIFIED
  PENDING_VERIFICATION
  REJECTED
}

/// Kullanıcı Kök Varlığı (User Aggregate Root)
model User {
  id                 Int                @id @default(autoincrement())
  email              String             @unique @db.VarChar(255)
  passwordHash       String             @map("password_hash") @db.VarChar(255)
  firstName          String             @map("first_name") @db.VarChar(100)
  lastName           String             @map("last_name") @db.VarChar(100)
  fullName           String?            @map("full_name") @db.VarChar(200)
  role               Role               @default(ALUMNI)
  department         String?            @db.VarChar(150)
  graduationYear     Int?               @map("graduation_year")
  studentNumber      String?            @map("student_number") @db.VarChar(50)
  
  // Doğrulama Durumu (Kullanıcılar doğrudan aktif olarak kaydolur, belge doğrulaması ilerleyen fazda ele alınacaktır)
  verificationStatus VerificationStatus @default(VERIFIED) @map("verification_status")
  isVerified         Boolean            @default(true) @map("is_verified")
  verifiedAt         DateTime?          @map("verified_at") @db.Timestamptz
  verifiedByAdminId  Int?               @map("verified_by_admin_id")
  
  // KVKK Onay Takibi (Domain Invariant)
  kvkkAccepted       Boolean            @default(false) @map("kvkk_accepted")
  kvkkAcceptedAt     DateTime?          @map("kvkk_accepted_at") @db.Timestamptz

  // İletişim & Profil Bağlantıları
  linkedinUrl        String?            @map("linkedin_url") @db.VarChar(255)
  isActive           Boolean            @default(true) @map("is_active")
  createdAt          DateTime           @default(now()) @map("created_at") @db.Timestamptz
  updatedAt          DateTime           @default(now()) @updatedAt @map("updated_at") @db.Timestamptz

  // 1:1 İlişki: Mezun Profili
  profile            AlumniProfile?

  // 1:N İlişkiler: İlanlar, Etkinlikler, Başvurular
  postedJobs         JobPosting[]       @relation("UserPostedJobs")
  applications       Application[]      @relation("UserApplications")
  organizedEvents    Event[]            @relation("UserOrganizedEvents")
  eventAttendances   EventAttendee[]    @relation("UserEventAttendances")
  
  // 1:N Self-referential: Mentörlük İlişkileri
  mentoringSessions  Mentorship[]       @relation("MentorUser")
  menteeSessions     Mentorship[]       @relation("MenteeUser")

  @@index([email], name: "idx_users_email")
  @@index([role], name: "idx_users_role")
  @@index([department], name: "idx_users_department")
  @@index([graduationYear], name: "idx_users_graduation_year")
  @@index([verificationStatus], name: "idx_users_verification_status")
  @@map("users")
}

/// Mezun Profili Varlığı (1:1 with User)
model AlumniProfile {
  id              Int       @id @default(autoincrement())
  userId          Int       @unique @map("user_id")
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  currentCompany  String?   @map("current_company") @db.VarChar(150)
  currentPosition String?   @map("current_position") @db.VarChar(150)
  currentTitle    String?   @map("current_title") @db.VarChar(150)
  city            String?   @db.VarChar(100)
  country         String?   @default("Türkiye") @db.VarChar(100)
  bio             String?   @db.Text
  linkedinUrl     String?   @map("linkedin_url") @db.VarChar(255)
  githubUrl       String?   @map("github_url") @db.VarChar(255)
  phone           String?   @db.VarChar(30)
  resumeUrl       String?   @map("resume_url") @db.VarChar(255)
  createdAt       DateTime  @default(now()) @map("created_at") @db.Timestamptz
  updatedAt       DateTime  @default(now()) @updatedAt @map("updated_at") @db.Timestamptz

  @@map("alumni_profiles")
}
```

---

## 3. Value Objects (Değer Nesneleri)

### 3.1. DDD Değer Nesnesi Prensipleri ve Değişmezlik (Immutability)

Domain-Driven Design yaklaşımında **Value Object (Değer Nesnesi)**, kavramsal bir kimliği (Identity) olmayan, yalnızca taşıdığı niteliklerin değerleri ile tanımlanan nesnedir.

#### Temel Nitelikler:
1. **Değişmezlik (Immutability):** Değer nesnesi bir kez oluşturulduktan sonra iç durumu asla mutasyona uğratılamaz (`readonly`). Herhangi bir değişiklik ihtiyacında yeni bir değer nesnesi örneği üretilir.
2. **Değer Eşitliği (Structural Equality):** İki nesne bellek adresleri veya kimlikleri üzerinden değil, tüm alanlarının değer eşitliği (`equals()`) üzerinden denk sayılır.
3. **Kendi Kendini Doğrulama (Self-Validation):** Değer nesnesi geçersiz bir durumda var olamaz. Oluşturucu (constructor) fonksiyonunda iş kurallarını denetler, kural ihlalinde domain hatası fırlatır.
4. **Yan Etkisiz Metotlar (Side-Effect Free Functions):** Değer nesnesi üzerindeki hesaplamalar ve sorgular dış durumu değiştirmez, yeni bir değer döner.

---

### 3.2. Temel Değer Nesneleri ve Doğrulama Değişmezleri (Invariants)

#### `Email` (Kurumsal ve Şahsi E-Posta)
- **Doğrulama Değişmezi (Invariant):** RFC 5322 standartlarına uygun e-posta formatı.
- **Alan Kuralı:** `@ogr.iu.edu.tr` uzantısı otomatik olarak `STUDENT` adaylığı oluşturur; `@alumni.iu.edu.tr` veya `@iu.edu.tr` uzantısı `ALUMNI` / `FACULTY` önceliği sağlar. Şahsi e-postalar (gmail, hotmail vb.) geçerli kabul edilir ancak e-Devlet veya idari mezuniyet onayı gerektirir.
- **Normalizasyon:** Boşluklar kırpılır, küçük harfe (`toLowerCase()`) dönüştürülerek saklanır.

#### `GraduationYear` (Mezuniyet Yılı)
- **Doğrulama Değişmezi:** $1950 \le \text{graduation\_year} \le (\text{Mevcut Yıl} + 7)$
- **İş Mantığı:**
  - `isHistorical()`: Geçmiş yıllarda gerçekleşmiş mezuniyet.
  - `isProspective()`: Henüz gerçekleşmemiş, geleceğe yönelik beklenen mezuniyet yılı.
  - `hasGraduated()`: Kullanıcının mezun olup olmadığını referans yıla göre sorgular.

#### `StudentId` (Öğrenci Numarası)
- **Doğrulama Değişmezi:** 9 ile 12 basamaklı numerik dizilim (`/^[0-9]{9,12}$/`).
- **İş Mantığı:** Fakülte ve giriş yılı prefiksini ayrıştırabilir. Boş bırakılamaz.

#### `RoleType` (Sistem Rol Tipi)
- **Doğrulama Değişmezi:** Tanımlı sistem rollerinden (`ADMIN`, `VERIFIED_ALUMNI`, `STUDENT`, `FACULTY_MODERATOR`, `UNVERIFIED_USER`) birine ait olmalıdır.
- **İş Mantığı:** Rol bazlı yetki sorguları (`canPostJob()`, `canMentor()`, `canApply()`).

#### `VerificationStatus` (Doğrulama Statüsü)
- **Doğrulama Değişmezi:** `VERIFIED`, `PENDING_VERIFICATION`, `REJECTED` durumlarından birini alır. Mevcut fazda kullanıcı kayıtları doğrudan aktif ve doğrulanmış (`VERIFIED`) olarak açılır; harici belge doğrulama süreçleri sonraki fazda entegre edilecektir.
- **İş Mantığı:** `isVerified()` doğrulanmış tam erişim yetkisi verir.

#### `KvkkConsent` (KVKK Açık Rıza ve Aydınlatma Onayı)
- **Doğrulama Değişmezi:** Katı bir domain değişmezi (strict domain invariant) olarak `kvkkAccepted === true` olmak zorundadır. Onay zaman damgası (`kvkkAcceptedAt`) zorunludur.

> [!NOTE]
> **Belge Doğrulama Fazı:** e-Devlet ve resmi belge doğrulama mekanizmaları (YÖK barkod sorgulama / onay iş akışları) mimaride sonraki fazda ele alınacak şekilde planlanmış olup, kullanıcılar ilk aşamada doğrudan aktif hesap olarak kaydedilmektedir.

---

### 3.3. TypeScript Değer Nesneleri Referans Kodu

```typescript
// src/domain/identity/value-objects/Email.ts
export class Email {
  private static readonly REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  public readonly value: string;

  constructor(value: string) {
    if (!value || typeof value !== 'string') {
      throw new Error('E-posta adresi boş bırakılamaz.');
    }
    const normalized = value.trim().toLowerCase();
    if (!Email.REGEX.test(normalized)) {
      throw new Error(`Geçersiz e-posta formatı: "${value}"`);
    }
    this.value = normalized;
  }

  public isAcademicDomain(): boolean {
    return this.value.endsWith('.edu.tr') || this.value.endsWith('.edu');
  }

  public isStudentDomain(): boolean {
    return this.value.includes('ogr.') || this.value.endsWith('@ogr.iu.edu.tr');
  }

  public equals(other: Email): boolean {
    return other instanceof Email && this.value === other.value;
  }
}

// src/domain/identity/value-objects/GraduationYear.ts
export class GraduationYear {
  public static readonly MIN_YEAR = 1950;
  public static readonly MAX_FORWARD_YEARS = 7;
  public readonly value: number;

  constructor(value: number) {
    const currentYear = new Date().getFullYear();
    const maxYear = currentYear + GraduationYear.MAX_FORWARD_YEARS;

    if (!Number.isInteger(value)) {
      throw new Error('Mezuniyet yılı bir tam sayı olmalıdır.');
    }
    if (value < GraduationYear.MIN_YEAR || value > maxYear) {
      throw new Error(`Mezuniyet yılı ${GraduationYear.MIN_YEAR} ile ${maxYear} arasında olmalıdır.`);
    }
    this.value = value;
  }

  public isHistorical(): boolean {
    return this.value <= new Date().getFullYear();
  }

  public isProspective(): boolean {
    return this.value > new Date().getFullYear();
  }

  public equals(other: GraduationYear): boolean {
    return other instanceof GraduationYear && this.value === other.value;
  }
}

// src/domain/identity/value-objects/StudentId.ts
export class StudentId {
  private static readonly REGEX = /^[0-9]{9,12}$/;
  public readonly value: string;

  constructor(value: string) {
    const trimmed = String(value || '').trim();
    if (!StudentId.REGEX.test(trimmed)) {
      throw new Error('Öğrenci numarası 9-12 haneli rakamlardan oluşmalıdır.');
    }
    this.value = trimmed;
  }

  public getEnrollmentYear(): number {
    // İlk iki hane kayıt yılını temsil eder (örn: 13 -> 2013)
    const prefix = parseInt(this.value.substring(0, 2), 10);
    return prefix > 50 ? 1900 + prefix : 2000 + prefix;
  }

  public equals(other: StudentId): boolean {
    return other instanceof StudentId && this.value === other.value;
  }
}

// src/domain/identity/value-objects/RoleType.ts
export type RawRoleType = 'STUDENT' | 'ALUMNI' | 'ADMIN' | 'FACULTY_MODERATOR' | 'UNVERIFIED_USER';

export class RoleType {
  private static readonly VALID_ROLES: RawRoleType[] = [
    'STUDENT', 'ALUMNI', 'ADMIN', 'FACULTY_MODERATOR', 'UNVERIFIED_USER'
  ];
  public readonly value: RawRoleType;

  constructor(value: string) {
    const upper = (value || '').toUpperCase() as RawRoleType;
    if (!RoleType.VALID_ROLES.includes(upper)) {
      throw new Error(`Geçersiz sistem rolü: ${value}`);
    }
    this.value = upper;
  }

  public static student(): RoleType { return new RoleType('STUDENT'); }
  public static alumni(): RoleType { return new RoleType('ALUMNI'); }
  public static admin(): RoleType { return new RoleType('ADMIN'); }
  public static faculty(): RoleType { return new RoleType('FACULTY_MODERATOR'); }
  public static unverified(): RoleType { return new RoleType('UNVERIFIED_USER'); }

  public isStudent(): boolean { return this.value === 'STUDENT'; }
  public isAlumni(): boolean { return this.value === 'ALUMNI'; }
  public isAdmin(): boolean { return this.value === 'ADMIN'; }
  public canPostJob(): boolean { return this.value === 'ALUMNI' || this.value === 'ADMIN'; }
  public canActAsMentor(): boolean { return this.value === 'ALUMNI' || this.value === 'FACULTY_MODERATOR'; }

  public equals(other: RoleType): boolean {
    return other instanceof RoleType && this.value === other.value;
  }
}

// src/domain/identity/value-objects/VerificationStatus.ts
export type RawVerificationStatus = 'PENDING_VERIFICATION' | 'VERIFIED' | 'REJECTED';

export class VerificationStatus {
  public readonly value: RawVerificationStatus;

  constructor(value: RawVerificationStatus) {
    this.value = value;
  }

  public static pending(): VerificationStatus { return new VerificationStatus('PENDING_VERIFICATION'); }
  public static verified(): VerificationStatus { return new VerificationStatus('VERIFIED'); }
  public static rejected(): VerificationStatus { return new VerificationStatus('REJECTED'); }

  public isVerified(): boolean { return this.value === 'VERIFIED'; }
  public isPending(): boolean { return this.value === 'PENDING_VERIFICATION'; }
  public isRejected(): boolean { return this.value === 'REJECTED'; }

  public equals(other: VerificationStatus): boolean {
    return other instanceof VerificationStatus && this.value === other.value;
  }
}

// src/domain/identity/value-objects/KvkkConsent.ts
export class KvkkConsent {
  public readonly accepted: boolean;
  public readonly acceptedAt: Date;

  constructor(accepted: boolean, acceptedAt?: Date) {
    if (accepted !== true) {
      throw new Error('Domain Invariant Violation: KVKK Aydınlatma Metni onayı zorunludur.');
    }
    this.accepted = true;
    this.acceptedAt = acceptedAt || new Date();
  }

  public equals(other: KvkkConsent): boolean {
    return other instanceof KvkkConsent && this.accepted === other.accepted;
  }
}
```

---

## 4. System Roles & RBAC Matrix (Rol Tabanlı Erişim Kontrolü)

### 4.1. Sistem Rolleri Sınıflandırması ve Kod Tabanı Uyumu

Projemizin mevcut PostgreSQL şemasında (`users.role`) ve JavaScript modellerinde (`src/models/user.model.js`) üç temel çekirdek rol tanımlıdır:
- `STUDENT` (Öğrenci)
- `ALUMNI` (Mezun)
- `ADMIN` (Sistem Yöneticisi)

Domain-Driven Design mimarimiz, veritabanındaki bu enum yapısını bozmadan geriye dönük tam uyumluluk (backward compatibility) korurken, domain katmanında zenginleştirilmiş yetkilendirme profillerini (Claims & Capabilities) devreye alır:

1. **`Guest / UnverifiedUser` (Doğrulanmamış Kullanıcı / Ziyaretçi):** Sisteme kaydolmuş ancak e-posta veya akademik kimlik onayı henüz tamamlanmamış aktör. Salt-okunur gezinme yapabilir.
2. **`Student` (Aktif Öğrenci):** Üniversitede lisans/lisansüstü eğitimi devam eden kayıtlı öğrenci. İlanlara ve etkinliklere başvurabilir, mentee (danışan) olarak eşleşebilir.
3. **`VerifiedAlumni` (Doğrulanmış Mezun):** Üniversiteden mezuniyeti resmi olarak teyit edilmiş üye. İş ilanı açabilir, mentörlük verebilir, mezun profili oluşturabilir.
4. **`Faculty / Moderator` (Akademik Koordinatör & Bölüm Temsilcisi):** Bölüm duyurularını yönetir, etkinlik organize eder, öğrencilere akademik mentörlük sağlar.
5. **`Admin` (Sistem Yöneticisi):** Platformun teknik ve operasyonel denetleyicisi. Rol atamaları, hesap askıya alma, denetim günlükleri ve sistem metriklerini yönetir.

---

### 4.2. Kapsamlı İzin ve Yetki Matrisi (RBAC Matrix)

Aşağıdaki matris, sistemdeki tüm modül ve aksiyonlar üzerinde rollerin sahip olduğu izinleri tanımlar:

| Modül / Alan (Domain Capability) | İşlem (Operation) | Misafir (Guest) | Doğrulanmamış (Unverified) | Öğrenci (Student) | Doğrulanmış Mezun (VerifiedAlumni) | Koordinatör (Faculty) | Yönetici (Admin) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Kimlik & Profil** | Kendi Profilini Görüntüleme | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |
| | Kendi Profilini Düzenleme | ❌ | ⚠️ (Yalnızca Ad/Soyad) | ✅ | ✅ | ✅ | ✅ |
| | Mezun Profilini (`AlumniProfile`) Açma | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| | Mezuniyet Statüsü Doğrulama (Approve) | ❌ | ❌ | ❌ | ❌ | ⚠️ (Bölüm Yetkisi) | ✅ |
| | Başka Kullanıcıyı Askıya Alma / Silme | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Kariyer & İlanlar** | İlanları Listeleme & Detay İnceleme | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| | Yeni İş / Staj İlanı Yayınlama | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| | Kendi İlanını Güncelleme / Kapatma | ❌ | ❌ | ❌ | ✅ (Sahibi) | ✅ (Sahibi) | ✅ (Tümü) |
| | Başkasının İlanını Yetkisiz Düzenleme | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Başvurular (Action Table)** | İlana Başvuru Yapma (`POST /applications`) | ❌ | ❌ | ✅ | ✅ | ❌ | ✅ |
| | Kendi Başvurularını Görüntüleme & Çekme | ❌ | ❌ | ✅ | ✅ | ❌ | ✅ |
| | İlana Gelen Başvuru Havuzunu İnceleme | ❌ | ❌ | ❌ | ✅ (İlan Sahibi) | ✅ (İlan Sahibi) | ✅ (Tümü) |
| | Başvuru Statüsünü Güncelleme (Teklif/Mülakat) | ❌ | ❌ | ❌ | ✅ (İlan Sahibi) | ✅ (İlan Sahibi) | ✅ (Tümü) |
| **Etkinlikler** | Etkinlikleri İnceleme | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| | Etkinliğe Kayıt Olma (RSVP) | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| | Yeni Etkinlik Oluşturma | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| | Katılımcı Listesini Yönetme / Yoklama | ❌ | ❌ | ❌ | ✅ (Oluşturan) | ✅ | ✅ |
| **Mentörlük** | Mentör Listesini Tarama | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| | Mentörlük Talebinde Bulunma (Mentee) | ❌ | ❌ | ✅ | ✅ (Junior) | ❌ | ✅ |
| | Mentör Olarak Katılma (Mentor) | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| | Mentörlük Seansını Tamamlama / Sonlandırma | ❌ | ❌ | ✅ (Taraflar) | ✅ (Taraflar) | ✅ (Taraflar) | ✅ |
| **Duyurular & Sistem** | Genel Duyuruları Okuma | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| | Resmi Duyuru Yayınlama | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| | Denetim Kütükleri (Audit Logs) ve Hata İzleme | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |

---

### 4.3. İş Kuralları, Değişmezler (Invariants) ve Durum Geçişleri

#### Öğrenci -> Mezun Terfi Motoru (Student to Alumni Promotion Engine)
1. **Zaman Uyumu:** Kullanıcının `graduation_year` değeri mevcut yıla ulaştığında veya aştığında hesap otomatik olarak `GRADUATION_PENDING` statüsüne alınır.
2. **Akademik Kanıt Koşulu:** Terfi için öğrenci tarafından e-Devlet Mezun Belgesi barkod numarası ya da üniversite diploma numarası sisteme girilmelidir.
3. **Terfi İşlem Sırası:**
   - Rol `STUDENT` değerinden `ALUMNI` değerine güncellenir.
   - `verificationStatus` değeri `VERIFIED` yapılır.
   - Boş bir `AlumniProfile` taslağı üretilerek kullanıcının kariyer bilgilerini girmesi tetiklenir.
   - Sistem çapında `StudentPromotedToAlumni` ve `RoleAssigned` domain olayları yayınlanır.
   - Kullanıcının mentee kısıtı kalkar; mentörlük havuzuna katılım butonu açılır.

#### Yönetici Değişmezleri (Admin Invariants & Safeguards)
- **Tek Kalan Yönetici Koruması:** Sistemde yalnızca 1 adet aktif `ADMIN` rolüne sahip kullanıcı kalmışsa, bu kullanıcı kendi rolünü düşüremez (`self-demotion`) ve hesabını askıya alamaz/silemez.
- **Yetki Verme Kısıtı:** Bir kullanıcıya `ADMIN` rolü atanabilmesi için işlemi yapan aktörün mevcut aktif bir `ADMIN` olması zorunludur.

#### Mentörlük Uygunluk Değişmezleri (Mentorship Eligibility)
- **Kendi Kendine Mentörlük Yasağı:** Veritabanı ve domain düzeyinde kural: `mentor_id <> mentee_id`.
- **Öğrenci Mentör Olamaz:** Rolü `STUDENT` olan bir kullanıcı mentör havuzuna kaydolamaz; yalnızca `mentee` olarak başvurabilir.

#### Askıya Alma ve Güvenlik Yaptırımları (Suspension Invariants)
- Kullanıcı `SUSPENDED` statüsüne alındığında;
  1. Dağıtılmış oturum token'ları (JWT blacklist) derhal geçersiz kılınır.
  2. Kullanıcının yayınladığı tüm aktif iş ilanları (`job_postings.is_active`) gizlenir (`FALSE`).
  3. Açık mentörlük talepleri (`REQUESTED`) otomatik olarak iptal edilir.

---


### 4.4. TypeScript RBAC ve Kimlik Doğrulama Middleware Katmanı (`authenticate` & `authorizeRoles`)

Platform genelinde HTTP isteklerinin kimlik doğrulaması ve rol tabanlı yetkilendirilmesi, TypeScript ile tiplenmiş iki temel Express ara yazılımı üzerinden yürütülür:

#### 1. TypeScript Request Genişletmesi (Request Augmentation):
`src/types/express.d.ts` dosyası üzerinden Express `Request` nesnesi genişletilmiş, `req.user` alanı tip güvenliğine kavuşturulmuştur:
```typescript
import { Role } from '@prisma/client';

export interface AuthenticatedUser {
  id: string;            // Kullanıcının string formatında tekil ID'si
  email: string;         // Kullanıcının e-posta adresi
  role: Role;            // 'STUDENT' | 'ALUMNI' | 'ADMIN'
  userId?: number | string;
  fullName?: string;
  isActive?: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
```

#### 2. Kimlik Doğrulama Ara Yazılımı (`authenticate`):
- İstek üzerindeki `connext_token` HTTP-Only çerezini veya `Authorization: Bearer <token>` başlığını çözümler.
- Token eksikse: `401 Unauthorized` (`"Oturum açmanız gerekiyor"`).
- Token geçersiz veya süresi dolmuşsa: `401 Unauthorized` (`"Geçersiz veya süresi dolmuş oturum"`).
- Kullanıcının PostgreSQL (Prisma) veya model deposunda varlığını ve aktifliğini (`isActive === true`) denetler.
- Çözümlenen kullanıcı bilgisini `req.user` (`id: string`, `email: string`, `role: Role`) ve `res.locals.currentUser` alanlarına atar.

#### 3. Rol Tabanlı Yetki Fabrikası (`authorizeRoles(...roles: Role[])`):
- `authenticate` middleware'inden sonra zincirleme çalıştırılan üst düzey (higher-order) middleware'dir.
- `req.user.role` bilgisinin izin verilen `roles` listesinde bulunup bulunmadığını doğrular.
- Yetkisiz erişim denemelerinde: `403 Forbidden` (`"Bu işlem için yetkiniz bulunmamaktadır"`).
- Yetkili isteklerde `next()` çağrısı ile işlemi ilgili kontrolcüye devreder.

#### 4. Örnek Kullanım ve Rota Koruması:
```typescript
// Sadece Sistem Yöneticisi erişebilir (Admin Only)
router.get('/admin-only', authenticate, authorizeRoles('ADMIN'), adminController);

// Yalnızca Mezunlar erişebilir (Alumni Only)
router.get('/alumni-only', authenticate, authorizeRoles('ALUMNI'), alumniController);

// İlan yayınlama yetkisi olanlar (Mezun ve Yönetici)
router.post('/jobs', authenticate, authorizeRoles('ALUMNI', 'ADMIN'), jobController.createJob);

// Başvuru yapma yetkisi olanlar (Öğrenci ve Mezun)
router.post('/jobs/:id/apply', authenticate, authorizeRoles('STUDENT', 'ALUMNI'), applicationController.apply);
```

---

### 4.5. Yönetici Paneli ve Hesap Yetkilendirme Mimarisi (Admin Operations & Management API)

Sistem yönetiminin güvenli, denetlenebilir ve kesintisiz yürütülmesi amacıyla yönetim paneli backend kontrolcüsü (`AdminController`), REST rotaları (`/api/admin/*`) ve CLI yetkilendirme betiği (`src/scripts/makeAdmin.ts`) geliştirilmiştir:

#### 1. CLI Yönetici Atama Betiği (`npm run make-admin -- <email>`):
Geliştirici veya operasyon ekibinin herhangi bir kullanıcı hesabını doğrudan komut satırından `ADMIN` rolüne terfi ettirmesini sağlar.
- **Doğrulama ve Çift Sürücü Desteği:** PostgreSQL veritabanında (Prisma Client ve driver adapter) kullanıcıyı arar; bağlantı kesintisinde bellek içi model (`userModel`) üzerinde fallback yapar.
- **Güvenlik Çıktısı:** Kullanıcı bulunamadığında `404` eşdeğeri konsol uyarısı; başarılı güncellemede ise terminalde biçimlendirilmiş onay kutusu sunar.

#### 2. Yönetici API Uç Noktaları (`/api/admin` — `authenticate` & `authorizeRoles('ADMIN')`):
- `GET /api/admin/stats`: Özet metrikler (`totalUsers`, `roles: { STUDENT, ALUMNI, ADMIN }`, bölüm dağılımı `departments`, `activeCount`, `verifiedCount`).
- `GET /api/admin/users`: Arama (`search`) ve filtreleme (`role`, `department`, `graduationYear`) yeteneklerine sahip, şifre hash'leri tamamen gizlenmiş kullanıcı listesi.
- `PATCH /api/admin/users/:id`: Profil ve rol güncelleme. **Değişmez Koruması:** Sistemdeki son aktif `ADMIN` rolünün başka bir role düşürülmesi (Self-Demotion Safeguard) `400 Bad Request` ile engellenir.
- `DELETE /api/admin/users/:id`: Hesap silme. **Değişmez Koruması:** Yöneticinin kendi hesabını silmesi (`targetId === adminId`) veya son yöneticinin silinmesi `400 Bad Request` ile engellenir.

#### 3. Web Arayüzü (`/admin`):
- Sunucu taraflı ve istemci taraflı guard ile sadece `role === 'ADMIN'` olan oturumlara açılır; misafirleri `/login`'e, diğer rolleri ise ana sayfaya hata mesajıyla yönlendirir.
- Üst gezinti çubuğunda (Navbar) "🛡️ Admin Panel" butonu yalnızca `role === 'ADMIN'` kullanıcılara gösterilir.

---

## 5. Domain Events (Alan Olayları)

### 5.1. Olay Odaklı Mimari (EDA) ve Şema Standardı

Domain Event (Alan Olayı), sistemin iş alanında geçmişte meydana gelmiş, geri alınamaz ve diğer bounded context'leri ilgilendiren önemli bir olguyu temsil eder.

#### Olay Zarfı Standart Yapısı (CloudEvents Standardı):
- `eventId`: Benzersiz UUID v4 kimliği.
- `eventType`: Olayın teknik ismi (`UserRegistered`, `AlumniStatusVerified` vb.).
- `aggregateId`: Olayın kaynaklandığı `User` ID'si.
- `occurredOn`: Olayın gerçekleştiği ISO 8601 zaman damgası.
- `payload`: Olayın iş yükü (veriler).
- `metadata`: İstek kaynağı IP, kullanıcı ajanı ve korelasyon ID'si.

---

### 5.2. Kritik Olay Tanımları, Yükleri (Payloads) ve Tetikleyicileri

#### `UserRegistered`
- **Tetikleyici:** Yeni bir kullanıcının web kayıt formu veya API (`POST /api/users`) üzerinden hesabını başarıyla açması.
- **Olay Yükü (Payload):**
```json
{
  "eventId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
  "eventType": "UserRegistered",
  "aggregateId": 42,
  "occurredOn": "2026-11-25T10:15:30.000Z",
  "payload": {
    "userId": 42,
    "email": "ayse.kaya@ogr.iu.edu.tr",
    "role": "STUDENT",
    "firstName": "Ayşe",
    "lastName": "Kaya",
    "department": "Bilgisayar Mühendisliği",
    "graduationYear": 2026,
    "verificationStatus": "PENDING"
  }
}
```
- **Yan Etkiler ve Tüketiciler (Downstream Reactions):**
  - *Notification Service:* Kullanıcıya hoş geldiniz ve e-posta doğrulama bağlantısı iletir.
  - *Audit Service:* Yeni kullanıcı kaydını IP ve zaman bilgisiyle güvenlik kütüğüne işler.

---

#### `AlumniStatusVerified`
- **Tetikleyici:** İdari yöneticinin mezuniyet belgesini onaylaması veya YÖKSİS/e-Devlet servisinden gelen teyit.
- **Olay Yükü (Payload):**
```json
{
  "eventId": "f7e6d5c4-b3a2-1987-6543-21fedcba9876",
  "eventType": "AlumniStatusVerified",
  "aggregateId": 18,
  "occurredOn": "2026-11-25T11:00:00.000Z",
  "payload": {
    "userId": 18,
    "verifiedByAdminId": 3,
    "verificationMethod": "E_DEVLET_INTEGRATION",
    "diplomaNumber": "DIP-2024-9841",
    "verifiedAt": "2026-11-25T11:00:00.000Z"
  }
}
```
- **Yan Etkiler ve Tüketiciler:**
  - *Alumni Directory Context:* Mezunun profilini genel dizinde aranabilir ve doğrulanmış rozetiyle görünür kılar.
  - *Career Context:* Kullanıcıya iş ve staj ilanı yayınlama haklarını tanımlar.
  - *Mentorship Context:* Mezunun mentörlük teklif edebilme opsiyonunu aktif eder.

---

#### `RoleAssigned`
- **Tetikleyici:** Yöneticinin bir kullanıcının rolünü güncellemesi veya sistemin öğrenciyi mezuna terfi ettirmesi.
- **Olay Yükü (Payload):**
```json
{
  "eventId": "12345678-abcd-ef01-2345-6789abcdef01",
  "eventType": "RoleAssigned",
  "aggregateId": 18,
  "occurredOn": "2026-11-25T11:05:00.000Z",
  "payload": {
    "userId": 18,
    "previousRole": "STUDENT",
    "newRole": "ALUMNI",
    "assignedBy": 3,
    "reason": "Mezuniyet şartları yerine getirildi, diploma teyit edildi."
  }
}
```
- **Yan Etkiler ve Tüketiciler:**
  - *Auth Security Context:* Kullanıcının eski token iddialarını geçersiz sayar, yeni rolüyle token yenilemesini zorunlu kılar.
  - *Audit Service:* Rol yükseltme veya düşürme eylemini arşivler.

---

#### `UserSuspended`
- **Tetikleyici:** Topluluk kurallarının ihlali, spam veya sahte hesap gerekçesiyle yönetici yaptırımı.
- **Olay Yükü (Payload):**
```json
{
  "eventId": "99887766-5544-3322-1100-aabbccddeeff",
  "eventType": "UserSuspended",
  "aggregateId": 87,
  "occurredOn": "2026-11-25T12:30:15.000Z",
  "payload": {
    "userId": 87,
    "suspendedBy": 3,
    "reason": "Topluluk kurallarına aykırı yanıltıcı ilan paylaşımı.",
    "suspendedAt": "2026-11-25T12:30:15.000Z"
  }
}
```
- **Yan Etkiler ve Tüketiciler:**
  - *Security / Auth Middleware:* Kullanıcının tüm oturumlarını anında sonlandırır (Session termination).
  - *Career Opportunities:* Bu kullanıcının yayındaki tüm ilanlarını pasife çeker.
  - *Mentorship Context:* Bekleyen ya da aktif tüm mentörlük oturumlarını iptal eder.

---

#### `StudentPromotedToAlumni`
- **Tetikleyici:** Son sınıf öğrencisinin mezuniyet döngüsünü tamamlaması.
- **Olay Yükü (Payload):**
```json
{
  "eventId": "bb112233-4455-6677-8899-00aabbccddee",
  "eventType": "StudentPromotedToAlumni",
  "aggregateId": 55,
  "occurredOn": "2026-11-25T13:00:00.000Z",
  "payload": {
    "userId": 55,
    "studentId": "1301010045",
    "department": "Yönetim Bilişim Sistemleri",
    "graduationYear": 2026,
    "promotedAt": "2026-11-25T13:00:00.000Z"
  }
}
```
- **Yan Etkiler ve Tüketiciler:**
  - *Alumni Profile Context:* Yeni mezun için kariyer ve şirket bilgilerini doldurabileceği profil alanını açar.
  - *Communications Context:* Yeni mezuna tebrik mesajı ve mezunlar derneği katılım daveti gönderir.

---

### 5.3. TypeScript Event Bus ve Bounded Context'ler Arası Olay Dağıtımı

Node.js ortamında Bounded Context'ler arası gevşek bağlılığı (loose coupling) sağlayan asenkron Domain Event Bus uygulaması:

```typescript
// src/shared/events/DomainEventBus.ts
import { EventEmitter } from 'events';
import { DomainEvent } from './DomainEvent';

export class DomainEventBus {
  private static instance: DomainEventBus;
  private emitter: EventEmitter;

  private constructor() {
    this.emitter = new EventEmitter();
    this.emitter.setMaxListeners(50);
  }

  public static getInstance(): DomainEventBus {
    if (!DomainEventBus.instance) {
      DomainEventBus.instance = new DomainEventBus();
    }
    return DomainEventBus.instance;
  }

  public publish(event: DomainEvent): void {
    console.log(`[EVENT PUBLISHED] ${event.eventType} for Aggregate ID: ${event.aggregateId}`);
    this.emitter.emit(event.eventType, event);
    this.emitter.emit('*', event); // Audit logger dinleyicisi için joker yayın
  }

  public subscribe<T extends DomainEvent>(
    eventType: string,
    handler: (event: T) => Promise<void> | void
  ): void {
    this.emitter.on(eventType, async (event: T) => {
      try {
        await handler(event);
      } catch (err) {
        console.error(`[EVENT HANDLER ERROR] Olay işlenirken hata oluştu (${eventType}):`, err);
      }
    });
  }
}
```

---

# BÖLÜM II: İlişkisel Veritabanı Mimarisi, Şema ve Fiziksel Tasarım

---

## 6. Giriş ve Veri Mimarisi

**Alumni Tracking System (Mezun Takip Sistemi)**, mezunlar, öğrenciler, yöneticiler ve şirketler arasındaki etkileşimi yöneten ilişkisel bir veri mimarisine sahiptir.

### Temel Mimari Kararları:
- **Veritabanı Yönetim Sistemi:** **PostgreSQL 15+** (ACID standartlarına tam uyum, güçlü indeksleme motoru, JSONB ve tam metin arama desteği).
- **Karakter Seti & Kodlama:** `UTF-8` (Çok dilli karakter ve Türkçe karakter desteği).
- **Zaman Dilimi Yönetimi:** Tüm zaman damgaları `TIMESTAMP WITH TIME ZONE (TIMESTAMPTZ)` formatında UTC olarak saklanır.
- **ORM / Veri Erişim Katmanı:** Modüler MVC mimarisi altında sorgu optimizasyonu sağlayan `pg` (node-postgres) havuzlama (Connection Pooling) ve `SQL/Prisma/Sequelize` uyumlu şema.

---

## 7. Varlık-İlişki Diyagramı (ERD)

Aşağıdaki şemada sistemdeki ana varlıklar, aralarındaki 1:1, 1:N ve N:M ilişkiler ile temel kısıtlamalar gösterilmektedir:

```mermaid
erDiagram
    USERS ||--o| ALUMNI_PROFILES : "1:1 genişletir"
    USERS ||--o{ ANNOUNCEMENTS : "yazar / yayınlar"
    USERS ||--o{ JOB_POSTINGS : "ilan verir (posted_by)"
    USERS ||--o{ APPLICATIONS : "başvuru yapar (user_id)"
    USERS ||--o{ EVENTS : "oluşturur (created_by)"
    USERS ||--o{ EVENT_ATTENDEES : "kayıt olur (user_id)"
    USERS ||--o{ MENTORSHIPS : "mentör olarak katılır"
    USERS ||--o{ MENTORSHIPS : "mentee olarak katılır"

    JOB_POSTINGS ||--o{ APPLICATIONS : "başvuru alır (job_id)"
    EVENTS ||--o{ EVENT_ATTENDEES : "katılımcı listesi (event_id)"

    USERS {
        int id PK
        string email UK "NOT NULL"
        string password_hash "NOT NULL"
        string first_name "NOT NULL"
        string last_name "NOT NULL"
        string role "STUDENT | ALUMNI | ADMIN"
        string department
        int graduation_year
        boolean is_verified "DEFAULT true"
        timestamp created_at
        timestamp updated_at
    }

    ALUMNI_PROFILES {
        int id PK
        int user_id FK,UK "ON DELETE CASCADE"
        string current_company
        string current_title
        string city
        string country "DEFAULT 'Türkiye'"
        text bio
        string linkedin_url
        string github_url
        string phone
        string resume_url
        timestamp created_at
        timestamp updated_at
    }

    ANNOUNCEMENTS {
        int id PK
        string title "NOT NULL"
        text content "NOT NULL"
        string category "EVENT | CAREER | ACADEMIC | GENERAL"
        string author "NOT NULL"
        string target_audience "ALL | ALUMNI | STUDENT"
        boolean is_active "DEFAULT true"
        timestamp created_at
        timestamp updated_at
    }

    JOB_POSTINGS {
        int id PK
        string title "NOT NULL, max 120"
        string company "NOT NULL"
        string city "OPTIONAL"
        text description "OPTIONAL"
        text requirements
        string location
        string work_model "ONSITE | HYBRID | REMOTE"
        string type "FULL_TIME | PART_TIME | INTERNSHIP | CONTRACT | FREELANCE"
        string experience_level "INTERN | ENTRY_LEVEL | JUNIOR | MID | SENIOR | LEAD"
        string sector
        numeric salary_min
        numeric salary_max
        string currency "DEFAULT 'TRY'"
        string application_url
        string contact_email
        timestamp deadline
        int posted_by FK "ON DELETE SET NULL"
        boolean is_active "DEFAULT true"
        int view_count "DEFAULT 0"
        timestamp created_at
        timestamp updated_at
    }

    APPLICATIONS {
        int id PK
        int job_id FK "ON DELETE CASCADE"
        int user_id FK "ON DELETE CASCADE"
        text cover_letter
        string resume_url
        string portfolio_url
        numeric expected_salary
        string status "PENDING | REVIEWING | INTERVIEW | OFFERED | ACCEPTED | REJECTED | WITHDRAWN"
        text notes
        text rejection_reason
        timestamp applied_at
        timestamp updated_at
    }

    EVENTS {
        int id PK
        string title "NOT NULL"
        text description
        timestamp event_date "NOT NULL"
        string location
        int capacity "DEFAULT 100"
        int created_by FK "ON DELETE SET NULL"
        timestamp created_at
        timestamp updated_at
    }

    EVENT_ATTENDEES {
        int id PK
        int event_id FK "ON DELETE CASCADE"
        int user_id FK "ON DELETE CASCADE"
        timestamp registered_at
        string status "REGISTERED | ATTENDED | CANCELLED"
    }

    MENTORSHIPS {
        int id PK
        int mentor_id FK "ON DELETE CASCADE"
        int mentee_id FK "ON DELETE CASCADE"
        string status "REQUESTED | ACTIVE | COMPLETED | DECLINED"
        text notes
        timestamp started_at
    }
```

---

## 8. Veri Sözlüğü ve Tablo Tanımları

### 8.1. `users` (Kullanıcılar)
Sisteme erişen tüm aktörlerin (Öğrenci, Mezun, Admin) temel kimlik doğrulama, e-Devlet belge doğrulaması, KVKK onay durumu ve genel profil bilgilerini saklar.

| Sütun Adı | Veri Tipi | Kısıtlamalar (Constraints) | Varsayılan | Açıklama |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Otomatik artan | Benzersiz kullanıcı ID'si |
| `email` | `VARCHAR(255)` | `UNIQUE`, `NOT NULL` | - | Kullanıcı kurumsal veya şahsi e-posta adresi |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | - | Bcrypt ile tuzlanmış şifre özeti |
| `first_name` | `VARCHAR(100)` | `NOT NULL` | - | Kullanıcının adı |
| `last_name` | `VARCHAR(100)` | `NOT NULL` | - | Kullanıcının soyadı |
| `full_name` | `VARCHAR(200)` | - | `NULL` | Ad ve soyadın birleşik tam metin gösterimi |
| `role` | `VARCHAR(20)` | `NOT NULL`, `CHECK (role IN ('STUDENT', 'ALUMNI', 'ADMIN'))` | `'ALUMNI'` | Yetkilendirme rolü |
| `department` | `VARCHAR(150)` | - | `NULL` | Mezun olunan veya okunan üniversite bölümü |
| `graduation_year`| `INT` | `CHECK (graduation_year >= 1950 AND graduation_year <= 2100)` | `NULL` | Mezuniyet yılı (veya beklenen mezuniyet) |
| `student_number` | `VARCHAR(50)` | - | `NULL` | Üniversite öğrenci numarası |
| `verification_status` | `VARCHAR(50)` | `CHECK (verification_status IN ('PENDING_VERIFICATION', 'VERIFIED', 'REJECTED'))` | `'PENDING_VERIFICATION'` | Belge ve kayıt doğrulama statüsü |
| `document_type` | `VARCHAR(50)` | `CHECK (document_type IS NULL OR document_type IN ('STUDENT_CERTIFICATE', 'GRADUATION_CERTIFICATE'))` | `NULL` | Doğrulama belgesi türü |
| `edevlet_barcode`| `VARCHAR(100)` | `UNIQUE` | `NULL` | e-Devlet YÖK barkod numarası |
| `verified_at` | `TIMESTAMPTZ` | - | `NULL` | e-Devlet / Yönetici doğrulama zamanı |
| `verified_by_admin_id` | `INT` | `REFERENCES users(id) ON DELETE SET NULL` | `NULL` | Onayı veren yönetici ID |
| `kvkk_accepted` | `BOOLEAN` | `NOT NULL` | `FALSE` | KVKK Aydınlatma Metni kabul şartı |
| `kvkk_accepted_at` | `TIMESTAMPTZ` | - | `NULL` | KVKK onay zaman damgası |
| `linkedin_url` | `VARCHAR(255)` | - | `NULL` | LinkedIn profil bağlantısı |
| `is_verified` | `BOOLEAN` | `NOT NULL` | `FALSE` | Hızlı doğrulama bayrağı |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | Kayıt tarihi |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | Son güncelleme tarihi |

---

### 8.2. `alumni_profiles` (Mezun Profilleri)
Yalnızca mezun kullanıcılara özel detaylı iş, kariyer ve iletişim bilgilerini saklar. `users` tablosuyla **1:1** ilişkilidir.

| Sütun Adı | Veri Tipi | Kısıtlamalar | Varsayılan | Açıklama |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Otomatik artan | Profil ID'si |
| `user_id` | `INT` | `UNIQUE`, `NOT NULL`, `REFERENCES users(id) ON DELETE CASCADE` | - | İlgili kullanıcıya yabancı anahtar |
| `current_company`| `VARCHAR(150)`| - | `NULL` | Şu an çalışılan kurum / şirket |
| `current_position`| `VARCHAR(150)`| - | `NULL` | Mevcut pozisyon / unvan |
| `current_title` | `VARCHAR(150)`| - | `NULL` | Mesleki kıdem / uzmanlık unvanı |
| `city` | `VARCHAR(100)`| - | `NULL` | İkamet edilen şehir |
| `country` | `VARCHAR(100)`| - | `'Türkiye'` | İkamet edilen ülke |
| `bio` | `TEXT` | - | `NULL` | Mezun hakkında kısa özgeçmiş / tanıtım yazısı |
| `linkedin_url` | `VARCHAR(255)`| - | `NULL` | LinkedIn profil bağlantısı |
| `github_url` | `VARCHAR(255)`| - | `NULL` | GitHub profil bağlantısı |
| `phone` | `VARCHAR(30)` | - | `NULL` | İletişim telefon numarası |
| `resume_url` | `VARCHAR(255)`| - | `NULL` | Sunucuya yüklenen PDF CV dosya yolu |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | Profil oluşturulma tarihi |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | Profil güncellenme tarihi |

---

### 8.3. `announcements` (Duyurular)
Koordinatörlük ve yöneticiler tarafından paylaşılan duyuruları, etkinlik bildirimlerini ve akademik haberleri saklar.

| Sütun Adı | Veri Tipi | Kısıtlamalar | Varsayılan | Açıklama |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Otomatik artan | Duyuru ID'si |
| `title` | `VARCHAR(255)`| `NOT NULL` | - | Duyuru başlığı |
| `content` | `TEXT` | `NOT NULL` | - | Duyuru detay metni |
| `category` | `VARCHAR(50)` | `NOT NULL`, `CHECK (category IN ('EVENT', 'CAREER', 'ACADEMIC', 'GENERAL'))` | `'GENERAL'` | Duyuru kategorisi |
| `author` | `VARCHAR(100)`| `NOT NULL` | `'Sistem Yöneticisi'` | Duyuruyu yayınlayan birim / kişi |
| `target_audience`| `VARCHAR(20)` | `NOT NULL`, `CHECK (target_audience IN ('ALL', 'ALUMNI', 'STUDENT'))` | `'ALL'` | Hedef kitle filtresi |
| `is_active` | `BOOLEAN` | `NOT NULL` | `TRUE` | Yayın aktiflik durumu |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | Yayınlanma tarihi |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | Güncellenme tarihi |

---

### 8.4. `job_postings` (İş ve Staj İlanları)
Mezunlar ve işveren partnerler tarafından paylaşılan iş, staj ve kariyer fırsatlarını yönetir.

#### 📋 Doğrulama ve İş Kuralları (JobPosting Rules / Business Rules):
- **`title` (Pozisyon Başlığı):** Zorunludur (`NOT NULL`, required). En fazla **120 karakter** olabilir (`max: 120`). Boş bırakılamaz.
- **`company` (Firma / Kurum Adı):** Zorunludur (`NOT NULL`, required). Boş bırakılamaz.
- **`city` (Şehir):** İsteğe bağlı / Opsiyoneldir (`NULL`, optional).
- **`description` (Açıklama / Görev Tanımı):** İsteğe bağlı / Opsiyoneldir (`NULL`, optional).

| Sütun Adı | Veri Tipi | Kısıtlamalar | Varsayılan | Açıklama |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Otomatik artan | Benzersiz ilan ID'si |
| `title` | `VARCHAR(120)` | `NOT NULL`, `CHECK (length(title) <= 120)` | - | Pozisyon başlığı (**Zorunlu / Required**, Maksimum 120 karakter) |
| `company` | `VARCHAR(150)` | `NOT NULL` | - | İlanı veren firma / kurum adı (**Zorunlu / Required**) |
| `city` | `VARCHAR(100)` | - | `NULL` | İlanın geçerli olduğu şehir (**Opsiyonel / Optional**) |
| `description` | `TEXT` | - | `NULL` | Pozisyon özeti, görev ve sorumluluklar (**Opsiyonel / Optional**) |
| `requirements` | `TEXT` | - | `NULL` | Aranan teknik yetkinlikler, eğitim şartı ve nitelikler |
| `location` | `VARCHAR(100)`| - | `NULL` | Şehir ve lokasyon bilgisi (örn: İstanbul, ODTÜ Teknokent) |
| `work_model` | `VARCHAR(50)` | `CHECK (work_model IN ('ONSITE', 'HYBRID', 'REMOTE'))` | `'HYBRID'` | Çalışma ortamı modeli (Ofisten, Hibrit, Uzaktan) |
| `type` | `VARCHAR(50)` | `CHECK (type IN ('FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'CONTRACT', 'FREELANCE'))` | `'FULL_TIME'` | İstihdam türü / çalışma şekli |
| `experience_level`| `VARCHAR(50)` | `CHECK (experience_level IN ('INTERN', 'ENTRY_LEVEL', 'JUNIOR', 'MID', 'SENIOR', 'LEAD'))` | `'MID'` | Hedeflenen tecrübe seviyesi |
| `sector` | `VARCHAR(100)`| - | `NULL` | Faaliyet sektörü (örn: Yazılım & Bilişim, Siber Güvenlik, Finans) |
| `salary_min` | `NUMERIC(12, 2)` | `CHECK (salary_min >= 0)` | `NULL` | Minimum maaş beklentisi / alt skala |
| `salary_max` | `NUMERIC(12, 2)` | `CHECK (salary_max >= 0)` | `NULL` | Maksimum maaş üst sınırı |
| `currency` | `VARCHAR(10)` | - | `'TRY'` | Maaş para birimi (TRY, USD, EUR) |
| `application_url` | `VARCHAR(255)`| - | `NULL` | Harici başvuru bağlantısı (LinkedIn, Kariyer.net, Kurumsal portal) |
| `contact_email` | `VARCHAR(255)`| - | `NULL` | İlan sorumlusu iletişim ve CV gönderim e-posta adresi |
| `deadline` | `TIMESTAMPTZ` | - | `NULL` | Son başvuru kabul tarihi |
| `posted_by` | `INT` | `REFERENCES users(id) ON DELETE SET NULL` | `NULL` | İlanı sisteme giren mezun veya yönetici ID |
| `is_active` | `BOOLEAN` | `NOT NULL` | `TRUE` | İlanın aktif olarak yayında olup olmadığı |
| `view_count` | `INT` | `CHECK (view_count >= 0)` | `0` | İlanın görüntülenme / tıklanma sayısı |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | İlanın yayınlanma tarihi |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | Son güncelleme tarihi |

---

### 8.5. `applications` (İş ve Staj Başvuruları — N:M Action Table)
`users` ile `job_postings` arasındaki **Çoka-Çok (N:M)** ilişkiyi somutlaştıran ve başvuru sürecini yöneten **Aksiyon Tablosudur (Action Table / Associative Entity)**.

| Sütun Adı | Veri Tipi | Kısıtlamalar | Varsayılan | Açıklama |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Otomatik artan | Benzersiz başvuru aksiyon ID'si |
| `job_id` | `INT` | `NOT NULL`, `REFERENCES job_postings(id) ON DELETE CASCADE` | - | Başvurulan iş ilanı ID'si |
| `user_id` | `INT` | `NOT NULL`, `REFERENCES users(id) ON DELETE CASCADE` | - | Başvuru yapan aday kullanıcı ID'si |
| `cover_letter` | `TEXT` | - | `NULL` | Ön yazı / niyet mektubu |
| `resume_url` | `VARCHAR(255)`| - | `NULL` | Başvuruya eklenen PDF özgeçmiş bağlantısı |
| `portfolio_url`| `VARCHAR(255)`| - | `NULL` | GitHub, LinkedIn veya kişisel portfolyo adresi |
| `expected_salary`| `NUMERIC(12, 2)` | `CHECK (expected_salary >= 0)` | `NULL` | Adayın net/brüt aylık maaş beklentisi |
| `status` | `VARCHAR(50)` | `CHECK (status IN ('PENDING', 'REVIEWING', 'INTERVIEW', 'OFFERED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN'))` | `'PENDING'` | Başvuru yaşam döngüsü durumu |
| `notes` | `TEXT` | - | `NULL` | İlan sahibi / İK değerlendirme ve mülakat notları |
| `rejection_reason`| `TEXT` | - | `NULL` | Başvuru olumsuzsa iletilen geri bildirim |
| `applied_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | Başvurunun ilk yapıldığı tarih |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | Başvuru durumunun son güncellendiği tarih |

---

### 8.6. `events` (Etkinlikler)
Mezun buluşmaları, kariyer günleri, seminer ve webinarları içerir.

| Sütun Adı | Veri Tipi | Kısıtlamalar | Varsayılan | Açıklama |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Otomatik artan | Etkinlik ID'si |
| `title` | `VARCHAR(200)`| `NOT NULL` | - | Etkinlik başlığı |
| `description` | `TEXT` | - | `NULL` | Etkinlik içerik ve programı |
| `event_date` | `TIMESTAMPTZ` | `NOT NULL` | - | Etkinlik tarihi ve saati |
| `location` | `VARCHAR(200)`| - | `NULL` | Yer (Amfi, Salon, Zoom bağlantısı) |
| `capacity` | `INT` | `CHECK (capacity >= 0)` | `100` | Kontenjan |
| `created_by` | `INT` | `REFERENCES users(id) ON DELETE SET NULL` | `NULL` | Etkinliği düzenleyen kullanıcı |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | Oluşturulma tarihi |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | Güncellenme tarihi |

---

### 8.7. `event_attendees` (Etkinlik Katılımcıları)
Kullanıcıların etkinliklere kayıtlarını ve katılım durumlarını tutan **N:M (Çoka-Çok)** köprü tablosudur.

| Sütun Adı | Veri Tipi | Kısıtlamalar | Varsayılan | Açıklama |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Otomatik artan | Katılım kaydı ID'si |
| `event_id` | `INT` | `NOT NULL`, `REFERENCES events(id) ON DELETE CASCADE` | - | Etkinlik ID |
| `user_id` | `INT` | `NOT NULL`, `REFERENCES users(id) ON DELETE CASCADE` | - | Katılımcı kullanıcı ID |
| `registered_at`| `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | Kayıt tarihi |
| `status` | `VARCHAR(50)` | `CHECK (status IN ('REGISTERED', 'ATTENDED', 'CANCELLED'))` | `'REGISTERED'` | Katılım durumu |

---

### 8.8. `mentorships` (Mentörlük Eşleşmeleri)
Deneyimli mezunlar ile öğrenciler veya yeni mezunlar arasındaki mentör-mentee ilişkilerini yönetir.

| Sütun Adı | Veri Tipi | Kısıtlamalar | Varsayılan | Açıklama |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Otomatik artan | Mentörlük ilişki ID'si |
| `mentor_id` | `INT` | `NOT NULL`, `REFERENCES users(id) ON DELETE CASCADE` | - | Mentör olan kullanıcı |
| `mentee_id` | `INT` | `NOT NULL`, `REFERENCES users(id) ON DELETE CASCADE` | - | Mentee olan kullanıcı |
| `status` | `VARCHAR(50)` | `CHECK (status IN ('REQUESTED', 'ACTIVE', 'COMPLETED', 'DECLINED'))` | `'REQUESTED'` | İlişki durumu |
| `notes` | `TEXT` | - | `NULL` | Görüşme notları ve hedefler |
| `started_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | Başlama tarihi |

---

## 9. Kardinalite, İlişki Kuralları ve Model Mimarisi

### 9.1. Veritabanı Düzeyi İlişki Tablosu

| Varlık 1 | İlişki Türü | Varlık 2 | Silinme Davranışı (ON DELETE) | Gerekçe |
| :--- | :---: | :--- | :--- | :--- |
| `users` | **1 : 1** | `alumni_profiles` | `CASCADE` | Kullanıcı hesabı silinirse profil verisi de silinmelidir. |
| `users` | **1 : N** | `job_postings` | `SET NULL` | İlanı oluşturan kullanıcı silinse dahi yayınlanan iş ilanı arşivde kalabilir. |
| `users` | **N : M** | `job_postings` | `CASCADE` (`applications` aksiyon tablosu üzerinden) | İlan veya kullanıcı silindiğinde başvuru bağı silinir. |
| `users` | **1 : N** | `events` | `SET NULL` | Etkinliği oluşturan organizatör silinse de etkinlik kaydı korunur. |
| `users` | **N : M** | `events` | `CASCADE` (`event_attendees` üzerinden) | Etkinlik iptal edilirse tüm katılımcı kayıtları temizlenir. |
| `users` (mentor) | **1 : N** | `mentorships` | `CASCADE` | Kullanıcı ayrıldığında mentörlük ilişkisi sonlandırılır. |
| `users` (mentee) | **1 : N** | `mentorships` | `CASCADE` | Kullanıcı ayrıldığında mentörlük ilişkisi sonlandırılır. |

---

### 9.2. Uygulama Katmanı Modelleri ve İlişki Tanımları (`src/models/`)

Veritabanında tanımlanan 8 varlık için Node.js tarafında hibrit mimarili (PostgreSQL havuzu ve offline testler için In-Memory fallback destekli) **Model sınıfları** ve merkezi bir ilişki kütüphanesi ([`src/models/index.js`](./src/models/index.js)) tanımlanmıştır:

| Model Adı | Dosya | Tablo | İlişkiler (Associations) |
| :--- | :--- | :--- | :--- |
| `UserModel` | [`user.model.js`](./src/models/user.model.js) | `users` | `hasOne(Profile)`, `hasMany(JobPosting)`, `hasMany(Application)`, `belongsToMany(JobPosting)`, `hasMany(Event)`, `belongsToMany(Event)`, `hasMany(Mentorship)` |
| `AlumniProfileModel` | [`alumniProfile.model.js`](./src/models/alumniProfile.model.js) | `alumni_profiles` | `belongsTo(User, { foreignKey: 'user_id' })` |
| `AnnouncementModel` | [`announcement.model.js`](./src/models/announcement.model.js) | `announcements` | Bağımsız genel duyuru modeli |
| `JobPostingModel` | [`jobPosting.model.js`](./src/models/jobPosting.model.js) | `job_postings` | `belongsTo(User, { as: 'poster' })`, `hasMany(Application)`, `belongsToMany(User, { as: 'applicants' })` |
| `ApplicationModel` *(JobApplicationModel)* | [`application.model.js`](./src/models/application.model.js) | `applications` | `belongsTo(JobPosting)`, `belongsTo(User)` *(N:M Action Table / Associative Entity)* |
| `EventModel` | [`event.model.js`](./src/models/event.model.js) | `events` | `belongsTo(User, { as: 'organizer' })`, `hasMany(EventAttendee)`, `belongsToMany(User, { as: 'participants' })` |
| `EventAttendeeModel` | [`eventAttendee.model.js`](./src/models/eventAttendee.model.js) | `event_attendees` | `belongsTo(Event)`, `belongsTo(User)` *(N:M Pivot)* |
| `MentorshipModel` | [`mentorship.model.js`](./src/models/mentorship.model.js) | `mentorships` | `belongsTo(User, { as: 'mentor' })`, `belongsTo(User, { as: 'mentee' })` |

---

## 10. Normalizasyon Analizi (1NF, 2NF, 3NF)

Veritabanı tasarımımız 3. Normal Form (3NF) gereksinimlerini eksiksiz karşılayacak şekilde normalize edilmiştir:

### 1. Normal Form (1NF) — Atomik Değerler
- Her sütun yalnızca **tek ve bölünemez (atomik)** değer içerir.
- Ad ve soyad `first_name` ve `last_name` olarak ayrılmıştır.
- Tüm tablolarda tekil bir `PRIMARY KEY` tanımlanmıştır.

### 2. Normal Form (2NF) — Tam Fonksiyonel Bağımlılık
- Tablolar 1NF kurallarına uygundur.
- Bileşik anahtara veya tekil aksiyon anahtarına sahip tablolarda (`applications`, `event_attendees`) anahtar olmayan tüm alanlar (`status`, `applied_at`, `registered_at`, `expected_salary` vb.) birincil anahtara tam fonksiyonel olarak bağımlıdır.

### 3. Normal Form (3NF) — Geçişsiz Bağımlılıkların Önlenmesi (Transitive Dependency)
- Tablolar 2NF kurallarına uygundur.
- Birincil anahtar haricindeki hiçbir alan, anahtar olmayan başka bir alana bağımlı değildir.
- `users` tablosunda kullanıcının şirket bilgisi, LinkedIn adresi veya unvanı doğrudan tutulmaz; bu veriler `alumni_profiles` tablosuna ayrıştırılmıştır.

---

## 11. İndeksleme ve Performans Stratejisi

Sık sorgulanan sütunlar ve yabancı anahtarlar (Foreign Keys) üzerinde **B-Tree** indeksleri oluşturulmuştur:

```sql
-- Sık filtreleme ve oturum açma sorguları için:
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_department ON users(department);
CREATE INDEX idx_users_graduation_year ON users(graduation_year);

-- Duyuru kategori filtrelemeleri ve aktiflik durumu:
CREATE INDEX idx_announcements_category ON announcements(category);
CREATE INDEX idx_announcements_is_active ON announcements(is_active);

-- İlan filtreleme ve yabancı anahtar aramaları:
CREATE INDEX idx_job_postings_posted_by ON job_postings(posted_by);
CREATE INDEX idx_job_postings_type ON job_postings(type);
CREATE INDEX idx_job_postings_work_model ON job_postings(work_model);
CREATE INDEX idx_job_postings_experience_level ON job_postings(experience_level);
CREATE INDEX idx_job_postings_sector ON job_postings(sector);
CREATE INDEX idx_job_postings_is_active ON job_postings(is_active);
CREATE INDEX idx_job_postings_deadline ON job_postings(deadline);

-- Etkinlik tarih sıralaması:
CREATE INDEX idx_events_date ON events(event_date);

-- İş ve staj başvuruları aksiyon tablosu (N:M):
CREATE INDEX idx_applications_job_id ON applications(job_id);
CREATE INDEX idx_applications_user_id ON applications(user_id);
CREATE INDEX idx_applications_status ON applications(status);
CREATE INDEX idx_applications_applied_at ON applications(applied_at);
```

---

## 12. 🌟 The Forgetting Test Sırrı (Veri Kalıcılığı)

### Testin Mantığı ve Problem
Docker ortamında veritabanı çalıştırırken yapılan en yaygın hata:
1. `docker compose up` ile PostgreSQL ayağa kaldırılır.
2. Bir veri veya kayıt eklenir (`INSERT INTO users ...`).
3. `docker compose down` komutu çalıştırılır (Konteyner durdurulur ve silinir).
4. `docker compose up` ile sistem tekrar başlatılır.
5. Veritabanı sorgulandığında az önce eklenen kayıt **yok olmuştur (UNUTULMUŞTUR)!**

> **Problem:** Konteynerlerin varsayılan dosya sistemi geçicidir (ephemeral). Konteyner silindiğinde (`down`) içindeki veriler de silinir.

---

### Sır: Docker İsimlendirilmiş Birimleri (Named Volumes)

> 💡 **"The Forgetting Test" Sırrı Nedir?**  
> Verilerin konteyner yeniden başlatmalarında (`down` -> `up`) asla silinmemesi için **Docker Named Volume (İsimlendirilmiş Birim)** kullanılmasıdır.

`docker-compose.yml` dosyasında veritabanı servisimize tanımladığımız kalıcı birim:

```yaml
services:
  postgres_db:
    image: postgres:15-alpine
    volumes:
      # 🌟 THE FORGETTING TEST SECRET 🌟
      # Sol taraf: Host üzerindeki Docker Volume adı (postgres_data)
      # Sağ taraf: PostgreSQL konteyner içindeki veri dizini
      - postgres_data:/var/lib/postgresql/data

# Üst düzey named volume tanımı:
volumes:
  postgres_data:
    driver: local
```

#### Neden Başarılı Olur?
- `docker compose down`: Konteyneri kaldırır ancak **`postgres_data` birimini silmez**.
- `docker compose up`: Yeni bir PostgreSQL konteyneri ayağa kaldırır ve var olan `postgres_data` birimini ona bağlar. PostgreSQL tüm eski tabloları ve eklenmiş kayıtları anında tanır.
- ⚠️ **Kritik Not:** Verilerin bilinçli olarak sıfırlanması isteniyorsa `docker compose down -v` (`--volumes`) bayrağı kullanılmalıdır. Bu bayrak verilmediği sürece veriler asla unutulmaz!

---

### Adım Adım Test Senaryosu (Doğrulama Kılavuzu)

#### 1. Adım: Servisleri Ayağa Kaldırın
```bash
docker compose up -d
```

#### 2. Adım: Test Kaydı Oluşturun
REST API üzerinden yeni bir kullanıcı kaydı ekleyin:
```bash
curl -X POST http://localhost:5000/api/users \
  -H "Content-Type: application/json" \
  -d '{"first_name": "Kalıcı", "last_name": "TestKullanıcısı", "email": "kalici.test@alumni.edu", "password": "secure123Password", "role": "ALUMNI", "department": "Yazılım Mühendisliği", "graduation_year": 2025}'
```

#### 3. Adım: Konteynerleri Tamamen Kapatın (down)
```bash
docker compose down
```

#### 4. Adım: Konteynerleri Tekrar Başlatın (up)
```bash
docker compose up -d
```

#### 5. Adım: Kaydı Kontrol Edin (Check Record)
Eklediğimiz kaydın silinmediğini teyit edin:
```bash
curl http://localhost:5000/api/users
```
🎉 **Sonuç:** Kayıt listede görüntülenir. Sistem "The Forgetting Test"i başarıyla geçmiştir!

---

## 13. PostgreSQL DDL Şema Tanımı (SQL Script)

Projede `docker/init.sql` dosyasında yer alan DDL betiği:

```sql
-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. KULLANICILAR TABLOSU
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'ALUMNI' CHECK (role IN ('STUDENT', 'ALUMNI', 'ADMIN')),
    department VARCHAR(150),
    graduation_year INT CHECK (graduation_year >= 1950 AND graduation_year <= 2100),
    is_verified BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. MEZUN PROFİLLERİ (1:1 İLİŞKİ)
CREATE TABLE IF NOT EXISTS alumni_profiles (
    id SERIAL PRIMARY KEY,
    user_id INT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    current_company VARCHAR(150),
    current_title VARCHAR(150),
    city VARCHAR(100),
    country VARCHAR(100) DEFAULT 'Türkiye',
    bio TEXT,
    linkedin_url VARCHAR(255),
    github_url VARCHAR(255),
    phone VARCHAR(30),
    resume_url VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. DUYURULAR TABLOSU
CREATE TABLE IF NOT EXISTS announcements (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'GENERAL' CHECK (category IN ('EVENT', 'CAREER', 'ACADEMIC', 'GENERAL')),
    author VARCHAR(100) NOT NULL DEFAULT 'Sistem Yöneticisi',
    target_audience VARCHAR(20) NOT NULL DEFAULT 'ALL' CHECK (target_audience IN ('ALL', 'ALUMNI', 'STUDENT')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. İŞ VE STAJ İLANLARI TABLOSU
CREATE TABLE IF NOT EXISTS job_postings (
    id SERIAL PRIMARY KEY,
    title VARCHAR(120) NOT NULL,
    company VARCHAR(150) NOT NULL,
    city VARCHAR(100),
    description TEXT,
    requirements TEXT,
    location VARCHAR(100),
    work_model VARCHAR(50) DEFAULT 'HYBRID' CHECK (work_model IN ('ONSITE', 'HYBRID', 'REMOTE')),
    type VARCHAR(50) DEFAULT 'FULL_TIME' CHECK (type IN ('FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'CONTRACT', 'FREELANCE')),
    experience_level VARCHAR(50) DEFAULT 'MID' CHECK (experience_level IN ('INTERN', 'ENTRY_LEVEL', 'JUNIOR', 'MID', 'SENIOR', 'LEAD')),
    sector VARCHAR(100),
    salary_min NUMERIC(12, 2) CHECK (salary_min >= 0),
    salary_max NUMERIC(12, 2) CHECK (salary_max >= 0),
    currency VARCHAR(10) DEFAULT 'TRY',
    application_url VARCHAR(255),
    contact_email VARCHAR(255),
    deadline TIMESTAMP WITH TIME ZONE,
    posted_by INT REFERENCES users(id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT TRUE,
    view_count INT DEFAULT 0 CHECK (view_count >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_job_title_length CHECK (length(title) <= 120),
    CONSTRAINT chk_job_salary_range CHECK (salary_min IS NULL OR salary_max IS NULL OR salary_min <= salary_max)
);

-- 6. İŞ VE STAJ BAŞVURULARI (N:M AKSİYON TABLOSU / ACTION TABLE)
CREATE TABLE IF NOT EXISTS applications (
    id SERIAL PRIMARY KEY,
    job_id INT NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    cover_letter TEXT,
    resume_url VARCHAR(255),
    portfolio_url VARCHAR(255),
    expected_salary NUMERIC(12, 2) CHECK (expected_salary >= 0),
    status VARCHAR(50) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'REVIEWING', 'INTERVIEW', 'OFFERED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN')),
    notes TEXT,
    rejection_reason TEXT,
    applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_job_user_application UNIQUE (job_id, user_id)
);

-- 7. ETKİNLİKLER TABLOSU
CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    event_date TIMESTAMP WITH TIME ZONE NOT NULL,
    location VARCHAR(200),
    capacity INT DEFAULT 100,
    created_by INT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. ETKİNLİK KATILIMCILARI (N:M KÖPRÜ TABLOSU)
CREATE TABLE IF NOT EXISTS event_attendees (
    id SERIAL PRIMARY KEY,
    event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    registered_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(50) DEFAULT 'REGISTERED' CHECK (status IN ('REGISTERED', 'ATTENDED', 'CANCELLED')),
    CONSTRAINT unique_event_user_attendee UNIQUE (event_id, user_id)
);

-- 9. MENTÖRLÜK EŞLEŞMELERİ
CREATE TABLE IF NOT EXISTS mentorships (
    id SERIAL PRIMARY KEY,
    mentor_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mentee_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'REQUESTED' CHECK (status IN ('REQUESTED', 'ACTIVE', 'COMPLETED', 'DECLINED')),
    notes TEXT,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_mentor_not_mentee CHECK (mentor_id <> mentee_id)
);
```

---

## 14. Migration ve Veritabanı Üretim Sistemi

Dokümantasyonda tanımlanan ilişkisel veritabanı şemasını otomatik olarak oluşturmak, sürümlemek ve tohum verileri yüklemek için projede tam teşekküllü bir migration altyapısı geliştirilmiştir:

### Mimari Dosya Yapısı:
```plaintext
src/database/
├── connection.js                 # pg.Pool veritabanı bağlantı havuzu
├── migrate.js                    # Otomatik migration koşucusu (Schema Runner)
├── seed.js                       # Başlangıç örnek verilerini yükleyici (Seed Runner)
├── reset.js                      # Şemayı sıfırlayıp baştan kuran temizleme betiği
├── factories/                    # Veri Fabrikaları (Demo/Mock Veri Üreticileri)
│   ├── index.js                  # Toplu factory koşucusu ve demo seeder
│   ├── user.factory.js           # Gerçekçi mezun ve öğrenci veri fabrikası
│   ├── announcement.factory.js   # Duyuru şablonları ve veri fabrikası
│   └── job.factory.js            # İş ve staj ilanı veri fabrikası
├── migrations/
│   ├── 001_create_tables.sql              # 8 temel tablo ve indeksleri üreten DDL
│   ├── 002_update_job_postings_table.sql  # job_postings tablosunu modern alanlarla güncelleyen DDL
│   └── 003_create_or_update_applications_table.sql # applications aksiyon tablosunu kuran DDL
└── seeds/
    └── 001_initial_seed.sql               # Başlangıç tohum verileri
```

### Komutlar:

#### 1. Veritabanı Şemasını ve Tabloları Üretme (Migration)
```bash
npm run db:migrate
```

#### 2. Başlangıç Tohum Verilerini Yükleme (Seed)
```bash
npm run db:seed
```

#### 3. Zengin ve Gerçekçi Demo Verileri Üretme (Factory)
```bash
npm run db:factory
```

#### 4. Veritabanını Tamamen Sıfırlama ve Yeniden Üretme (Reset)
```bash
npm run db:reset
```

---

## 15. Middleware Mimarisi, İstek Günlükleme ve Hata Koruma

Sistem genelinde veri tutarlılığı, erişim güvenliği, izlenebilirlik ve kullanıcı deneyimini güvenceye almak amacıyla Express uygulama katmanında merkezi **Middleware Mimarisi** yapılandırılmıştır:

### 15.1. Logger Middleware (`src/middleware/logger.middleware.js`)
Her HTTP isteğini yaşam döngüsünün sonunda (`res.on('finish')`) terminal konsoluna standart formatta yazar:
- **Format:** `time method route restype duration`
- **Örnek Çıktı:** `10:20:30 POST /user 201 18ms`
- **Görev:** İstek süresini (`ms`), HTTP yanıt statüsünü ve yönlenen rotayı anlık izleme imkanı sunar.

### 15.2. 404 Guardian Middleware (`src/middleware/notFoundGuardian.middleware.js`)
Sistemde tanımlı olmayan rotalara veya silinmiş kaynaklara yapılan erişimleri yakalar:
- **Geçersiz Web İsteklerini Yönlendirme:** Tarayıcı üzerinden gelen geçersiz web isteklerini (`invalid request`) `HTTP 302` durum koduyla kullanıcı dostu **Generic 404 Sayfasına** (`/404`) yönlendirir:
  `GET /bilinmeyen-sayfa  --->  302 Redirect  --->  GET /404?path=%2Fbilinmeyen-sayfa&reason=...`
- **REST API Yanıtı:** API rotalarında (`/api/*`) JSON formatında ve `reason` (gerekçe) parametresiyle `404 Not Found` yanıtı üretir.
- **Hata Günlüğü:** Oluşan 404 hatalarını gerekçesiyle birlikte dosya sistemine kaydeder.

### 15.3. Generic 404 Sayfası (`views/404.ejs` & `GET /404`)
Proje arayüz kılavuzuna uygun, Playfair Display tipografisi, gün batımı gradyanlı 404 rozeti, geçersiz kılınan URL adresi ve açıklayıcı gerekçesi ile donatılmış bağımsız hata arayüzüdür. Kullanıcıya Ana Sayfa, İlanlar, Mezunlar ve Duyurulara hızlı dönüş aksiyonları sağlar.

### 15.4. 5xx Guardian Middleware (`src/middleware/serverErrorGuardian.middleware.js`)
Sunucu tarafında kontrol dışı oluşan beklenmedik istisnaları (veritabanı kesintileri, havuz taşmaları, unhandled promise rejections) yakalayan 4 parametreli `(err, req, res, next)` Express hata yakalama middleware'idir:
- **Gerekçeli Hata Yanıtı:** İstek sahibine sistemin çökmesini engelleyerek açıklayıcı `reason` içeren `500 Internal Server Error` (veya `502`, `503`) yanıtı döner.
- **Güvenli Düşüş (Fallback):** Hassas sistem çekirdek bilgilerini maskeleyerek kullanıcıya güvenli mesaj iletir.

### 15.5. Dosyaya Hata Loglama (`logs/error.logs`)
`loggerMiddleware`, `notFoundGuardian` ve `serverErrorGuardian` bileşenleri tarafından tetiklenen tüm 4xx ve 5xx hata durumları; zaman damgası, HTTP metodu, URL, durum kodu ve hata gerekçesi ile [`logs/error.logs`](./logs/error.logs) dosyasına atomik olarak eklenir (`appendFileSync`):
```text
[2026-11-11T07:43:58.717Z] 10:43:58 SERVER /api/error-test 500 - Error: Database connection pool exhausted | Reason: Veritabanı bağlantı havuzu tükendi.
```

---

[⬅️ Ana Proje Dokümantasyonuna Dön (README.md)](./README.md) | [🎨 Brand Kılavuzu (brand.md)](./brand.md) | [✨ Design Kılavuzu (design.md)](./design.md)
