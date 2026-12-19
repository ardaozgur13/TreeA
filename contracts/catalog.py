# VARSAYIM: Doküman 9 kavramdan 7'sini adıyla veriyor (İşlemler, Döngüler, Listeler,
# Koşullar, Sözlükler, Fonksiyonlar, Tahmin). Kalan ikisi "Kayıp (MSE)" ve "Öğrenme adımı"
# olarak seçildi. Önkoşullar ve harita sırası bölüm 13'teki sahne tarifini bölüm 11.1
# kurallarıyla birebir verecek şekilde kuruldu:
#   yerleştirme -> operations, conditionals, loops = 60
#   L1: lists (yeni) + operations (tekrar)   L2: functions (yeni) + conditionals (tekrar)
#   L3: dicts (yeni) + functions (tekrar)    L4: Ayşe functions (yanılgı, sol),
#                                                Mehmet linear_prediction (yeni, sağ)
# VARSAYIM: 17 etiketin adları dokümanda yalnız ikisi için geçiyor (mutable_default,
# inplace_returns_none). Diğerleri bu dosyada tanımlandı. Bir etiket birden çok kavramda
# kullanılabilir (inplace_returns_none, power_vs_multiply, sum_not_mean).
"""TreeWay kavram kataloğu: kavramlar, önkoşullar, yanılgı etiketleri, avatarlar, yasak sözler.

Bu dosya dondurulmuştur (contracts/). Değişiklik için Özgür-Claude'a sorun.
UI-11 testi MISCONCEPTIONS satırlarını `^ {4}"([a-z_]+)": "` deseniyle arar; bu dosyada
o desene uyan başka satır olmamalıdır.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field


@dataclass(frozen=True)
class ConceptDef:
    key: str
    name: str
    description: str
    prerequisites: tuple[str, ...] = field(default_factory=tuple)
    misconception_tags: tuple[str, ...] = field(default_factory=tuple)


# Yanılgı etiketleri: etiket -> Motor Odası için kısa açıklama. Öğrenciye hiç gitmez.
MISCONCEPTIONS: dict[str, str] = {
    "int_division_floor": "/ işleminin tam sayı verdiğini sanıyor",
    "power_vs_multiply": "** ile * işlemini karıştırıyor",
    "elif_all_run": "Doğru koşuldan sonra kalan elif dallarının da çalıştığını sanıyor",
    "zero_is_truthy": "0 ya da boş listenin koşulda doğru sayıldığını sanıyor",
    "range_includes_end": "range bitiş değerinin dahil olduğunu sanıyor",
    "last_iteration_only": "Döngüde yalnız son turun etkili olduğunu sanıyor",
    "index_starts_at_one": "Liste indeksinin 1'den başladığını sanıyor",
    "alias_copy": "b = a atamasının listeyi kopyaladığını sanıyor",
    "inplace_returns_none": "Yerinde değiştiren metodun yeni değer döndürdüğünü sanıyor",
    "mutable_default": "Değişebilir varsayılan değerin her çağrıda yenilendiğini sanıyor",
    "print_vs_return": "print ile return arasındaki farkı karıştırıyor",
    "iter_gives_values": "Sözlükte döngünün değerleri verdiğini sanıyor",
    "duplicate_key_keeps_first": "Tekrarlanan anahtarda ilk değerin kaldığını sanıyor",
    "slope_intercept_swap": "Eğim ile kesişimi karıştırıyor",
    "forget_intercept": "Tahminde kesişimi eklemeyi unutuyor",
    "sum_not_mean": "Ortalama yerine toplamı kullanıyor",
    "wrong_update_sign": "Güncellemede gradyanı çıkarmak yerine ekliyor",
}

_CONCEPT_LIST: tuple[ConceptDef, ...] = (
    ConceptDef(
        key="operations",
        name="İşlemler",
        description="Aritmetik işlemler, işlem önceliği, bölme ve üs alma.",
        prerequisites=(),
        misconception_tags=("int_division_floor", "power_vs_multiply"),
    ),
    ConceptDef(
        key="conditionals",
        name="Koşullar",
        description="if, elif, else ve doğruluk değerleri.",
        prerequisites=("operations",),
        misconception_tags=("elif_all_run", "zero_is_truthy"),
    ),
    ConceptDef(
        key="loops",
        name="Döngüler",
        description="for, while, range ve biriktirme.",
        prerequisites=("conditionals",),
        misconception_tags=("range_includes_end", "last_iteration_only"),
    ),
    ConceptDef(
        key="lists",
        name="Listeler",
        description="Liste oluşturma, indeks, dilim ve liste metotları.",
        prerequisites=("loops",),
        misconception_tags=("index_starts_at_one", "alias_copy", "inplace_returns_none"),
    ),
    ConceptDef(
        key="functions",
        name="Fonksiyonlar",
        description="def, parametre, varsayılan değer ve return.",
        prerequisites=("lists",),
        misconception_tags=("mutable_default", "inplace_returns_none", "print_vs_return"),
    ),
    ConceptDef(
        key="dicts",
        name="Sözlükler",
        description="Anahtar-değer çiftleri, sözlükte döngü ve güncelleme.",
        prerequisites=("lists",),
        misconception_tags=("iter_gives_values", "duplicate_key_keeps_first"),
    ),
    ConceptDef(
        key="linear_prediction",
        name="Tahmin",
        description="Doğrusal model ile tahmin: y = w * x + b.",
        prerequisites=("functions",),
        misconception_tags=("slope_intercept_swap", "forget_intercept"),
    ),
    ConceptDef(
        key="mse_loss",
        name="Kayıp (MSE)",
        description="Ortalama kare farkı ile tahminin ne kadar uzak olduğunu ölçmek.",
        prerequisites=("linear_prediction",),
        misconception_tags=("power_vs_multiply", "sum_not_mean"),
    ),
    ConceptDef(
        key="gradient_step",
        name="Öğrenme adımı",
        description="Gradyan ile ağırlığı bir adım güncellemek.",
        prerequisites=("mse_loss",),
        misconception_tags=("wrong_update_sign", "sum_not_mean"),
    ),
)

# Harita sırası (eşitlikte geçerli olan sıra) bu sözlüğün sırasıdır.
CONCEPTS: dict[str, ConceptDef] = {c.key: c for c in _CONCEPT_LIST}
CONCEPT_ORDER: tuple[str, ...] = tuple(c.key for c in _CONCEPT_LIST)
ROOT_CONCEPT: str = CONCEPT_ORDER[0]

# Yerleştirme kavramları ve sırası (bölüm 13). Değiştirilmez.
PLACEMENT_CONCEPTS: tuple[str, ...] = ("operations", "loops", "functions", "linear_prediction")

# numpy isteyen kavramlar. RUNNER_NUMPY=1 değilken haritaya girmez. Şu an boş.
REQUIRES_NUMPY: frozenset[str] = frozenset()

# Profil simgeleri (bölüm 6.3).
AVATARS: tuple[str, ...] = ("sapling", "owl", "fox", "deer", "squirrel", "pinecone")

# Öğrenciye giden metinde geçmemesi gereken sözler. Etiket adları ayrıca aranır.
FORBIDDEN_PHRASES: tuple[str, ...] = (
    "yanılgı",
    "yanilgi",
    "misconception",
    "hata yaptın",
    "hata yaptin",
)

_TR_FOLD = str.maketrans({"İ": "i", "I": "ı"})
_TAG_PATTERNS = {
    tag: re.compile(r"(?<![a-z0-9_])" + re.escape(tag) + r"(?![a-z0-9_])") for tag in MISCONCEPTIONS
}


def _fold(text: str) -> str:
    return text.translate(_TR_FOLD).lower()


def forbidden_in(text: str | None) -> list[str]:
    """Metinde geçen yasak sözleri ve etiket adlarını döndürür. Temizse boş liste."""
    if not text:
        return []
    folded = _fold(text)
    found: list[str] = []
    for phrase in FORBIDDEN_PHRASES:
        if phrase in folded and phrase not in found:
            found.append(phrase)
    for tag, pattern in _TAG_PATTERNS.items():
        if pattern.search(folded):
            found.append(tag)
    return found


def available_concepts(runner_numpy: bool) -> tuple[str, ...]:
    """Haritaya girebilecek kavramlar, harita sırasıyla."""
    return tuple(k for k in CONCEPT_ORDER if runner_numpy or k not in REQUIRES_NUMPY)
