---
title: "Ajan Harness Tasarımı: İki Uçtan Sıkıştırmak"
date: 2026-03-09
description: "Daha iyi modeller makul eylemleri daha yüksek olasılıkla üretir, daha iyi harness'lar ise düzeltici eylemleri daha etkili tetikler. Bu yazıda işin harness tarafını anlatıyorum."
image: /assets/images/posts/agent-harness-design/cover-tr.png
banner: /assets/images/posts/agent-harness-design/band.png
banner_dark: /assets/images/posts/agent-harness-design/band-dark.png
audience: "ajan harness'ları tasarlayan mühendisler"
tags: [harness, ajanlar, yapay zekâ, llm]
updates:
  - Özgün metni, iddialarını değiştirmeden yeni yazım kılavuzuma göre düzenledim
---

Yetenekli ajanlar geliştirmek, iki uçtan oynanan bir oyundur. Daha iyi modeller makul eylemleri daha yüksek olasılıkla üretir, daha iyi harness'lar ise düzeltici eylemleri daha etkili tetikler. Bu yazıda işin harness tarafını, yani iyi bir harness tasarlamanın ne demek olduğunu ve bunun pratikte neye benzediğini anlatıyorum.

## Ajan Harness'ları İçin Bir Zihinsel Model

Bir harness'ın ne yaptığını anlamak için önce bir LLM'in ne yaptığını netleştirmek gerekiyor. Bunu üç fikirle çerçeveleyebiliriz:

1. LLM, akıl yürütme token'ları ve eylemler üreten olasılıksal bir makinedir. Çıktısı araç çağrıları, yapılandırılmış yanıtlar ya da serbest metin biçiminde olabilir. Bu eylemler eninde sonunda dış dünyadan "geri bildirim" alır: araçların dönüş değerleri, hatalar, kullanıcı yanıtları, ödüller.
2. Bu geri bildirim pek çok biçimde gelir: basit LLM hatalarından doğan sözdizimi hataları, bir hesaplama zincirinde yeni sonuçlarla öncekiler arasındaki tutarsızlıklar, belirli sonuçlara ulaşınca gelen ödüller.
3. Harness, bütün geri bildirim yollarını denetleyen bir [sonlu durum makinesidir](https://tr.wikipedia.org/wiki/Sonlu_durum_makinesi) (FSM, *finite state machine*). Geri bildirimi, LLM'in olasılıksal üretimini istenen gidişatlara (*trajectory*) yönlendirecek biçimde düzenler.

Harness istenmeyen gidişatları, LLM'in onları üretme eğiliminden daha etkili caydırabiliyorsa ajan anlamlı bir ilerleme kaydeder. Sıkıştırma dediğim de bu: Harness'taki her iyileştirme, model kalitesinden bağımsız olarak ajana yetenek kazandırır ve iki tarafın etkisi birbirini katlar.[^swe-agent]

Harness tasarımcısının elinde dört ayar var:

- **FSM tasarımı.** Hangi durumların olduğunu, geçişleri neyin tetiklediğini ve LLM'in her durumda ne gördüğünü belirler.
- **Şema tasarımı.** Güvenilir bir sinyal elde etmek için LLM yanıtlarının nasıl yapılandırılıp kısıtlandığını belirler.
- **Hataları yüzeye çıkarma.** Hataların nasıl tespit edildiğini, nasıl biçimlendirildiğini ve toparlanmayı yönlendirmek için LLM'e nasıl geri beslendiğini belirler.
- **Ödül tasarımı.** Uygulanabildiği yerlerde, uzun vadeli davranışı şekillendirmek için sonuçların nasıl puanlandığını belirler.

Yazının geri kalanında bu ayarları sırayla ele alıyorum.

## FSM Tasarımı

FSM harness'ın iskeletidir. Ajanın hangi durumlarda bulunabileceğini, her durumda hangi bilgiye erişebildiğini ve durumlar arasında nasıl geçiş yaptığını belirler. Pratikte iyi sonuç veren iki tasarım kararı öne çıkıyor:

1. Harness, her düşünme adımında ajanın durumunu bağlam penceresinde metin olarak göstermelidir. Bu gösterim, her LLM çağrısını şekillendiren pasif bir geri bildirimdir ve kalitesinin önemi kolayca küçümsenir.
2. Hatadan toparlanma, ana döngüye gömülü bir adım değil, iyi düşünülmüş, birinci sınıf bir FSM durumu olmalıdır. Bu ayrım toparlanma mantığını temiz ve bağımsız olarak geliştirilebilir tutar. Ayrıca istisnai durumları, LLM'i etkili biçimde yönlendirecek şekilde sınıflandırmayı kolaylaştırır.

<figure class="diagram"><div class="scroll">{% include figures/harness-fsm.tr.svg %}</div>
<figcaption>FSM olarak bir harness. Durum adları keyfi, yalnızca örnek olsun diye seçildi. Hatalar asla doğrudan ana döngüye dönmez: Ayrı bir toparlanma durumundan geçer, oradan da ya LLM'e geri beslenir ya da süreç durur.</figcaption></figure>

### Durum Gösterimi

Geri bildirim yalnızca hata mesajlarından değil, LLM'in ajanın durumuna bakışından da akar. Harness her düşünme adımında ajanın durumunu, yani notları, saklanan nesneleri ([bunları aşağıda anlatıyorum](#ajanın-doğal-ortamı-olarak-yorumlayıcı-belleği)), üretilen çıktıları ve benzerlerini bağlam penceresinde metin olarak gösterir. Harness'ın bu gösterimi nasıl yapılandırdığı, sıraladığı ya da yoğunlaştırdığı, LLM'in bir sonraki eylemini doğrudan etkiler.

Durum gösterimi, gözden kaçması kolay bir geri bildirim tasarımı kararıdır. Kötü bir gösterim, en önemli bilgiyi bir metin yığınının derinlerine gömer[^lost] ya da bölümler arasında tutarsız biçimler kullanır. Bu da LLM'in kendi çalışmasına doğru başvurmasını zorlaştırır. Buna karşılık iyi yapılandırılmış bir gösterim, LLM'i sürekli yönlendiren pasif bir geri bildirimdir. Böyle bir gösterimde bölüm sınırları net, biçimler tutarlıdır. Bilgiyi bağlamdan çıkarma ve yoğunlaştırma kuralları da en yeni bilgiyi korur. Gösterim, LLM'in her durumda ne gördüğünü belirlediği için tek bir durumu değil, FSM tasarımının bütününü ilgilendirir.

### Birinci Sınıf Bir FSM Durumu Olarak Hatadan Toparlanma

Doğrulama ya da yürütme başarısız olduğunda akla gelen ilk çözüm, hatayı konuşmaya ekleyip modele yeniden sormaktır. Bu işe yarar ama birbirinden ayrı iki işi birbirine karıştırır: ana döngüyü (düşün, eyle, gözlemle)[^react] ve toparlanma mantığını (hataya nasıl karşılık verileceğine karar vermeyi). Toparlanma mantığı karmaşıklaştıkça hatayı ana döngüye gömülü biçimde ele alan bir çözümün hem anlaşılması hem de genişletilmesi zorlaşır. Farklı hata türleri farklı karşılıklar ister. Bazı hataların kullanıcıya iletilmesi, bazılarında ise ajanın kibarca vazgeçmesi gerekir.

Daha temiz bir tasarım, hatadan toparlanmayı ayrı bir FSM durumuna taşır. Bir hata olduğunda FSM toparlanma durumuna geçer. Bu durum hatayı biçimlendirir, toparlanmaya özgü mantığı uygular (yeniden dene, kullanıcıya ilet ya da vazgeç) ve uygun bir sonraki duruma geçer. Ana döngü temiz kalır, toparlanma stratejileri de bağımsız olarak gelişebilir. Pratikte önemli olan her hata türü (araç hataları, LLM retleri, bağımlılık hataları, kurtarılamaz durumlar), ana döngünün ortasındaki gelişigüzel dallanmalar yerine iyi tanımlanmış bir yol izler.

Ayrı bir toparlanma durumu, döngüleri yakalamak için de doğal bir yer. Basit bir yeniden deneme kuralının tipik başarısızlığı, ajanın aynı bozuk çağrıyı tekrar tekrar yapıp her seferinde aynı hatayı almasıdır. Harness her hata türü için ayrı bir hata bütçesi tutabilir. Aynı hatanın tekrarını da yeniden denemek için değil, strateji değiştirmek ya da kullanıcıya başvurmak için bir sinyal sayabilir. Böylece toparlanma kör bir döngü olmaktan çıkar, bir karara dönüşür.

## Şema Tasarımı

Şema tasarımı, harness tasarımcısının davranışla ilgili beklentilerini ifade etmek için elindeki başlıca araçtır. İyi tasarlanmış bir şema, henüz hiçbir doğrulama kodu çalışmadan bütün hata sınıflarını ortadan kaldırır, LLM'e doğru soyutlamaları sunar ve LLM'in yapısal olarak çiğneyemeyeceği sözleşmeler kurar. İki konu üzerinde durmaya değer: nesne dönüştürme hatalarını ortadan kaldırmak için yorumlayıcı (*interpreter*) belleğini şemanın birinci sınıf bir kavramı yapmak ve çok durumlu davranış sözleşmelerini şema kısıtlarıyla kesin biçimde uygulatmak.

### Ajanın Doğal Ortamı Olarak Yorumlayıcı Belleği

Yorumlayıcı belleğini ajanın doğal ortamı yapmanın eşit derecede önemli iki faydası var.[^python]

Birinci fayda, *nesne dönüştürme* hatalarının ortadan kalkması. Araç fonksiyonları argümanlarını JSON olarak alır: string'ler, sayılar, iç içe nesneler. Harness bunları fonksiyonu çağırmadan önce gerçek Python nesnelerine dönüştürmek, ardından dönüş değerini LLM için yeniden JSON'a serileştirmek zorundadır. Her gidiş-dönüş bir hata fırsatıdır: yanlış bir tür, LLM'in yanlış belirttiği iç içe bir yapı, LLM'in beklediğinden farklı serileştirilen bir değer. Çözüm, saklanan her nesneye bir string anahtar, yani bir *saklama anahtarı* atamak ve araç argümanlarının doğrudan bu anahtarlara başvurmasına izin vermektir. LLM böylece Python nesnelerini, serileştirilmiş hâllerine hiç dokunmadan, sembolik [tutamaçlar](https://en.wikipedia.org/wiki/Handle_(computing)) (*handle*) aracılığıyla işler. Bu *yapılandırılmış işaretçi* (*structured pointer*) kalıbı, karmaşıklık yelpazesinde ham JSON argümanlarıyla tam kod üretiminin arasında durur: LLM kod yazmaz, ama yalnızca bir fonksiyonu çağırmak için her şeyi serileştirmek zorunda da kalmaz.

```python
# Araçlar sıradan Python fonksiyonlarıdır. Tür ipuçları JSON şemasına dönüşür.
def load_table(path: str) -> DataFrame: ...
def summarize(table: DataFrame, by: str) -> DataFrame: ...

# Saklama anahtarları olmadan LLM tabloyu JSON olarak yazmak zorundadır:
{"name": "summarize",
 "arguments": {"by": "region",
               "table": [{"region": "EMEA", "q3": 1204331}, ...]}}

# Saklama anahtarlarıyla sonuçlar yorumlayıcı belleğinde kalır,
# LLM ise yalnızca tutamaçları iletir:
{"name": "load_table",
 "arguments": {"path": "sales/q3.parquet", "save_as": "sales"}}
{"name": "summarize",
 "arguments": {"by": "region", "substitutions": {"table": "sales"}}}

# Hatalı bir tutamaç, hiçbir araç çalışmadan yakalanır:
# Storage key 'sales' not found for parameter 'table' in tool 'summarize'
```

İkinci fayda, serileştirilemeyen nesnelerin de birinci sınıf değerler olarak kullanılabilmesi. Dataframe'ler, model ağırlıkları, veritabanı imleçleri, derlenmiş çizgeler gibi pek çok kullanışlı Python nesnesi JSON üzerinden bozulmadan gidip gelemez. Yorumlayıcı belleği doğal ortam olduğunda LLM bu nesneleri alabilir, saklayabilir, araçlar arasında aktarabilir ve serbestçe birleştirebilir. Böyle bir tasarımda LLM'i yalnızca araçların yapabildikleri sınırlar. Bu sayede ajanın üstlenebileceği görevlerin yelpazesi, harness'ın her şeyi JSON uyumlu bir biçime düzleştirmesine gerek kalmadan önemli ölçüde genişler.

İki fayda da uzun vadeli görevlerde katlanarak artar, çünkü dönüştürme hataları ve temsil sınırlamaları her adımda birikir. Bu iki hata sınıfını erkenden ortadan kaldırmak ajanı rotasında tutar. Bu yaklaşımın temiz biçimde çalışması bir şema tasarımı sorunudur. Araç şeması, LLM'in bir sonucu nerede bir saklama anahtarıyla saklayabileceğini ve bir argüman yerine nerede anahtar verebileceğini göstermelidir. LLM bu mekanizmanın varlığını ve nasıl kullanılacağını ancak böyle öğrenir.

### Davranış Sözleşmesi Olarak Şema

Fazla serbest bir şema, hataları yakalama işini sonraki doğrulama katmanlarına bırakır. Bundan kaçınmanın temel ilkesi, şemadaki durumları bir uzlaşımla (*convention*) değil, *yapısal* olarak birbirinden ayırmaktır. Bir alanın birden fazla anlamlı durumu olduğunda ilk akla gelen, çoğu zaman bu durumların hepsini tek bir türe sığdırmaktır. Örneğin "değer yok" demek için boş bir string'i işaretçi değer ([*sentinel*](https://en.wikipedia.org/wiki/Sentinel_value)) olarak kullanabilirsiniz. Ancak böyle bir çözüm, ayrımı şemanın kendisine kodlamak yerine LLM'i bir uzlaşımı öğrenip ona uymaya zorlar. Daha iyi bir tasarım her duruma kendi yapısal biçimini verir.[^tagged] Böylece şema, özel bir doğrulama kodu olmadan ihlalleri reddedebilir, LLM de niyetini kesin biçimde ifade edebilir.

Şema tasarımında çoğu zaman ifade gücüyle uyumluluk arasında seçim yapmak gerekir. Ayrık türler (örneğin [`oneOf`](https://json-schema.org/understanding-json-schema/reference/combining)), değer başına açıklamalar ve ayrıntılı kısıtlar şemayı zenginleştirir. Zengin şemalar LLM'e daha iyi yol gösterir ama her sağlayıcı onları aynı ölçüde desteklemez. Basit, düz şemalar daha taşınabilirdir (*portable*) ama belirsizliği gidermeyi LLM'in eğitimine bırakır. Doğru denge, hedeflediğiniz modellere ve kesinliği başka yerlerde ne kadar sağlayabildiğinize bağlı.

Son olarak, bir ajan harness'ının birden fazla şema yüzeyi var. LLM'in yapılandırılmış akıl yürütme yanıtı (hangi eylemi yapmayı amaçladığı) ile araç çağrısı argümanları, doğrulama kaygıları birbirinden ayrı iki kanaldır. İkisini tek bir sorun saymak, iki tür hatayı da aynı şekilde ele alan bir toparlanma mantığına yol açar. Oysa bozuk bir akıl yürütme yanıtı ve hatalı bir araç argümanı, temelden farklı iki hata türüdür ve her biri farklı bir karşılık gerektirir.

## Hataları Yüzeye Çıkarma

Harness, aktif yönlendirme işinin büyük kısmını hataları yüzeye çıkarırken yapar. Hataları olabildiğince erken yakalamayı amaçlar. Bir şeylerin ters gittiğini bildirmekle de yetinmeyip LLM'i bir düzeltmeye yöneltecek kadar hedefli mesajlar üretmeye çalışır. Buna üç ayrı strateji katkıda bulunur: kod yürütmenin doğal hata çıktısından yararlanmak, doğrulamayı araçlar çalışmadan önceki birkaç aşamaya katmanlar hâlinde yaymak ve araç zamanlamasıyla ilgili bağımlılık kısıtlarını uygulayarak geçersiz yürütme sıralarını sessiz hatalara yol açmadan önlemek.

### Kod Üretimi

Doğasındaki öngörülebilir yapıdan mı, eğitim verisinin bolluğundan mı, yoksa başka temel bir nedenden mi bilinmez, LLM'ler kod üretmede *çok iyidir*.[^codeact] Harness tasarımı açısından daha önemlisi, çalıştırılan kod başarısız olduğunda neredeyse her zaman somut ve düzeltmeye yol gösteren hatalar üretir. Bir sözdizimi hatası bile LLM'e neyin nerede yanlış gittiğini tam olarak söyler. Bu da kod yürütmeyi eldeki en etkili hata yüzeye çıkarma stratejilerinden biri yapar.

Daha kesin söylemek gerekirse, ayrık araç çağrıları yerine kod üretimini seçmek, hataları yüzeye çıkarmayla ilgili olduğu kadar bir *eylem uzayı* kararıdır da: LLM'in tek bir düşünme adımında neyi ifade edebileceğini ve kaç araca ihtiyaç duyduğunu değiştirir. Ancak, harness tasarımcısı için en büyük getirisi hata tarafındadır.

Kod üretimini benimseyen ajan mimarileri şimdiden daha az araca ihtiyaç duyuyor: Vercel [ajanının araçlarının %80'ini kaldırdı](https://vercel.com/blog/we-removed-80-percent-of-our-agents-tools), Anthropic de [programatik araç çağırma](https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling) özelliğini sunuyor.

### Katmanlı Doğrulama

Şema kısıtları ilk savunma hattıdır, ama her şeyi yakalayamaz. Özellikle yapısal olarak doğru ama bağlama göre yanlış olan anlamsal hataları kaçırır. Örneğin bir araç argümanı, henüz var olmayan bir saklama anahtarına başvurabilir. İyi tasarlanmış bir harness doğrulamayı katmanlar hâlinde ekler. Her katman farklı bir hata sınıfını mümkün olan en erken anda yakalar:

1. **Şema denetimi.** Harness yapısal olarak geçersiz yanıtları, henüz işlemeye başlamadan reddeder.
2. **Ayrıştırma anı kontrolleri.** Yanıtı bir bütün olarak ayrıştırırken (*parse*), şemanın ifade edemediği, alanlar arası kısıtları da denetler. Böylece tek tek şemaya uyan ama birbiriyle çelişen değerleri yakalar.
3. **Yürütme öncesi doğrulama.** Herhangi bir araç çalışmadan önce harness, argümanların o anki yürütme bağlamıyla tutarlı olduğunu kontrol eder. Bunun için saklama anahtarlarının var olduğunu ya da önceki bir çağrının onları oluşturacağını, zorunlu parametrelerin verildiğini ve bağımlılıkların döngüsüz olduğunu teyit eder.
4. **Tür dönüştürme ve argüman doğrulama.** Araç argümanlarını JSON'dan beklenen Python türlerine dönüştürür ve her uyumsuzluğu bildirir.

Giderek yaygınlaşan bir sıfırıncı katman da var: kısıtlı çözümleme ([*constrained decoding*](https://arxiv.org/abs/2307.09702)). Bir sağlayıcının katı yapılandırılmış çıktı modu, üretim sırasında geçersiz token'ları maskelediğinde şema ihlalleri hiç oluşamaz. İlk katman da bir kontrol olmaktan çıkıp bir garantiye dönüşür. [Davranış Sözleşmesi Olarak Şema](#davranış-sözleşmesi-olarak-şema) bölümündeki ifade gücü ile uyumluluk arasındaki seçim en çok burada zorlaşır, çünkü katı modlar JSON Schema'nın yalnızca bir alt kümesini destekler.[^strict] `oneOf` gibi yapılar da çoğu zaman bu alt kümenin dışında kalır.

Hataları erken yakalamak önemli, çünkü araç çağrıları pahalı olabilir ya da yan etkileri olabilir. Yürütme öncesi doğrulamada yakalanan bir hata, bir ya da daha fazla aracı çalıştırıp yarı yolda başarısız olmayı önler. Daha da önemlisi, her katman tam hedefli bir hata mesajı üretebilir. Örneğin `storage key 'result' not found` mesajı, LLM'e neyi düzeltmesi gerektiğini `tool call failed` mesajından çok daha açık söyler. Böylece harness, iş pahalıya patlamadan önce LLM'i geçerli bir gidişata yönlendirmek için birden fazla fırsat bulur.

### Araç Zamanlama ve Eşzamanlılık

LLM'ler çoğu zaman tek bir düşünme adımında art arda birkaç araç çağrısı yapar. Bu çağrılar birbirinden bağımsızsa onları eşzamanlı çalıştırmak döngü süresini önemli ölçüde kısaltır. Aralarında bağımlılık varsa harness onları doğru sıraya koymalı ya da geçersiz sıralamaları tespit etmelidir. Fonksiyonel programlama burada kullanışlı bir bakış açısı sunar: Her araç [saf](https://en.wikipedia.org/wiki/Pure_function) olup olmadığını (yan etkisi yok, sonucu yalnızca girdilerine bağlı) ve paylaşılan duruma yazıp yazmadığını beyan ederse, harness geçerli bir yürütme sırasını kendiliğinden belirleyebilir.[^topo] LLM belirsiz bir sıralama istediğinde harness, sessizce yanlış bir sonuç üretmek yerine kesin ve düzeltici bir hata döndürebilir. Örneğin, aralarında bağımlılık olmayan iki araç aynı saklama anahtarına yazıyorsa, hangisinin önce çalışacağı belirsizdir.[^waw]

<figure class="diagram"><div class="scroll">{% include figures/tool-dependencies.tr.svg %}</div>
<figcaption>Aynı düşünme adımındaki üç araç çağrısı (isimler örnek olsun diye seçildi). Birinci ve ikinci çağrıların ortak saklama anahtarı yok, bu yüzden paralel çalışıyorlar. Üçüncü çağrı iki anahtarı da okuduğu için ikisini de bekliyor.</figcaption></figure>

Bu, hataları yüzeye çıkarma ayarının zamanlama katmanındaki karşılığı: Harness araçların anlamını, bir LLM hata sınıfını sessiz hatalara yol açmadan yakalayacak kadar iyi bilir.

## Ödül Tasarımı

Dördüncü ayar olan ödül tasarımı, uzun vadeli davranışı şekillendirmek için sonuçların nasıl puanlandığını belirler ve en çok [pekiştirmeli öğrenme](https://tr.wikipedia.org/wiki/Peki%C5%9Ftirmeli_%C3%B6%C4%9Frenme) ortamlarında göze çarpar. Orada harness neyin ilerleme sayılacağını tanımlamalı ve bunu eğitim sürecinin kullanabileceği bir sinyale dönüştürmelidir. Ancak, ödül tasarımı eğitimle sınırlı değil: Doğrulayıcılar, test takımları ve LLM hakemleri sonuçları çıkarım (*inference*) sırasında da puanlar. Harness bu puanları aday denemeler arasında seçim yapmak ya da kendi kendini düzeltmeyi tetiklemek için kullanabilir. Ödül tasarımını hakkıyla anlatmak ayrı bir yazı gerektirdiği için onu bu yazının dışında bırakıyorum. Yukarıdaki üç ayar ise ödül nasıl tasarlanırsa tasarlansın geçerli.

## Vardığımız Yer

Dört ayarın etkisi birbirini katlar. Daha kesin bir şema, doğrulama henüz başlamadan hataları azaltır. Katmanlı doğrulama şemanın kaçırdığını yakalar. Ayrı bir toparlanma durumu doğrulamanın kaçırdığını ele alır. İyi bir durum gösterimi de LLM'in baştan sona yolunu kaybetmemesini sağlar. Her iyileştirme model kalitesinden bağımsızdır ve hepsi birlikte model iyileştirmelerinin etkisini katlar.

Yine de harness'taki her kazanım kalıcı değil, çünkü [acı ders](http://www.incompleteideas.net/IncIdeas/BitterLesson.html) (*bitter lesson*) burada da geçerli: Bir model neslinin tipik zayıflıklarını telafi eden iskeleler (*scaffolding*), yeni nesil modeller çıktıkça gereksizleşme eğilimindedir. Örneğin eski modellerin sık yaptığı hataları yakalayan ağır bir doğrulama, bu hataları nadiren yapan yeni modeller kullanıldığında boşa çalışır. Ajanın hatalarını yamamak yerine *ortamını* şekillendiren ayarlar ise kalıcıdır. Bu ayarlar, ajanın hangi durumu gördüğünü, eylemlerinin hangi türlerle tanımlandığını ve nasıl zamanlandığını, hataların nereye yönlendirildiğini belirler.

Bu açıdan bakınca bugünlerde gördüğümüz kod üretimine yönelik eğilim, en çok önem taşıyan ayarların değişmesi demek. Kod yürütme o kadar kaliteli hata geri bildirimi üretiyor ki zayıf bir şema ve doğrulama tasarımını kısmen telafi ediyor. Ancak bu, öbür ayarları ortadan kaldırmaz. LLM ister araç çağırsın ister kod yazsın, durum gösterimi, FSM yapısı ve zamanlama önemini koruyacaktır.

Sıkıştırmanın iki ucunda da gelişmeye bolca yer var. Modeller daha da yetenekli olmaya devam edecek, harness tasarımı ise açık sorunları olan, hâlâ görece genç bir "disiplin". İkisi birlikte ilerledikçe ajanlar daha geniş kapsamlı, daha uzun soluklu[^metr] ve sonuçları daha büyük görevleri üstlenebilecektir.

[^swe-agent]: SWE-agent bunun temiz bir gösterimi: Model sabit tutulup yalnızca ajan-bilgisayar arayüzü (komutları, geri bildirim biçimi ve korkulukları) yeniden tasarlandığında yazılım mühendisliği görevlerindeki sonuçlar belirgin biçimde iyileşti. Yang vd., [SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering](https://arxiv.org/abs/2405.15793), NeurIPS 2024.

[^lost]: Modeller, uzun bir bağlamın ortasındaki bilgiyi başındaki ya da sonundaki bilgiye göre ölçülebilir biçimde daha kötü kullanır. Liu vd., [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172), TACL 2024.

[^react]: Akıl yürütmeyle eylemi iç içe geçiren bu yaklaşımı yaygınlaştıran çalışma: Yao vd., [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629), ICLR 2023.

[^python]: Bu yazıda Python tabanlı ajanları ele alıyorum, ancak kalıp genel olarak geçerli.

[^tagged]: Tür sistemi diliyle bir [etiketli birleşim](https://en.wikipedia.org/wiki/Tagged_union) (*tagged union*), yani bir toplam türü (*sum type*). Aynı ilke çoğu zaman "geçersiz durumları temsil edilemez kılın" diye özetlenir ("make illegal states unrepresentable"): Yaron Minsky, [Effective ML](https://blog.janestreet.com/effective-ml/).

[^codeact]: Wang vd., [Executable Code Actions Elicit Better LLM Agents](https://arxiv.org/abs/2402.01030), ICML 2024. Ajanların çalıştırılabilir Python koduyla eylemde bulunmasının, JSON ya da metin biçimindeki araç çağrılarından daha iyi sonuç verdiğini buluyorlar.

[^strict]: Örneğin OpenAI, katı modunun desteklediği JSON Schema alt kümesini [structured outputs rehberinde](https://developers.openai.com/api/docs/guides/structured-outputs) belgeliyor.

[^topo]: Bağımlılıklar beyan edildiğinde çağrı çizgesinin her [topolojik sıralaması](https://en.wikipedia.org/wiki/Topological_sorting) geçerlidir. Aralarında yol olmayan çağrılar da eşzamanlı çalışabilir.

[^waw]: İşlemci tasarımcıları buna [yazma-yazma çakışması](https://en.wikipedia.org/wiki/Data_dependency) (*write-after-write hazard*) der.

[^metr]: METR bunu doğrudan ölçüyor: Öncü ajanların tamamlayabildiği yazılım görevlerinin uzunluğu (insanların bu görevlere harcadığı süreyle ölçüldüğünde) üstel olarak artıyor. Kwa vd., [Measuring AI Ability to Complete Long Software Tasks](https://arxiv.org/abs/2503.14499), 2025.
