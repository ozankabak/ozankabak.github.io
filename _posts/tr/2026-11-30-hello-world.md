---
title: "Merhaba Dünya"
date: 2026-11-30 09:00:00
description: "İlk yazı. Aynı zamanda bir yazıda kullanılabilecek her şeyin çalışan bir örneği."
tags: [meta, yazı]
hidden: true   # yazar için örnek yazı, hiçbir listede görünmez
# image: /assets/images/posts/hello-world/cover.jpg   # isteğe bağlı sosyal medya önizlemesi (.jpg/.png)
---

Bu, yeni sitedeki ilk yazı. Aynı zamanda bir şablon: Yeni bir yazı için bu dosyayı kopyalayıp adını değiştir, metnin yerine de kendi metnini yaz.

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

## Yeni Yazılar

Yeni bir yazı yazmak için [README'deki "Writing posts" bölümüne](https://github.com/ozankabak/ozankabak.github.io/blob/master/README.md#writing-posts) bak.
