---
title: "Merhaba Dünya"
date: 2026-11-30 09:00:00
description: "İlk yazı. Aynı zamanda bir yazıda kullanılabilecek her şeyin çalışan bir örneği."
audience: "kendim"
tags: [meta, yazı]
hidden: true   # yazar için örnek yazı, hiçbir listede görünmez
# image: /assets/images/posts/hello-world/cover.jpg   # isteğe bağlı sosyal medya önizlemesi (.jpg/.png)
updates:
  - Dipnot, uzun metin, şekil, yazı içi bağlantı ve güncelleme örnekleri ekledim
  - Hedef kitle satırının bir örneğini ekledim
  - Sekmelerin bir örneğini ekledim
  - Canlı sayıların bir örneğini ekledim
  - Katlanan bir bölüm örneği ekledim
  - Telefon için ayrı düzeni olan bir şekil örneği ekledim
  - Varsayılan değer setlerinin bir örneğini ekledim
live: hello-world
---

Bu, yeni sitedeki ilk yazı. Aynı zamanda bir şablon: Yeni bir yazı için bu dosyayı kopyalayıp adını değiştir, metnin yerine de kendi metnini yaz. Tarihlerin altındaki "Hedef kitle" satırı, ön bilgideki (*front matter*) `audience:` alanından geliyor. Teknik bir yazının kimin için olduğunu orada söyle.

## Metin

Düz Markdown yaz. *İtalik*, **kalın**, `satır içi kod` ve [bağlantılar](https://github.com) çalışıyor.

> Alıntı blokları da çalışıyor.

- Madde işaretli listeler
- Bunun gibi

1. Numaralı listeler
2. Bunun gibi

## Görseller

Bir yazının görsellerini `assets/images/posts/<slug>/` klasörüne koy ve onları sitenin kökünden başlayan bir yolla kullan:

![Bu yazının kapak görseli](/assets/images/posts/hello-world/cover.svg)

## Kod

```python
def greet(name):
    return f"Merhaba, {name}!"
```

## Matematik

Satır içi matematiği çift dolar işaretleri arasına yaz, örneğin standart sapma için $$\sigma$$. Ayrı bir satırda duracak bir formülü de çift dolar işaretleri arasına yaz, ama bu işaretleri ayrı satırlara koy, önlerinde ve arkalarında da birer boş satır bırak. Formül, cümlesinin gerektirdiği noktalama işaretiyle biter:

$$
\operatorname{SE}(\bar{x}) = \frac{\sigma}{\sqrt{n}}, \label{eq:standard-error}
$$

Burada $$n$$ örnek sayısı. Ayrı satırdaki her formül otomatik olarak bir numara alır. Bir formüle gönderme yapmak için ona bir `\label{…}` ver, ondan söz ederken de numarasının yanında kısa bir ifade kullan. Örneğin standart hata formülü \eqref{eq:standard-error}, örnek sayısını dört katına çıkarmanın hatayı yarıya indirdiğini gösteriyor.

## Dipnotlar

Dipnot, cümleyi bölecek bir yorumu taşır.[^aside] Numarasının üzerine gelince ya da numaraya tıklayınca dipnot metnin yanında görünür: Geniş ekranda kenar boşluğunda, dar ekranda numaranın altında. Dipnotun tamamı yazının sonunda durmaya devam eder, yan notun son satırındaki bağlantı da oraya götürür.

Aynı kaynağa birden fazla yerden atıf yapılıyorsa hepsi tek bir dipnotu paylaşır. Dipnot, kaynağı tanıtan bir cümleyle açılır. Ardından metindeki sırayla, atıf yapan her yer için o yerin adını taşıyan bir madde gelir. Her madde kendi yerine geri bağlanır. Yandaki not da açılış cümlesini ve yalnızca okurun üzerinde durduğu numaranın maddesini gösterir. Aşağıdaki README dipnotu böyle bir dipnot: Ona iki bölüm atıf yapıyor.

## Uzun Metinler
{:.clamp .open}

Uzun bir paragraf, madde ya da liste yalnızca ilk üç satırını gösterebilir. Gerisi bir tık uzakta kalır. Bir paragrafı işaretlemek için hemen altındaki satıra, araya boş satır koymadan `{:.clamp}` yaz.[^readme] Bu paragrafta bu işaret var, bu yüzden çoğu ekranda üç satırdan sonra kesiliyor. Üzerine tıklayınca ya da gizli "Devamını göster" düğmesinde Enter'a basınca devamı açılıyor. Bir tık daha onu yeniden kapatıyor. Üç satıra sığan metin olduğu gibi kalır, yani işaret kısa bir paragrafa zarar vermez.
{:.clamp}

- {:.clamp} Tek bir madde, bu madde gibi, işareti başında alır. Yukarıdaki paragraf gibi kapanır: İlk üç satır görünür kalır, bir tık da devamını gösterir. Bunu, okurların çoğunun atlayabileceği uzun bir ara not taşıyan madde için kullan. Çevresindeki kısa maddeler olduğu gibi görünmeye devam eder.
- İşareti olmayan bir madde olduğu gibi kalır.

Bütün bir liste işareti hemen altındaki satırda alır. O zaman her maddesi ayrı ayrı kapanır:

- İşaretli bir listenin ilk maddesi. Dar bir ekranda bu metin üç satırı aşar, bu yüzden okur tıklayana kadar kapalı kalır. Geniş bir ekranda sığabilir, o zaman da olduğu gibi kalır.
- İkinci madde, birinciden ayrı kapanır. Bir maddeye tıklamak hiçbir zaman başka bir maddeyi açmaz. Böylece okur yalnızca ilgilendiği maddeleri açıp gerisini kapalı bırakabilir.
{:.clamp}

Başka bir maddenin altındaki bütün maddeleri tek tek işaretlemeden kapatmak için ön bilgiye (*front matter*) `collapse_sublists: true` ekle. Hakkımda sayfası da böyle yapıyor.

Bir başlık işareti hemen altındaki satırda alır. O zaman bütün bölümü, bir paragraf gibi, katlı başlar: Okur başlığı ve yanındaki "…" işaretini görür, başlığa tıklayınca bölüm açılır. Bunu uzun bir yazıda okurların çoğunun atlayabileceği kısımlar için kullan, örneğin bir ek için. `{:.clamp .open}` yazınca bölüm, paragraf, madde ya da liste açık başlar. Okur sanki zaten tıklamış gibi olur, bir tık da onu katlar. Bu bölümün başlığında bu işaret var, bu yüzden bölüm açık başlıyor. Katlamak için başlığa tıkla.

## Şekiller

Şekil, `_includes/figures/` içindeki satır içi bir SVG'dir. Sitenin CSS değişkenleriyle çizildiği için açık ve koyu moda uyar. Metni Türkçe bir sürüm gerektiriyorsa o sürüm yanında `<isim>.tr.svg` olarak durur. Şekli şöyle ekle:

```liquid
{% raw %}<figure class="diagram"><div class="scroll">{% include figures/hello-world.tr.svg %}</div><figcaption>…</figcaption></figure>{% endraw %}
```

<figure class="diagram"><div class="scroll">{% include figures/hello-world.tr.svg %}</div><figcaption>Bir yazı nasıl sayfaya dönüşür: Jekyll, Markdown'u HTML'e çevirir.</figcaption></figure>

Telefonda bir şekil boyutunu korur ve yukarıdaki gibi yana kayar. Metni orada kesilecek bir şeklin yanına telefon için ayrı bir düzen konabilir: `<isim>.narrow.svg` (Türkçesi `<isim>.narrow.tr.svg`), `<svg>` etiketinde `fig-narrow` sınıfıyla. İkisini aynı şekle ekle. Dar ekranlar ikincisini, daha genişleri birincisini gösterir:

```liquid
{% raw %}<figure class="diagram"><div class="scroll">{% include figures/hello-world-steps.tr.svg %}{% include figures/hello-world-steps.narrow.tr.svg %}</div><figcaption>…</figcaption></figure>{% endraw %}
```

<figure class="diagram"><div class="scroll">{% include figures/hello-world-steps.tr.svg %}{% include figures/hello-world-steps.narrow.tr.svg %}</div><figcaption>Bir yazının adımları: Geniş ekranlarda yan yana, telefonda alt alta.</figcaption></figure>

## Sekmeler

Okurun aralarından seçtiği alternatifler, örneğin iki durum için aynı tablo, sekme olarak tek bir yeri paylaşabilir. Her bloğu etiketiyle işaretle: hemen altındaki satıra `{: data-tab="Etiket"}` yaz. Yan yana duran işaretli bloklar tek bir sekmeli görünüm olur.[^readme] Şekil gibi bir HTML bloğu bu özelliği kendi etiketinde alır. Birden çok bloğu tek sekmede toplamak için `<div data-tab="Etiket" markdown="1">` kullan.

Açık mod, açık bir zemin üzerinde koyu metin gösterir.
{: data-tab="Açık"}

Koyu mod, koyu bir zemin üzerinde açık metin gösterir.
{: data-tab="Koyu"}

Bir görünümde bir etiketi seçmek, sayfada o etiketi taşıyan bütün görünümlerde onu seçer. Bu yüzden bu tablo yukarıdaki paragrafları izliyor:

| Renk | Değer |
|---|---|
| Zemin | `#fcfcfb` |
| Metin | `#1c1c1e` |
{: data-tab="Açık"}

| Renk | Değer |
|---|---|
| Zemin | `#111113` |
| Metin | `#ececee` |
{: data-tab="Koyu"}

JavaScript olmadan her blok kendi etiketinin altında görünür.

## Canlı Sayılar

Bir yazı, sayılarını okurun değiştirebildiği bir modelden hesaplayabilir. Bu yazıda küçük bir tane var: Ayda {% live x.deposit usd auto %} biriktirirsen, yıllık {% live x.rate pct 1 %} getiriyle {% live x.years %} yılda yatırdığın {% live paid usd auto %}, {% live balance usd auto %} olur. Bu da bugünün parasıyla {% live real usd auto %} eder{% liveif beats_inflation %}, yani birikim enflasyonu yener{% endliveif %}{% liveif !beats_inflation %}, yani enflasyon getiriyi yer{% endliveif %}. Aşağıdaki panelde bir değeri değiştirince metin ve tablo da değişir.[^readme]

{% liveblock sets %}

{% liveblock table %}

{% liveblock panel %}

Model `code/hello-world/page.js` dosyasında. Ön bilgideki `live: hello-world` onu gösteriyor. Derleme varsayılan değerleri sayfaya yazdığı için JavaScript olmadan da sayfa aynı okunur, yalnızca panel kapalı kalır. Tablonun üstündeki düğmeler, modeldeki `SETS` ile tanımlanan varsayılan değer setleri arasında geçiş yapıyor. Panelde değiştirdiğin bir değer olduğu gibi kalır.

## Yazı İçi Bağlantılar

Bir bölüme bağlantı vermek için başlığının çapasını (*anchor*) kullan, örneğin [matematik bölümü](#matematik). kramdown çapayı başlıktan üretir, bu yüzden başlığı değiştirmek çapayı da değiştirir. Tek bir maddeye bağlantı vermek için maddenin başına `{:#isim}` yazarak ona kendi çapasını ver:

- {:#ornek-madde} Bu maddenin çapası `ornek-madde`.
- Bunun çapası yok.

Ona giden bir bağlantı [böyle](#ornek-madde) görünür. Bu çapaları yalnızca ASCII harflerle yaz: kramdown, ş ya da ğ gibi harf içeren bir çapayı yok sayıyor, başlıklardan ürettiği çapalardan da bu harfleri atıyor.

## Güncellemeler

Bir yazı, okurun bilmesi gereken değişikliklerin bir listesini tutar. Her not, ön bilgideki `updates:` listesine, anlattığı değişiklikle aynı commit'te girer. Derleme de notu tarihlendirip o commit'e bağlar.[^readme] Bu yazının kendi listesi, sonda, nasıl göründüğünü gösteriyor. Başlığın altındaki güncelleme tarihi de listeyi açıyor. Metni not eklemeden değiştiren bir commit, listede "Küçük düzenlemeler" olarak görünür.

## Yeni Yazılar

Yeni bir yazı yazmak için [README'deki "Writing posts" bölümüne](https://github.com/ozankabak/ozankabak.github.io/blob/master/README.md#writing-posts) bak.

[^aside]: Bunun gibi. Her dipnot tanımından önce bir boş satır bırak: Maddeli bir dipnottan sonra kramdown, boş satır olmadan bir sonraki dipnotu okuyamaz.

[^readme]: Bu sitenin deposundaki README. Yazıların nasıl yazılıp yayımlandığını anlatıyor.
    - **Uzun Metinler:** "5. Long passages" bölümü, bir bloğu işaretlemenin iki yolunu gösteriyor.
    - **Sekmeler:** "6. Tabs" bölümü, blokların nasıl tek bir sekmeli görünüm olduğunu anlatıyor.
    - **Canlı Sayılar:** "7. Live documents" bölümü, etiketleri ve modelin modülünün neleri dışa verdiğini listeliyor.
    - **Güncellemeler:** "Updates" bölümü, her notu kendi commit'ine bağlayan kuralları veriyor.
