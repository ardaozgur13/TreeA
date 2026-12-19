"""Sabit kavramlar ve yanılgı etiketleri. Tek kaynak burasıdır; başka yerde kopyası tutulmaz."""

# (anahtar, görünen ad, önkoşullar, yanılgı etiketleri). Liste sırası = harita sırası (order_index).
CONCEPTS: list[tuple[str, str, list[str], list[str]]] = [
    ("operators", "İşlemler", [], ["integer_division", "left_to_right"]),
    ("conditions", "Koşullar", ["operators"], ["best_branch_wins", "all_branches_run"]),
    ("loops", "Döngüler", ["conditions"], ["off_by_one", "last_value_only"]),
    ("lists", "Listeler", ["loops"], ["aliasing", "inplace_returns_none"]),
    ("functions", "Fonksiyonlar", ["lists"], ["mutable_default", "inplace_returns_none"]),
    ("dicts", "Sözlükler", ["lists"], ["iterates_values", "assignment_appends"]),
    ("linear_prediction", "Tahmin (y = wx + b)", ["functions"], ["bias_ignored", "bias_before_weight"]),
    ("mse", "Hata (MSE)", ["linear_prediction"], ["square_as_double", "mean_forgotten"]),
    ("gradient_step", "Gradyan adımı", ["mse"], ["gradient_sign", "lr_ignored"]),
]

TAGS: dict[str, str] = {
    "integer_division": "/, // ve % işlemlerini karıştırır",
    "left_to_right": "İşlem önceliği yoktur, soldan sağa hesaplanır",
    "best_branch_wins": "İlk doğru dal değil, en uygun dal seçilir",
    "all_branches_run": "Koşulu doğru olan her dal çalışır",
    "off_by_one": "range ve dilimlemede bitiş değeri dahildir",
    "last_value_only": "Biriktirme yerine yalnızca son değer kalır",
    "aliasing": "b = a listenin kopyasını oluşturur",
    "inplace_returns_none": "Yerinde değiştiren metotlarla yeni değer döndürenleri karıştırır",
    "mutable_default": "Varsayılan argüman her çağrıda yeniden oluşturulur",
    "iterates_values": "Sözlük üzerinde döngü değerleri gezer",
    "assignment_appends": "Var olan anahtara atama yeni kayıt ekler",
    "bias_ignored": "Sabit terim (b) hesaba katılmaz",
    "bias_before_weight": "Önce b eklenir, sonra w ile çarpılır",
    "square_as_double": "Kare almak yerine 2 ile çarpar",
    "mean_forgotten": "Ortalama alınmaz, toplam kalır",
    "gradient_sign": "Gradyan yönünde ilerler (eksi yerine artı)",
    "lr_ignored": "Öğrenme oranı uygulanmaz",
}

AVATARS: list[str] = ["sprout", "tree-pine", "star", "snowflake", "leaf", "bird"]

# numpy isteyen kavram ve etiketler. Şu an yok: 9 kavramın hepsi standart kütüphaneyle çalışır.
# Vakit kalır da eklenirse (ör. broadcasting_shape) buraya yazılır. RUNNER_NUMPY=1 değilken
# PYTHON_ML_GRAPH bunları içermez, böylece planlayıcı onları hiç görmez.
REQUIRES_NUMPY: set[str] = set()

# Öğrencinin gördüğü hiçbir metinde geçmeyecek sözler. Etiket adları da (TAGS) yasaktır.
FORBIDDEN_PHRASES: list[str] = ["yanılgı", "misconception", "hata yaptın"]


def forbidden_in(text: str) -> list[str]:
    """Metindeki yasak sözler. Türkçe ve İngilizce büyük harf kuralının ikisine de bakar."""
    forms = (text.lower(), text.replace("I", "ı").replace("İ", "i").lower())
    return [w for w in [*FORBIDDEN_PHRASES, *TAGS] if any(w in f for f in forms)]
